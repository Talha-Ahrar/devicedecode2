import { NextResponse } from 'next/server';
import { BSON } from 'mongodb';
import { verify } from 'jsonwebtoken';
import { connectDB } from '@/lib/mongodb';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

function unauthorized() {
  return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
}

function isAuthenticated(request) {
  const token = request.cookies.get('token')?.value;
  if (!token || !process.env.JWT_SECRET) return false;
  try {
    const user = verify(token, process.env.JWT_SECRET);
    return user.role === 'admin';
  } catch {
    return false;
  }
}

const PAGE_SIZE = 50;
const PAGE_BYTES = 3 * 1024 * 1024;
const headers = { 'Cache-Control': 'no-store, max-age=0' };

// A single MongoDB document can exceed the buffered response limit. Stream
// those pages as UTF-8 byte chunks, keeping the JSON contract unchanged.
function pageResponse(data, bytes) {
  if (bytes <= PAGE_BYTES) return NextResponse.json(data, { headers });

  const body = Buffer.from(JSON.stringify(data));
  let offset = 0;
  const stream = new ReadableStream({
    pull(controller) {
      const end = Math.min(offset + 64 * 1024, body.length);
      controller.enqueue(body.subarray(offset, end));
      offset = end;
      if (offset === body.length) controller.close();
    }
  }, { highWaterMark: 0 });
  return new Response(stream, {
    headers: { ...headers, 'Content-Type': 'application/json; charset=utf-8' }
  });
}

function validCollection(name) {
  return typeof name === 'string'
    && /^[A-Za-z0-9_.-]{1,120}$/.test(name)
    && name !== 'backup_meta'
    && !name.startsWith('system.');
}

export async function GET(request) {
  if (!isAuthenticated(request)) return unauthorized();

  try {
    const params = new URL(request.url).searchParams;
    const name = params.get('collection');
    if (name !== null && !validCollection(name)) {
      return NextResponse.json({ success: false, error: 'Invalid collection' }, { status: 400 });
    }

    let filter = {};
    if (params.has('after')) {
      try {
        const lastId = BSON.EJSON.parse(params.get('after'), { relaxed: false });
        // $expr compares BSON types as well as values, so mixed _id types are
        // not silently omitted by MongoDB's query type-bracketing rules.
        filter = { $expr: { $gt: ['$_id', { $literal: lastId }] } };
      } catch {
        return NextResponse.json({ success: false, error: 'Invalid backup cursor' }, { status: 400 });
      }
    }

    const db = await connectDB();
    if (name === null) {
      const collections = await db.listCollections({}, { nameOnly: true, maxTimeMS: 8000 }).toArray();
      return NextResponse.json({
        success: true,
        collections: collections.map(({ name }) => name).filter(validCollection),
        timestamp: new Date().toISOString(),
        database: process.env.MONGODB_DB || 'ddevice',
        formatVersion: 2,
        serialization: 'mongodb-ejson'
      }, { headers });
    }

    // Read one bounded page, not the entire database in a single invocation.
    const cursor = db.collection(name).find(filter, { maxTimeMS: 8000 })
      .sort({ _id: 1 }).limit(PAGE_SIZE + 1).batchSize(10);
    const documents = [];
    let bytes = 0;
    let nextCursor = null;
    let lastId;
    try {
      for await (const document of cursor) {
        const serialized = BSON.EJSON.serialize(document);
        const size = Buffer.byteLength(JSON.stringify(serialized));
        // Permit one oversized document on its own page; never omit it or
        // reject the backup just because it cannot fit a buffered response.
        if (documents.length === PAGE_SIZE || (documents.length > 0 && bytes + size > PAGE_BYTES)) {
          nextCursor = BSON.EJSON.stringify(lastId, { relaxed: false });
          break;
        }
        documents.push(serialized);
        bytes += size;
        lastId = document._id;
      }
    } finally {
      await cursor.close();
    }

    return pageResponse({ success: true, documents, nextCursor }, bytes);
  } catch (error) {
    console.error('Backup read error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500, headers });
  }
}

// Only record completion after the browser has assembled the whole archive.
export async function POST(request) {
  if (!isAuthenticated(request)) return unauthorized();
  try {
    const { timestamp, collectionStats } = await request.json();
    if (typeof timestamp !== 'string' || !Number.isFinite(Date.parse(timestamp))
      || !Array.isArray(collectionStats)
      || !collectionStats.every(({ name, count }) => validCollection(name) && Number.isSafeInteger(count) && count >= 0)) {
      return NextResponse.json({ success: false, error: 'Invalid backup summary' }, { status: 400 });
    }
    const db = await connectDB();
    await db.collection('backup_meta').updateOne(
      { _id: 'last_backup' },
      { $set: { timestamp, status: 'success', collections: collectionStats } },
      { upsert: true, maxTimeMS: 8000 }
    );
    return NextResponse.json({ success: true }, { headers });
  } catch (error) {
    console.error('Backup completion error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500, headers });
  }
}
