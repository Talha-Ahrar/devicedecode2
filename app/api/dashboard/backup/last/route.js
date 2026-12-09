import { NextResponse } from 'next/server';
import { verify } from 'jsonwebtoken';
import { connectDB } from '@/lib/mongodb';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request) {
  const token = request.cookies.get('token')?.value;
  try {
    if (!token || !process.env.JWT_SECRET) throw new Error('Unauthorized');
    const user = verify(token, process.env.JWT_SECRET);
    if (user.role !== 'admin') throw new Error('Unauthorized');
  } catch {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const db = await connectDB();

    const lastBackup = await db.collection('backup_meta').findOne({ _id: 'last_backup' });

    return NextResponse.json({
      success: true,
      timestamp: lastBackup?.timestamp || null,
      collections: lastBackup?.collections || []
    }, { headers: { 'Cache-Control': 'no-store, max-age=0' } });
  } catch (error) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
