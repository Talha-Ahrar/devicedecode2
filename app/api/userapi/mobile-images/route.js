// app/api/userapi/mobile-images/route.js
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET;

async function getUserFromToken(request) {
  const token = request.cookies.get('token')?.value;
  if (!token) throw new Error('No token found');

  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    throw new Error('Invalid token');
  }
}

// CREATE: Upload new mobile image
export async function POST(request) {
  try {
    const user = await getUserFromToken(request);
    const db = await connectDB();

    // Parse request body
    let imageData;
    try {
      imageData = await request.json();
    } catch (error) {
      console.error('Error parsing request body:', error);
      return NextResponse.json(
        { status: 'error', message: 'Invalid request body' },
        { status: 400 }
      );
    }

    // Validate required fields
    if (!imageData.mobileId || !imageData.imageUrl) {
      return NextResponse.json(
        { status: 'error', message: 'Mobile ID and Image URL are required' },
        { status: 400 }
      );
    }

    // Check if mobile exists
    const mobile = await db.collection('mobiles').findOne({
      _id: new ObjectId(imageData.mobileId),
      isActive: true
    });

    if (!mobile) {
      return NextResponse.json(
        { status: 'error', message: 'Mobile not found' },
        { status: 404 }
      );
    }

    // Prepare image data for insertion
    const newImage = {
      _id: new ObjectId(),
      mobileId: new ObjectId(imageData.mobileId),
      imageUrl: imageData.imageUrl,
      imageTitle: imageData.imageTitle || '',
      isPrimaryImage: imageData.isPrimaryImage || false,
      uploadedBy: new ObjectId(user.userId),
      createdAt: new Date(),
      updatedAt: new Date(),
      isActive: true
    };

    // Insert new image
    const result = await db.collection('mobile_images').insertOne(newImage);

    return NextResponse.json({
      status: 'success',
      message: 'Image uploaded successfully',
      imageId: result.insertedId
    });

  } catch (error) {
    console.error('Error uploading mobile image:', error);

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

// GET: Retrieve images for a specific mobile
export async function GET(request) {
  try {
    const user = await getUserFromToken(request);
    const db = await connectDB();

    // Extract mobile ID from query params
    const { searchParams } = new URL(request.url);
    const mobileId = searchParams.get('mobileId');

    if (!mobileId) {
      return NextResponse.json(
        { status: 'error', message: 'Mobile ID is required' },
        { status: 400 }
      );
    }

    // Find mobile images
    const images = await db.collection('mobile_images').find({
      mobileId: new ObjectId(mobileId),
      isActive: true,
      uploadedBy: new ObjectId(user.userId)
    }).toArray();

    return NextResponse.json({
      status: 'success',
      images
    });

  } catch (error) {
    console.error('Error fetching mobile images:', error);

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