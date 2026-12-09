import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';

const JWT_SECRET = process.env.JWT_SECRET;

// GET all gadgets (Standard logic)
export async function GET(request) {
  try {
    if (!JWT_SECRET) {
      return NextResponse.json({ error: 'JWT_SECRET is not defined' }, { status: 500 });
    }

    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const db = await connectDB();
    
    // Get query parameters
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 10;
    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || '';
    const viewsMin = searchParams.get('viewsMin') ? parseInt(searchParams.get('viewsMin')) : null;
    const viewsMax = searchParams.get('viewsMax') ? parseInt(searchParams.get('viewsMax')) : null;
    const isFavorite = searchParams.get('isFavorite') === 'true';
    
    // Build query
    const query = { createdBy: decoded.userId };
    
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } },
      ];
    }
    
    if (status === 'active') {
      query.isActive = true;
    } else if (status === 'inactive') {
      query.isActive = false;
    }
    
    if (viewsMin !== null || viewsMax !== null) {
      query.views = {};
      if (viewsMin !== null) query.views.$gte = viewsMin;
      if (viewsMax !== null) query.views.$lte = viewsMax;
    }
    
    if (isFavorite) {
      query.isFavorite = true;
    }
    
    // Get total count
    const total = await db.collection('gadgets').countDocuments(query);
    
    // Get gadgets with pagination
    const gadgets = await db.collection('gadgets')
      .find(query)
      .skip((page - 1) * limit)
      .limit(limit)
      .sort({ createdAt: -1 })
      .toArray();
    
    return NextResponse.json({
      gadgets,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    }, { status: 200 });
  } catch (error) {
    console.error('Error:', error);
    if (error.name === 'JsonWebTokenError') {
      return NextResponse.json({ message: 'Invalid token' }, { status: 401 });
    }
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}

// POST a new gadget (With Quota Check)
export async function POST(request) {
  try {
    if (!JWT_SECRET) {
      return NextResponse.json({ error: 'JWT_SECRET is not defined' }, { status: 500 });
    }

    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const db = await connectDB();
    const data = await request.json();

    // 1. Fetch User details
    const user = await db.collection('usersadmin').findOne({ _id: new ObjectId(decoded.userId) });

    if (!user) {
        return NextResponse.json({ message: 'User not found' }, { status: 404 });
    }

    let isApproved = true; 
    let isActive = data.isActive !== undefined ? data.isActive : true;

    // 2. GUEST POST LOGIC
    if (user.isGuestPost) {
        // A. FORCE STATUS
        isApproved = false; 
        isActive = false;   

        // B. QUOTA CHECK (Strict Real-Time)
        // Get the allowed limit from user object
        const allowedLimit = user.articleQuota?.articles?.allowed || 0;
        
        // Count how many gadgets this user has ALREADY created
        const currentUsage = await db.collection('gadgets').countDocuments({ 
            createdBy: decoded.userId // matches the string ID stored in gadgets
        });

        // Check if limit is reached
        if (currentUsage >= allowedLimit) {
            return NextResponse.json(
                { 
                  message: `Quota Exceeded. You have used ${currentUsage} of ${allowedLimit} gadget posts. Please upgrade your package.` 
                }, 
                { status: 403 }
            );
        }
    }

    const gadget = {
      ...data,
      createdBy: decoded.userId,
      createdAt: new Date(),
      updatedAt: new Date(),
      views: 0,
      favorites: 0,
      isApproved: isApproved,
      isActive: isActive
    };

    const result = await db.collection('gadgets').insertOne(gadget);

    return NextResponse.json({
      message: user.isGuestPost ? 'Gadget submitted for approval' : 'Gadget created successfully',
      gadgetId: result.insertedId,
      isApproved: isApproved
    }, { status: 201 });

  } catch (error) {
    console.error('Error:', error);
    if (error.name === 'JsonWebTokenError') {
      return NextResponse.json({ message: 'Invalid token' }, { status: 401 });
    }
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}