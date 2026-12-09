import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { unstable_cache } from 'next/cache';

export const revalidate = 600; // 10 min cache — no force-dynamic

const fetchTickerByCountry = unstable_cache(
  async (country) => {
    const db = await connectDB();
    const now = new Date();
    const news = await db.collection('newstickers')
      .find({
        isActive: true,
        startDate: { $lte: now },
        endDate: { $gte: now },
        $or: [
          { countries: 'ALL' },
          { countries: country },
          { countries: { $exists: false } },
          { countries: { $size: 0 } },
        ],
      })
      .sort({ createdAt: -1 })
      .limit(10)
      .toArray();

    return news.map(item => ({
      _id: item._id.toString(),
      title: item.title || '',
      link: item.link || '',
      description: item.description || '',
      tickerType: item.tickerType || 'internal',
    }));
  },
  ['newsticker'],
  { revalidate: 600, tags: ['newsticker'] }
);

export async function GET(req) {
  try {
    let country =
      req.headers.get('x-user-country') ||
      req.headers.get('x-vercel-ip-country') ||
      req.headers.get('cf-ipcountry');

    country = (country || 'US').toUpperCase().trim();
    if (!/^[A-Z]{2}$/.test(country)) country = 'US';

    const data = await fetchTickerByCountry(country);

    return NextResponse.json(
      { success: true, country, count: data.length, data },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=600, stale-while-revalidate=3600',
        },
      }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, country: 'US', count: 0, data: [] },
      { status: 200 }
    );
  }
}

export async function OPTIONS() {
  return NextResponse.json({}, {
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, x-user-country',
    }
  });
}