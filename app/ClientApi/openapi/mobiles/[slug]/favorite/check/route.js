import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET;

export async function GET(request, context) {
  try {
    // FIXED: Await the params Promise
    const params = await context.params;
    
    if (!params?.slug) {
      return NextResponse.json({ 
        success: false,
        message: 'Mobile slug is required'
      }, { status: 400 });
    }

    const cookieStore = await cookies();
    const token = cookieStore.get('token');

    const db = await connectDB();
    
    // Now params.slug is properly accessible
    const mobile = await db.collection('mobiles').findOne({ 
      slug: params.slug 
    });

    if (!mobile) {
      return NextResponse.json({ 
        success: false,
        message: 'Mobile not found' 
      }, { status: 404 });
    }

    // Default response for unauthenticated users
    const defaultResponse = {
      success: true,
      isFavorite: false,
      favoritesCount: mobile.favorites?.default || 0
    };

    if (!token) {
      return NextResponse.json(defaultResponse);
    }

    try {
      const decoded = jwt.verify(token.value, JWT_SECRET);
      if (!decoded?.userId) {
        return NextResponse.json(defaultResponse);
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

    } catch (jwtError) {
      console.error('JWT verification failed:', jwtError);
      return NextResponse.json(defaultResponse);
    }

  } catch (error) {
    console.error('Favorite check error:', error);
    return NextResponse.json({ 
      success: false,
      message: 'Failed to check favorite status',
      isFavorite: false,
      favoritesCount: 0
    }, { status: 500 });
  }
}