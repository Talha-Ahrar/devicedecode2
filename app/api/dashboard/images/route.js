import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { verify } from 'jsonwebtoken';

// Helper to verify admin
async function verifyToken(request) {
  const token = request.cookies.get('token')?.value;
  if (!token) return null;
  try {
    const decoded = verify(token, process.env.JWT_SECRET);
    return { userId: decoded.userId, email: decoded.email };
  } catch (error) {
    return null;
  }
}

export async function GET(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 10;
    const searchName = searchParams.get('searchName') || '';
    const searchCreator = searchParams.get('searchCreator') || '';
    const searchTags = searchParams.get('searchTags') || '';
    const userType = searchParams.get('userType') || 'all';

    const db = await connectDB();
    const skip = (page - 1) * limit;

    const pipeline = [
      {
        $lookup: {
          from: 'usersadmin',
          localField: 'uploadedBy',
          foreignField: '_id',
          as: 'uploader'
        }
      },
      { $unwind: { path: '$uploader', preserveNullAndEmptyArrays: true } },
      {
        $match: {
          isActive: true,
          $and: [
            {
              $or: [
                { title: { $regex: searchName, $options: 'i' } },
                { originalName: { $regex: searchName, $options: 'i' } }
              ]
            },
            {
              $or: [
                { 'uploader.username': { $regex: searchCreator, $options: 'i' } },
                { 'uploader.FullName': { $regex: searchCreator, $options: 'i' } }
              ]
            },
            // Tag Filtering Logic
            searchTags ? {
                tags: { $regex: searchTags, $options: 'i' } 
            } : {}
          ]
        }
      }
    ];

    if (userType === 'guest') {
      pipeline.push({ $match: { 'uploader.isGuestPost': true } });
    } else if (userType === 'verified') {
      pipeline.push({ $match: { 'uploader.isGuestPost': { $ne: true } } });
    }

    pipeline.push({
      $facet: {
        metadata: [{ $count: 'total' }],
        data: [
          { $sort: { createdAt: -1 } },
          { $skip: skip },
          { $limit: limit },
          {
            $project: {
              _id: 1,
              filename: 1,
              originalName: 1,
              title: 1,
              tags: 1, // Include tags
              fileSize: 1,
              fileUrl: 1,
              mimeType: 1,
              createdAt: 1,
              uploadedBy: 1,
              uploaderName: '$uploader.FullName',
              uploaderUsername: '$uploader.username',
              isGuestUploader: '$uploader.isGuestPost'
            }
          }
        ]
      }
    });

    const result = await db.collection('images').aggregate(pipeline).toArray();
    const data = result[0].data;
    const total = result[0].metadata[0]?.total || 0;

    return NextResponse.json({
      success: true,
      images: data,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit)
      }
    });

  } catch (error) {
    console.error('GET Images Error:', error);
    return NextResponse.json({ success: false, error: 'Failed to fetch images' }, { status: 500 });
  }
}

export async function PUT(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { imageId, newName, newTags } = await request.json();

    if (!imageId) {
      return NextResponse.json({ success: false, error: 'Missing Image ID' }, { status: 400 });
    }

    const updateFields = { updatedAt: new Date() };
    if (newName) {
        updateFields.originalName = newName;
        updateFields.title = newName;
    }
    if (newTags && Array.isArray(newTags)) {
        updateFields.tags = newTags;
    }

    const db = await connectDB();
    
    const result = await db.collection('images').updateOne(
      { _id: new ObjectId(imageId) },
      { $set: updateFields }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ success: false, error: 'Image not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Image updated successfully'
    });

  } catch (error) {
    console.error('UPDATE Image Error:', error);
    return NextResponse.json({ success: false, error: 'Failed to update image' }, { status: 500 });
  }
}

export async function DELETE(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { imageId } = await request.json();
    if (!imageId) return NextResponse.json({ success: false, error: 'No ID provided' }, { status: 400 });

    const db = await connectDB();

    // --- SAFETY CHECK START ---
    // Check if the Image ID is used in content of Gadgets, News, or Articles.
    // Searching specifically for the ID string in the content field or headerImage field
    // Note: Regex search on large content is heavy, but necessary for safety here.
    
    const checkString = imageId.toString(); 

    // 1. Check Gadgets
    const usedInGadgets = await db.collection('gadgets').findOne({
        $or: [
            { content: { $regex: checkString, $options: 'i' } },
            { headerImage: { $regex: checkString, $options: 'i' } } 
        ]
    });

    if (usedInGadgets) {
        return NextResponse.json({ 
            success: false, 
            error: `Cannot delete: Image is in use in Gadget "${usedInGadgets.title}"` 
        }, { status: 400 });
    }

    // 2. Check News
    const usedInNews = await db.collection('news').findOne({
        $or: [
            { content: { $regex: checkString, $options: 'i' } }
        ]
    });

    if (usedInNews) {
        return NextResponse.json({ 
            success: false, 
            error: `Cannot delete: Image is in use in News "${usedInNews.title}"` 
        }, { status: 400 });
    }

    // 3. Check Articles
    const usedInArticles = await db.collection('articles').findOne({
         $or: [
            { content: { $regex: checkString, $options: 'i' } }
        ]
    });

    if (usedInArticles) {
        return NextResponse.json({ 
            success: false, 
            error: `Cannot delete: Image is in use in Article "${usedInArticles.title}"` 
        }, { status: 400 });
    }
    // --- SAFETY CHECK END ---

    // If safe, proceed to delete
    const result = await db.collection('images').deleteOne({
      _id: new ObjectId(imageId)
    });

    if (result.deletedCount === 0) {
      return NextResponse.json({ success: false, error: 'Image not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, message: 'Image deleted successfully' });
  } catch (error) {
    console.error('DELETE Error:', error);
    return NextResponse.json({ success: false, error: 'Failed to delete image' }, { status: 500 });
  }
}