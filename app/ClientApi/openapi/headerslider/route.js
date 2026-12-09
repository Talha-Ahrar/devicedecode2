import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { userAgent } from 'next/server';
import { unstable_cache } from 'next/cache';

export const revalidate = 3600; // 1 hour cache

const fetchSliderData = unstable_cache(
  async (country, isMobile) => {
    const db = await connectDB();
    const collection = db.collection('headerpromotions');
    const now = new Date();

    const projectFields = {
      _id: 0,
      title: 1,
      description: 1,
      link: 1,
      companyName: 1,
      isPromotional: 1,
      ...(isMobile ? { imageBase64Mobile: 1 } : { imageBase64Desktop: 1 }),
    };

    const promotions = await collection.aggregate([
      {
        $match: {
          isActive: true,
          startDate: { $lte: now },
          endDate: { $gte: now },
          $or: [
            { targetCountries: country },
            { targetCountries: { $in: [null, [], ''] } },
            { targetCountries: { $exists: false } },
          ],
        },
      },
      {
        $addFields: {
          sortScore: {
            $cond: { if: { $in: [country, { $ifNull: ['$targetCountries', []] }] }, then: 1, else: 0 },
          },
        },
      },
      { $sort: { sortScore: -1, createdAt: -1 } },
      { $limit: 5 },
      { $project: projectFields },
    ]).toArray();

    return promotions.map(p => {
      if (p.imageBase64Mobile && !p.imageBase64Mobile.startsWith('data:') && !p.imageBase64Mobile.startsWith('http')) {
        p.imageBase64Mobile = `data:image/jpeg;base64,${p.imageBase64Mobile}`;
      }
      if (p.imageBase64Desktop && !p.imageBase64Desktop.startsWith('data:') && !p.imageBase64Desktop.startsWith('http')) {
        p.imageBase64Desktop = `data:image/jpeg;base64,${p.imageBase64Desktop}`;
      }
      return p;
    });
  },
  ['headerslider'],
  { revalidate: 3600, tags: ['headerslider'] }
);

export async function GET(req) {
  const startTime = Date.now();
  try {
    const { device } = userAgent(req);
    const isMobile = device.type === 'mobile';

    const headers = req.headers;
    let country = headers.get('x-user-country') ||
      headers.get('x-vercel-ip-country') ||
      headers.get('cf-ipcountry') || 'US';
    if (country.length > 2) country = 'US';
    country = country.toUpperCase();

    const finalPromotions = await fetchSliderData(country, isMobile);

    return NextResponse.json(
      { success: true, country, promotions: finalPromotions, count: finalPromotions.length },
      {
        headers: {
          'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
          'CDN-Cache-Control': 'public, s-maxage=3600',
          'Vercel-CDN-Cache-Control': 'public, s-maxage=3600',
          'X-Response-Time': `${Date.now() - startTime}ms`,
        },
      }
    );
  } catch (err) {
    return NextResponse.json(
      { success: false, promotions: [], country: 'US' },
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
      'Access-Control-Max-Age': '86400',
    }
  });
}