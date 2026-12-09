import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET;

export async function GET(request, context) {
  try {
    // FIX: You MUST await params in Next.js 15
    const params = await context.params; 
    const slug = params.slug;

    const db = await connectDB();
    const mobile = await db.collection('mobiles').findOne({ slug });

    if (!mobile) {
      return NextResponse.json({ success: false, message: 'Mobile not found' }, { status: 404 });
    }

    const cookieStore = await cookies();
    const token = cookieStore.get('token');
    let isFavorite = false;

    if (token) {
      try {
        const decoded = jwt.verify(token.value, JWT_SECRET);
        const favorite = await db.collection('favorites').findOne({
          userId: new ObjectId(decoded.userId),
          mobileId: mobile._id
        });
        isFavorite = !!favorite;
      } catch (err) {
        // Token invalid, treat as not favorite
      }
    }

    return NextResponse.json({
      success: true,
      isFavorite,
      favoritesCount: mobile.favorites?.default || 0
    });
  } catch (error) {
    return NextResponse.json({ success: false }, { status: 500 });
  }
}

export async function POST(request, context) {
  try {
    // FIX: You MUST await params in Next.js 15
    const params = await context.params;
    const slug = params.slug;

    const cookieStore = await cookies();
    const token = cookieStore.get('token');

    if (!token) {
      return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
    }

    const decoded = jwt.verify(token.value, JWT_SECRET);
    const db = await connectDB();
    
    const mobile = await db.collection('mobiles').findOne({ slug });
    if (!mobile) return NextResponse.json({ success: false }, { status: 404 });

    const userId = new ObjectId(decoded.userId);
    const existingFavorite = await db.collection('favorites').findOne({
      userId,
      mobileId: mobile._id
    });

    let countChange = existingFavorite ? -1 : 1;

    if (existingFavorite) {
      await db.collection('favorites').deleteOne({ _id: existingFavorite._id });
    } else {
      await db.collection('favorites').insertOne({
        userId,
        mobileId: mobile._id,
        createdAt: new Date()
      });
    }

    // Safely increment/decrement
    const result = await db.collection('mobiles').findOneAndUpdate(
      { _id: mobile._id },
      { $inc: { 'favorites.default': countChange } },
      { returnDocument: 'after' }
    );

    const updatedDoc = result.value || result;

    return NextResponse.json({
      success: true,
      isFavorite: !existingFavorite,
      favoritesCount: Math.max(0, updatedDoc?.favorites?.default || 0)
    });

  } catch (error) {
    console.error("POST Error:", error);
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}