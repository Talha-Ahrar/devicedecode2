import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { verify } from 'jsonwebtoken';

export async function GET(req, { params }) {
  // Use await params (Next.js 15+ requirement if applicable, good practice regardless for dynamic routes now)
  const { id } = await params; 

  const token = req.cookies.get('token')?.value;
  if (!token) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

  try {
    const db = await connectDB();
    const article = await db.collection('articles').findOne({ _id: new ObjectId(id) });

    if (!article) return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });

    return NextResponse.json({ success: true, article });
  } catch (error) {
    return NextResponse.json({ success: false, error: 'Server error' }, { status: 500 });
  }
}