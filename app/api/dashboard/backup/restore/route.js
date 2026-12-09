import { NextResponse } from 'next/server';
import { BSON, ObjectId } from 'mongodb';
import { verify } from 'jsonwebtoken';
import { connectDB } from '@/lib/mongodb';

export const dynamic = 'force-dynamic';

function authenticate(request) {
  const token = request.cookies.get('token')?.value;
  if (!token || !process.env.JWT_SECRET) return false;
  try {
    const user = verify(token, process.env.JWT_SECRET);
    return user.role === 'admin';
  } catch {
    return false;
  }
}

function validCollectionName(name) {
  return typeof name === 'string'
    && /^[A-Za-z0-9_.-]{1,120}$/.test(name)
    && name !== 'backup_meta'
    && !name.startsWith('system.');
}

function restoreLegacyId(document) {
  if (
    document
    && typeof document._id === 'string'
    && /^[a-fA-F0-9]{24}$/.test(document._id)
  ) {
    return { ...document, _id: new ObjectId(document._id) };
  }
  return document;
}

export async function POST(request) {
  if (!authenticate(request)) {
    return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { collection, documents, confirmation } = body;

    if (confirmation !== 'RESTORE DATABASE') {
      return NextResponse.json({ success: false, error: 'Confirmation is required' }, { status: 400 });
    }
    if (!validCollectionName(collection) || !Array.isArray(documents)) {
      return NextResponse.json({ success: false, error: 'Invalid backup data' }, { status: 400 });
    }
    if (documents.length > 250) {
      return NextResponse.json({ success: false, error: 'Restore batches are limited to 250 documents' }, { status: 413 });
    }

    const restored = BSON.EJSON.deserialize(documents).map(restoreLegacyId);
    const withIds = restored.filter((document) => document && document._id !== undefined);
    const withoutIds = restored.filter((document) => document && document._id === undefined);
    const db = await connectDB();
    const target = db.collection(collection);

    if (withIds.length) {
      await target.bulkWrite(
        withIds.map((document) => ({
          replaceOne: {
            filter: { _id: document._id },
            replacement: document,
            upsert: true
          }
        })),
        { ordered: false }
      );
    }
    if (withoutIds.length) await target.insertMany(withoutIds, { ordered: false });

    return NextResponse.json({
      success: true,
      collection,
      restored: restored.length
    }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Backup restore error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Restore failed' },
      { status: 500 }
    );
  }
}
