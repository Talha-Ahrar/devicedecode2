import { NextResponse } from 'next/server';
import { verify } from 'jsonwebtoken';
import { connectDB } from '@/lib/mongodb';

const VISITOR_DATA_COLLECTIONS = [
  'page_visits',
  'visitor_logs',
  'visitor_countries',
  'article_analytics',
  'newsViews',
  'gadgetviews'
];

function isAdmin(request) {
  const token = request.cookies.get('token')?.value;
  if (!token || !process.env.JWT_SECRET) return false;

  try {
    return verify(token, process.env.JWT_SECRET).role === 'admin';
  } catch {
    return false;
  }
}

export async function DELETE(request) {
  if (!isAdmin(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    if (body.confirmation !== 'DELETE VISITOR DATA') {
      return NextResponse.json(
        { success: false, error: 'Confirmation is required' },
        { status: 400 }
      );
    }

    const db = await connectDB();
    const deleted = {};
    for (const collectionName of VISITOR_DATA_COLLECTIONS) {
      const result = await db.collection(collectionName).deleteMany({});
      deleted[collectionName] = result.deletedCount;
    }

    return NextResponse.json({ success: true, deleted }, {
      headers: { 'Cache-Control': 'no-store' }
    });
  } catch (error) {
    console.error('Visitor data cleanup failed:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Could not clear visitor data' },
      { status: 500 }
    );
  }
}
