// Route: app/api/mobiles/[slug]/favorite/route.js
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { ObjectId } from 'mongodb';

const JWT_SECRET = process.env.JWT_SECRET;

export async function POST(request, { params }) {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get('token');

    if (!token) {
      return NextResponse.json({ 
        success: false,
        message: 'Unauthorized' 
      }, { status: 401 });
    }

    let decoded;
    try {
      decoded = jwt.verify(token.value, JWT_SECRET);
    } catch {
      return NextResponse.json({ 
        success: false,
        message: 'Invalid token' 
      }, { status: 401 });
    }

    const db = await connectDB();
    
    const user = await db.collection('clientuser').findOne({
      _id: new ObjectId(decoded.userId)
    });

    if (!user) {
      return NextResponse.json({ 
        success: false,
        message: 'User not found' 
      }, { status: 401 });
    }

    const mobile = await db.collection('mobiles').findOne({ 
      slug: params.slug 
    });
    
    if (!mobile) {
      return NextResponse.json({ 
        success: false,
        message: 'Mobile not found' 
      }, { status: 404 });
    }

    // Check if user has already favorited this mobile
    const existingFavorite = await db.collection('favorites').findOne({
      userId: new ObjectId(decoded.userId),
      mobileId: mobile._id
    });

    let newFavoriteStatus;
    
    if (existingFavorite) {
      // Remove favorite
      await db.collection('favorites').deleteOne({
        userId: new ObjectId(decoded.userId),
        mobileId: mobile._id
      });
      
      // Decrement favorites count
      await db.collection('mobiles').updateOne(
        { _id: mobile._id },
        { $inc: { 'favorites.default': -1 } }
      );
      
      newFavoriteStatus = false;
    } else {
      // Add favorite
      await db.collection('favorites').insertOne({
        userId: new ObjectId(decoded.userId),
        mobileId: mobile._id,
        createdAt: new Date()
      });
      
      // Increment favorites count
      await db.collection('mobiles').updateOne(
        { _id: mobile._id },
        { $inc: { 'favorites.default': 1 } }
      );
      
      newFavoriteStatus = true;
    }

    // Get updated favorites count
    const updatedMobile = await db.collection('mobiles').findOne({ _id: mobile._id });
    const updatedCount = updatedMobile.favorites?.default || 0;

    return NextResponse.json({
      success: true,
      message: newFavoriteStatus ? 'Added to favorites' : 'Removed from favorites',
      isFavorite: newFavoriteStatus,
      favoritesCount: updatedCount
    });

  } catch (error) {
    // console.error('Favorite toggle error:', error);
    return NextResponse.json({ 
      success: false,
      message: 'Internal server error' 
    }, { status: 500 });
  }
}

// Add check endpoint
export async function GET(request, { params }) {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get('token');

    if (!token) {
      return NextResponse.json({ 
        success: true,
        isFavorite: false
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token.value, JWT_SECRET);
    } catch {
      return NextResponse.json({ 
        success: true,
        isFavorite: false
      });
    }

    const db = await connectDB();
    
    const mobile = await db.collection('mobiles').findOne({ 
      slug: params.slug 
    });
    
    if (!mobile) {
      return NextResponse.json({ 
        success: false,
        message: 'Mobile not found' 
      }, { status: 404 });
    }

    const favorite = await db.collection('favorites').findOne({
      userId: new ObjectId(decoded.userId),
      mobileId: mobile._id
    });

    return NextResponse.json({
      success: true,
      isFavorite: !!favorite,
      favoritesCount: mobile.favorites?.default || 0
    });

  } catch (error) {
    // console.error('Check favorite error:', error);
    return NextResponse.json({ 
      success: false,
      message: 'Internal server error' 
    }, { status: 500 });
  }
}