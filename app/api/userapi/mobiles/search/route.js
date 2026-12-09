// app/api/userapi/mobiles/search/route.js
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

export async function GET(request) {
  try {
    const user = await getUserFromToken(request);
    const db = await connectDB();

    // Extract search query from request
    const { searchParams } = new URL(request.url);
    const searchQuery = searchParams.get('q');

    if (!searchQuery || searchQuery.length < 2) {
      return NextResponse.json({
        status: 'error',
        message: 'Search query must be at least 2 characters'
      }, { status: 400 });
    }

    // Create a regex pattern for case-insensitive search
    const searchPattern = new RegExp(searchQuery, 'i');

    // Find mobiles matching the search query without filtering for existing images
    const mobiles = await db.collection('mobiles')
      .find({
        isActive: true,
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
        headerImage: 1
      })
      .limit(10) // Limit to 10 results
      .toArray();

    return NextResponse.json({
      status: 'success',
      mobiles: mobiles
    });
    
  } catch (error) {
    console.error('Error searching mobiles:', error);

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