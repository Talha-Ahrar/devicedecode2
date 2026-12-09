// app/api/dashboard/mobiles/search/route.js
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verify } from 'jsonwebtoken';

async function verifyToken(request) {
  const token = request.cookies.get('token')?.value;
  if (!token) return null;
  
  try {
    const decoded = verify(token, process.env.JWT_SECRET);
    return {
      userId: decoded.userId,
      email: decoded.email
    };
  } catch (error) {
    return null;
  }
}

async function ensureCollection(db, collectionName) {
  const collections = await db.listCollections().toArray();
  if (!collections.some(col => col.name === collectionName)) {
    await db.createCollection(collectionName);
  }
}

export async function GET(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    await ensureCollection(db, 'mobiles');

    // Extract search query from request
    const { searchParams } = new URL(request.url);
    const searchQuery = searchParams.get('q');

    if (!searchQuery || searchQuery.length < 2) {
      return NextResponse.json({
        success: false,
        error: 'Search query must be at least 2 characters'
      }, { status: 400 });
    }

    // Create a regex pattern for case-insensitive search
    const searchPattern = new RegExp(searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

    // Find mobiles matching the search query
    const mobiles = await db.collection('mobiles')
      .find({
        $or: [
          { brand: searchPattern },
          { model: searchPattern },
          { seoTitle: searchPattern }
        ]
      })
      .project({
        _id: 1,
        brand: 1,
        model: 1,
        releaseDate: 1,
        slug: 1,
        headerImage: 1,
        isActive: 1
      })
      .limit(10) // Limit to 10 results
      .toArray();

    return NextResponse.json({
      success: true,
      data: mobiles,
      userAccess: {
        isAdmin: true
      }
    });
    
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { success: false, error: 'Database operation failed' },
      { status: 500 }
    );
  }
}