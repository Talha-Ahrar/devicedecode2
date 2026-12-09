// app/api/userapi/mobile-images/[id]/route.js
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

// GET: Retrieve a specific mobile image
export async function GET(request, { params }) {
  try {
    const user = await getUserFromToken(request);
    const db = await connectDB();

    const image = await db.collection('mobile_images').findOne({
      _id: new ObjectId(params.id),
      uploadedBy: new ObjectId(user.userId),
      isActive: true
    });

    if (!image) {
      return NextResponse.json(
        { status: 'error', message: 'Image not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      status: 'success',
      image
    });

  } catch (error) {
    console.error('Error fetching mobile image:', error);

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

// PUT: Update a mobile image
export async function PUT(request, { params }) {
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

    // Prepare update data
    const updateData = {
      ...(imageData.imageTitle && { imageTitle: imageData.imageTitle }),
      ...(imageData.isPrimaryImage !== undefined && { isPrimaryImage: imageData.isPrimaryImage }),
      updatedAt: new Date()
    };

    // Perform update
    const result = await db.collection('mobile_images').updateOne(
      {
        _id: new ObjectId(params.id),
        uploadedBy: new ObjectId(user.userId),
        isActive: true
      },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { status: 'error', message: 'Image not found or unauthorized' },
        { status: 404 }
      );
    }

    if (result.modifiedCount === 0) {
      return NextResponse.json(
        { status: 'info', message: 'No changes made to the image' },
        { status: 200 }
      );
    }

    return NextResponse.json({
      status: 'success',
      message: 'Image updated successfully'
    });

  } catch (error) {
    console.error('Error updating mobile image:', error);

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

// DELETE: Soft delete a mobile image
export async function DELETE(request, { params }) {
  try {
    const user = await getUserFromToken(request);
    const db = await connectDB();

    const result = await db.collection('mobile_images').updateOne(
      {
        _id: new ObjectId(params.id),
        uploadedBy: new ObjectId(user.userId),
        isActive: true
      },
      { 
        $set: { 
          isActive: false,
          updatedAt: new Date()
        } 
      }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { status: 'error', message: 'Image not found or unauthorized' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      status: 'success',
      message: 'Image deleted successfully'
    });

  } catch (error) {
    console.error('Error deleting mobile image:', error);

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