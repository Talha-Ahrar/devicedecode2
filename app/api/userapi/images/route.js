import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import jwt from 'jsonwebtoken';
import sharp from 'sharp';

const JWT_SECRET = process.env.JWT_SECRET;
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB (Hard limit, frontend warns at 500KB)
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

// Helper to get user from token
async function getUserFromToken(request) {
  const token = request.cookies.get('token')?.value;
  if (!token) throw new Error('No token found');

  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    throw new Error('Invalid token');
  }
}

// Generate unique filename
function generateFilename(originalName) {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 15);
  const ext = originalName.split('.').pop().toLowerCase();
  return `${timestamp}_${random}.${ext}`;
}

// Compress and optimize image
async function optimizeImage(buffer, mimetype) {
  let sharpInstance = sharp(buffer);
  
  // Get metadata
  const metadata = await sharpInstance.metadata();
  
  // Resize if too large (max 1920x1080)
  if (metadata.width > 1920 || metadata.height > 1080) {
    sharpInstance = sharpInstance.resize(1920, 1080, {
      fit: 'inside',
      withoutEnlargement: true
    });
  }
  
  // Convert and compress based on type
  if (mimetype === 'image/png') {
    return await sharpInstance
      .png({ quality: 90, compressionLevel: 9 })
      .toBuffer();
  } else if (mimetype === 'image/webp') {
    return await sharpInstance
      .webp({ quality: 85 })
      .toBuffer();
  } else {
    // Default to JPEG
    return await sharpInstance
      .jpeg({ quality: 85, progressive: true })
      .toBuffer();
  }
}

// POST: Upload new image
export async function POST(request) {
  try {
    const userToken = await getUserFromToken(request);
    const db = await connectDB();

    const formData = await request.formData();
    const file = formData.get('file');
    const title = formData.get('title') || '';
    const tags = formData.get('tags') ? formData.get('tags').split(',').map(tag => tag.trim()) : [];

    if (!file) {
      return NextResponse.json(
        { status: 'error', message: 'No file provided' },
        { status: 400 }
      );
    }

    // Validate file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { status: 'error', message: 'Invalid file type. Only images are allowed.' },
        { status: 400 }
      );
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { status: 'error', message: 'File too large. Maximum size is 10MB.' },
        { status: 400 }
      );
    }

    // Process file
    const buffer = Buffer.from(await file.arrayBuffer());
    const optimizedBuffer = await optimizeImage(buffer, file.type);
    
    // Generate filename and store in database
    const filename = generateFilename(file.name);
    const imageId = new ObjectId();
    
    // For now, we'll store as base64 in database
    const base64Image = optimizedBuffer.toString('base64');
    
    const newImage = {
      _id: imageId,
      filename: filename,
      originalName: file.name,
      title: title || file.name.split('.')[0],
      tags: tags,
      mimeType: file.type,
      fileSize: optimizedBuffer.length,
      base64Data: base64Image,
      fileUrl: `${process.env.NEXT_PUBLIC_BASE_URL || 'https://www.devicedecode.com'}/api/userapi/images/${imageId}/file`,
      uploadedBy: new ObjectId(userToken.userId), // Link to the user who uploaded
      views: 0,
      createdAt: new Date(),
      updatedAt: new Date(),
      isActive: true
    };

    const result = await db.collection('images').insertOne(newImage);

    // Return response without base64Data
    const { base64Data, ...responseImage } = newImage;
    
    return NextResponse.json({
      status: 'success',
      message: 'Image uploaded successfully',
      image: responseImage
    });

  } catch (error) {
    console.error('Error uploading image:', error);

    if (error.message === 'No token found' || error.message === 'Invalid token') {
      return NextResponse.json(
        { status: 'error', message: 'Please login to continue' },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { status: 'error', message: 'Internal server error' },
      { status: 500 }
    );
  }
}

// GET: Retrieve images (Filtered by Guest Post Role)
export async function GET(request) {
  try {
    // 1. Authenticate User to check permissions
    const userToken = await getUserFromToken(request);
    
    const db = await connectDB();

    // 2. Fetch full user details to check 'isGuestPost' status
    // Note: Login route uses 'usersadmin', so we check permissions there
    const currentUser = await db.collection('usersadmin').findOne({ 
      _id: new ObjectId(userToken.userId) 
    });

    if (!currentUser) {
       return NextResponse.json(
        { status: 'error', message: 'User account not found' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 20;
    const skip = (page - 1) * limit;
    
    // Optional filters
    const tags = searchParams.get('tags');
    const search = searchParams.get('search');
    const sortBy = searchParams.get('sortBy') || 'createdAt'; 
    const sortOrder = searchParams.get('sortOrder') === 'asc' ? 1 : -1;

    // 3. Build query filter
    let filter = { isActive: true };

    // *** KEY GUEST POST LOGIC ***
    // If user is a Guest Post user, ONLY show images they uploaded
    if (currentUser.isGuestPost) {
        filter.uploadedBy = new ObjectId(userToken.userId);
    }
    
    if (tags) {
      const tagArray = tags.split(',').map(tag => tag.trim());
      filter.tags = { $in: tagArray };
    }
    
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } }
      ];
    }

    // Build sort object
    const sort = {};
    sort[sortBy] = sortOrder;

    // Find all active images (exclude base64Data for list view)
    const images = await db.collection('images')
      .aggregate([
        { $match: filter },
        {
          $lookup: {
            from: 'users', // assuming you have a users collection (or usersadmin) for info
            localField: 'uploadedBy',
            foreignField: '_id',
            as: 'uploader',
            pipeline: [
              { $project: { username: 1, email: 1 } } // Only include safe user info
            ]
          }
        },
        {
          $addFields: {
            uploaderInfo: { $arrayElemAt: ['$uploader', 0] }
          }
        },
        {
          $project: { 
            base64Data: 0, // Exclude base64Data from list view
            uploader: 0 // Remove the array, keep uploaderInfo
          }
        },
        { $sort: sort },
        { $skip: skip },
        { $limit: limit }
      ])
      .toArray();

    const total = await db.collection('images').countDocuments(filter);

    return NextResponse.json({
      status: 'success',
      images,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('Error fetching images:', error);

    if (error.message === 'No token found' || error.message === 'Invalid token') {
      return NextResponse.json(
        { status: 'error', message: 'Please login to continue' },
        { status: 401 }
      );
    }

    return NextResponse.json(
      { status: 'error', message: 'Internal server error' },
      { status: 500 }
    );
  }
}