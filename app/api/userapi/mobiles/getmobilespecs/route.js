// app/api/userapi/mobiles/getmobilespecs/route.js
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';

export async function GET() {
  try {
    // Connect to database
    const db = await connectDB();

    // Fetch all active mobile specifications
    const specs = await db.collection('mobilespecs')
      .find({ isActive: true })
      .project({
        name: 1,
        subnames: 1
      })
      .toArray();

    return NextResponse.json(specs, { status: 200 });

  } catch (error) {
    console.error('Error fetching mobile specifications:', error);
    return NextResponse.json(
      { 
        status: 'error',
        message: 'Failed to fetch mobile specifications'
      },
      { status: 500 }
    );
  }
}