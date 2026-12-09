import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { cookies } from 'next/headers';
import { unstable_cache } from 'next/cache';

const corsHeaders = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, User-Agent, Accept',
};

const mobileProjection = {
  _id: 1, brand: 1, model: 1, headerImage: 1, seoTitle: 1,
  metaDescription: 1, releaseDate: 1, slug: 1, tags: 1,
  ramStorage: 1, sections: 1, Price: 1, expectedReleaseDate: 1,
  reviews: 1, averageRating: 1, totalReviews: 1,
  createdAt: 1, updatedAt: 1, favorites: 1, isActive: 1,
};

// Cache DB fetch per slug — revalidates every hour
const fetchMobileBySlug = unstable_cache(
  async (slug) => {
    const db = await connectDB();
    const mobile = await db.collection('mobiles').findOne(
      { slug, isActive: true },
      { projection: mobileProjection }
    );
    if (!mobile || mobile.isActive !== true) return null;
    return mobile;
  },
  ['mobile-slug'],
  { revalidate: 3600, tags: ['mobiles'] }
);


export async function GET(request, { params }) {
  const startTime = Date.now();
  try {
    const { slug } = await params;

    if (!slug || typeof slug !== 'string' || slug.length < 2) {
      return NextResponse.json(
        { success: false, message: 'Valid mobile device slug parameter is required', error: 'INVALID_SLUG' },
        { status: 400, headers: corsHeaders }
      );
    }

    const userAgentStr = request.headers.get('user-agent') || '';
    const isBot = /bot|crawl|spider|search|facebook|twitter|linkedin|pinterest|instagram|whatsapp|telegram/i.test(userAgentStr);

    const mobile = await fetchMobileBySlug(slug);

    if (!mobile) {
      return NextResponse.json(
        { success: false, message: 'Mobile device not found', error: 'DEVICE_NOT_FOUND' },
        { status: 404, headers: corsHeaders }
      );
    }

    const cookieStore = await cookies();
    const viewKey = `view_${slug}`;
    const lastView = cookieStore.get(viewKey);
    let shouldCount = !isBot;

    if (lastView && !isBot) {
      try {
        const cookieData = JSON.parse(lastView.value);
        const lastViewDate = new Date(cookieData.timestamp);
        const now = new Date();
        shouldCount = lastViewDate.toDateString() !== now.toDateString();
      } catch {
        const lastViewDate = new Date(lastView.value);
        const now = new Date();
        shouldCount = lastViewDate.toDateString() !== now.toDateString();
      }
    }

    const transformedData = {
      id: mobile._id.toString(),
      brand: mobile.brand,
      model: mobile.model,
      fullName: `${mobile.brand} ${mobile.model}`,
      headerImage: mobile.headerImage,
      seoTitle: mobile.seoTitle || `${mobile.brand} ${mobile.model} Specifications & Price`,
      metaDescription: mobile.metaDescription ||
        `Explore ${mobile.brand} ${mobile.model} specifications and available pricing on DeviceDecode.`,
      tags: (mobile.tags || []).filter(tag => tag && tag.trim()),
      releaseDate: mobile.releaseDate,
      expectedReleaseDate: mobile.expectedReleaseDate || '',
      slug: mobile.slug,
      ramStorage: (mobile.ramStorage || []).map(v => ({ ram: v.ram || 0, storage: v.storage || 0 })),
      sections: mobile.sections || {},
      prices: (mobile.Price || []).map(p => ({
        ...p, price: p.price,
        description: p.description || `${mobile.brand} ${mobile.model}`,
      })),
      reviews: mobile.reviews || [],
      averageRating: Number(mobile.averageRating || 0),
      totalReviews: Number(mobile.totalReviews || 0),
      favorites: mobile.favorites || { default: 0 },
      createdAt: mobile.createdAt,
      updatedAt: mobile.updatedAt,
      isActive: true,
    };

    const isComingSoon = mobile.releaseDate === 'Coming Soon';
    const cacheMaxAge = isComingSoon ? 1800 : 3600;
    const staleWhileRevalidate = isComingSoon ? 600 : 86400;

    const response = NextResponse.json(
      { success: true, data: transformedData },
      {
        headers: {
          ...corsHeaders,
          'Cache-Control': `public, s-maxage=${cacheMaxAge}, stale-while-revalidate=${staleWhileRevalidate}`,
          'X-Response-Time': `${Date.now() - startTime}ms`,
        },
      }
    );

    if (shouldCount) {
      // fire-and-forget view increment — does not block response
      setImmediate(async () => {
        try {
          const db = await connectDB();
          await db.collection('mobiles').updateOne(
            { _id: mobile._id, isActive: true },
            { $inc: { 'views.default': 1 } }
          );
        } catch { /* non-critical */ }
      });

      const now = new Date();
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(0, 0, 0, 0);

      response.cookies.set(viewKey, JSON.stringify({ timestamp: now.toISOString(), device: mobile.slug }), {
        expires: tomorrow,
        path: '/',
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
      });
    }

    return response;
  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Internal server error', error: 'INTERNAL_SERVER_ERROR' },
      { status: 500, headers: { ...corsHeaders, 'Cache-Control': 'no-store' } }
    );
  }
}

export async function OPTIONS(request) {
  const origin = request.headers.get('origin');
  const allowedOrigins = [
    'https://www.devicedecode.com',
    'https://devicedecode.com',
    'http://localhost:3000'
  ];
  
  const responseHeaders = {
    ...corsHeaders,
    'Access-Control-Allow-Origin': allowedOrigins.includes(origin) ? origin : '*',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
  
  return NextResponse.json(
    { message: 'CORS preflight successful' }, 
    { status: 200, headers: responseHeaders }
  );
}
