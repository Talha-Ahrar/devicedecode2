// app/api/ClientApi/openapi/getcat_menu/route.js
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { unstable_cache } from 'next/cache';

export const revalidate = 86400; // 1 day ISR

const collectionMap = {
  mobile: 'mobilebrands',
  gadget: 'gadgetcategories',
  news: 'newscategories',
  article: 'articlecategories',
};

function buildSlug(name) {
  return name.toLowerCase().trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

const fetchMenuData = unstable_cache(
  async (type, query, limit) => {
    const db = await connectDB();
    const collectionName = collectionMap[type];
    let searchQuery = { isActive: true };
    if (query.trim()) {
      searchQuery.name = { $regex: query.trim(), $options: 'i' };
    }
    const items = await db.collection(collectionName)
      .find(searchQuery, {
        projection: { _id: 1, name: 1, slug: 1, logo: 1 },
        maxTimeMS: 5000,
      })
      .sort({ name: 1 })
      .limit(Math.min(limit, 500))
      .toArray();

    return items
      .filter(item => item.name && item.isActive !== false)
      .map(item => ({
        id: item._id.toString(),
        name: item.name.trim(),
        slug: item.slug || buildSlug(item.name),
        logo: item.logo || null,
      }));
  },
  ['cat-menu'],
  { revalidate: 86400, tags: ['categories'] }
);

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') || 'mobile';
    const query = searchParams.get('q') || '';
    const limit = parseInt(searchParams.get('limit')) || 200;

    if (!['mobile', 'gadget', 'news', 'article'].includes(type)) {
      return NextResponse.json({ success: false, message: 'Invalid type', data: [] }, { status: 400 });
    }

    const data = await fetchMenuData(type, query, limit);

    return NextResponse.json(
      { success: true, data, meta: { total: data.length, type, query } },
      {
        status: 200,
        headers: {
          'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
          'Content-Type': 'application/json',
        },
      }
    );
  } catch (error) {
    return NextResponse.json(
      { success: false, message: 'Failed to fetch categories', data: [] },
      { status: 500, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}