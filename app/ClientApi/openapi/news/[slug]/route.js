import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { unstable_cache } from 'next/cache';

// Cached DB fetch — persists across serverless cold starts, revalidates every hour
const fetchNewsBySlug = unstable_cache(
  async (slug) => {
    const db = await connectDB();
    const news = await db.collection('news').findOne({ slug, isActive: true });
    if (!news) return null;
    delete news.views;

    // Strip base64 images from payload
    if (news.headerImage?.startsWith('data:image/')) news.headerImage = `/api/news-image/${slug}`;
    if (news.image?.startsWith('data:image/')) news.image = `/api/news-image/${slug}`;
    if (news.featuredImage?.startsWith('data:image/')) news.featuredImage = `/api/news-image/${slug}`;

    // Category lookup
    let categoryName = 'Uncategorized';
    if (news.NewsType) {
      try {
        const catId = new ObjectId(news.NewsType);
        const category = await db.collection('newscategories').findOne({ _id: catId });
        if (category) categoryName = category.name;
      } catch {
        const fallbackCat = await db.collection('newscategories').findOne({ _id: news.NewsType });
        if (fallbackCat) categoryName = fallbackCat.name;
      }
    }

    // Related news
    let relatedNews = [];
    if (news.NewsType) {
      const rawRelated = await db.collection('news')
        .find({ NewsType: news.NewsType, _id: { $ne: news._id }, isActive: true })
        .sort({ createdAt: -1 })
        .limit(3)
        .project({ headerImage: 1, title: 1, slug: 1, createdAt: 1 })
        .toArray();

      relatedNews = rawRelated.map(item => {
        if (item.headerImage?.startsWith('data:image/')) item.headerImage = `/api/news-image/${item.slug}`;
        return { ...item, categoryName };
      });
    }

    return { news: { ...news, categoryName }, relatedNews };
  },
  ['news-slug'],
  { revalidate: 3600, tags: ['news'] }
);

// Async view counter (fire-and-forget, does not block response)
async function updateViewCountAsync(slug) {
  try {
    const db = await connectDB();
    await db.collection('news').updateOne({ slug }, { $inc: { views: 1 } });
  } catch (err) {
    console.error('Error updating news view count:', err);
  }
}

export async function GET(request, { params }) {
  try {
    const { slug } = await params;
    if (!slug) return NextResponse.json({ message: 'Invalid slug' }, { status: 400 });

    const { searchParams } = new URL(request.url);
    const skipViewCount = searchParams.get('skipViewCount') === 'true';
    const incrementView = searchParams.get('incrementView') === 'true';

    const responseData = await fetchNewsBySlug(slug);

    if (!responseData) return NextResponse.json({ message: 'News not found' }, { status: 404 });

    if (incrementView && !skipViewCount) setImmediate(() => updateViewCountAsync(slug));

    return NextResponse.json(responseData, {
      status: 200,
      headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' },
    });
  } catch (error) {
    return NextResponse.json({ message: 'Internal Server Error' }, { status: 500 });
  }
}