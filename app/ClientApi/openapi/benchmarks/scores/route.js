import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';

// GET /ClientApi/openapi/benchmarks/scores?slugs=a,b,c
// Lightweight per-category benchmark scores used by the compare page.
export async function GET(request) {
  try {
    const slugs = (new URL(request.url).searchParams.get('slugs') || '')
      .split(',')
      .map(s => s.trim())
      .filter(Boolean)
      .slice(0, 6);

    if (!slugs.length) {
      return NextResponse.json({ success: true, data: {} });
    }

    const db = await connectDB();
    const docs = await db.collection('mobileBenchmarks')
      .find({ mobileSlug: { $in: slugs } })
      .project({ mobileSlug: 1, scores: 1 })
      .toArray();

    const data = {};
    for (const doc of docs) data[doc.mobileSlug] = doc.scores || {};

    return NextResponse.json({ success: true, data }, {
      headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200' }
    });
  } catch (error) {
    console.error('Benchmark scores error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
