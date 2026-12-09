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
    await ensureCollection(db, 'mobilebrands');

    const brands = await db.collection('mobilebrands')
      .find({ isActive: true })
      .project({ name: 1, _id: 1 })
      .sort({ name: 1 })
      .toArray();

    return NextResponse.json({ success: true, data: brands });
    
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { success: false, error: 'Database operation failed' },
      { status: 500 }
    );
  }
}