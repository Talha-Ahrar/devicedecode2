// app/api/admin/keywords/mark-updated/route.js
// Mark keywords as updated in database

import { connectDB } from '@/lib/mongodb';

export async function POST(req) {
  try {
    const { keywords } = await req.json();

    if (!keywords || !Array.isArray(keywords)) {
      return new Response(JSON.stringify({ error: 'Keywords array required' }), { status: 400 });
    }

    const db = await connectDB();
    const collection = db.collection('keyword_tracking');

    // Prepare bulk operations
    const ops = keywords.map(query => ({
      updateOne: {
        filter: { query },
        update: {
          $set: {
            query,
            markedUpdated: true,
            updatedAt: new Date(),
          },
          $setOnInsert: {
            createdAt: new Date(),
          },
        },
        upsert: true,
      },
    }));

    // Execute bulk operations
    const result = await collection.bulkWrite(ops);

    return new Response(
      JSON.stringify({
        success: true,
        updated: result.modifiedCount,
        created: result.upsertedCount,
      }),
      { status: 200 }
    );
  } catch (error) {
    console.error('Mark Updated Error:', error);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}

// Get marked keywords
export async function GET() {
  try {
    const db = await connectDB();
    const collection = db.collection('keyword_tracking');

    const markedKeywords = await collection
      .find({ markedUpdated: true })
      .sort({ updatedAt: -1 })
      .toArray();

    return new Response(JSON.stringify({ success: true, keywords: markedKeywords }), { status: 200 });
  } catch (error) {
    console.error('Get Marked Keywords Error:', error);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}
