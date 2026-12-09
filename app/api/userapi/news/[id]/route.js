import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';

const JWT_SECRET = process.env.JWT_SECRET;

// 1. UPDATE (PUT) - Edit News (Full Update)
export async function PUT(request, { params }) {
  try {
    const { id } = await params;
    const NewsId = id;

    if (!JWT_SECRET) {
      return NextResponse.json({ error: 'JWT_SECRET is not defined' }, { status: 500 });
    }

    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    
    if (!NewsId || !ObjectId.isValid(NewsId)) {
      return NextResponse.json({ message: 'Invalid News ID' }, { status: 400 });
    }

    const db = await connectDB();
    const data = await request.json();

    // Fetch User details to check Role
    const user = await db.collection('usersadmin').findOne({ _id: new ObjectId(decoded.userId) });
    
    if (!user) {
        return NextResponse.json({ message: 'User not found' }, { status: 404 });
    }

    // Remove _id from data
    const updateData = { ...data };
    delete updateData._id;

    // Add updatedAt timestamp
    updateData.updatedAt = new Date();

    // --- GUEST LOGIC START ---
    // If Guest User edits, FORCE Unapproved and Inactive.
    if (user.isGuestPost) {
        updateData.isApproved = false; // Reset approval
        updateData.isActive = false;   // Take offline
    }
    // --- GUEST LOGIC END ---

    // Check if the News exists and belongs to the user
    const existingNews = await db.collection('news').findOne({
      _id: new ObjectId(NewsId),
      createdBy: decoded.userId
    });

    if (!existingNews) {
      return NextResponse.json(
        { message: 'News not found or you do not have permission to edit it' },
        { status: 404 }
      );
    }

    // Update the News
    const result = await db.collection('news').updateOne(
      { _id: new ObjectId(NewsId) },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ message: 'News not found' }, { status: 404 });
    }

    return NextResponse.json({
      message: user.isGuestPost ? 'News updated and sent for re-approval' : 'News updated successfully'
    }, { status: 200 });

  } catch (error) {
    console.error('Error:', error);
    if (error.name === 'JsonWebTokenError') {
      return NextResponse.json({ message: 'Invalid token' }, { status: 401 });
    }
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}

// 2. FETCH (GET) - Single News Details
export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const NewsId = id;

    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    
    if (!NewsId || !ObjectId.isValid(NewsId)) {
      return NextResponse.json({ message: 'Invalid News ID' }, { status: 400 });
    }

    const db = await connectDB();
    
    const News = await db.collection('news').findOne({ 
      _id: new ObjectId(NewsId),
      createdBy: decoded.userId
    });

    if (!News) {
      return NextResponse.json({ message: 'News not found' }, { status: 404 });
    }

    // Populate Content Type if exists
    if (News.NewsType && ObjectId.isValid(News.NewsType)) {
      const newsTypeDoc = await db.collection('newscategories').findOne({
        _id: new ObjectId(News.NewsType)
      });
      
      if (newsTypeDoc) {
        News.NewsType = newsTypeDoc; // Or structure as needed
      }
    }

    return NextResponse.json(News, { status: 200 });
  } catch (error) {
    console.error('Error:', error);
    if (error.name === 'JsonWebTokenError') {
      return NextResponse.json({ message: 'Invalid token' }, { status: 401 });
    }
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}

// 3. DELETE - Remove News
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const NewsId = id;

    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    
    if (!NewsId || !ObjectId.isValid(NewsId)) {
      return NextResponse.json({ message: 'Invalid News ID' }, { status: 400 });
    }

    const db = await connectDB();
    
    const result = await db.collection('news').deleteOne({ 
      _id: new ObjectId(NewsId),
      createdBy: decoded.userId
    });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { message: 'News not found or you do not have permission to delete it' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: 'News deleted successfully'
    }, { status: 200 });
  } catch (error) {
    console.error('Error:', error);
    if (error.name === 'JsonWebTokenError') {
      return NextResponse.json({ message: 'Invalid token' }, { status: 401 });
    }
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}

// 4. PATCH - Update Status (Toggle Active/Inactive)
export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const NewsId = id;

    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    
    if (!NewsId || !ObjectId.isValid(NewsId)) {
      return NextResponse.json({ message: 'Invalid News ID' }, { status: 400 });
    }

    const db = await connectDB();
    const data = await request.json();

    // Fetch User details
    const user = await db.collection('usersadmin').findOne({ _id: new ObjectId(decoded.userId) });

    const allowedUpdates = {};
    
    // LOGIC: Guest Users security check for isActive Toggle
    if ('isActive' in data) {
        // If guest tries to turn it ON (true)
        if (user.isGuestPost && data.isActive === true) {
             const currentNews = await db.collection('news').findOne({ _id: new ObjectId(NewsId) });
             // Block if not approved
             if (!currentNews?.isApproved) {
                 return NextResponse.json({ message: 'Waiting for Admin Approval' }, { status: 403 });
             }
        }
        allowedUpdates.isActive = data.isActive;
    }
    
    allowedUpdates.updatedAt = new Date();

    if (Object.keys(allowedUpdates).length === 1) { 
      return NextResponse.json({ message: 'No valid fields to update' }, { status: 400 });
    }

    const result = await db.collection('news').updateOne(
      { 
        _id: new ObjectId(NewsId),
        createdBy: decoded.userId
      },
      { $set: allowedUpdates }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { message: 'News not found or you do not have permission to update it' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: 'News updated successfully'
    }, { status: 200 });
  } catch (error) {
    console.error('Error:', error);
    if (error.name === 'JsonWebTokenError') {
      return NextResponse.json({ message: 'Invalid token' }, { status: 401 });
    }
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
