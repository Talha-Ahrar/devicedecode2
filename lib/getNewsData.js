// lib/getNewsData.js - Server-side data fetching for News pages
import { connectDB } from '@/lib/mongodb';
import { unstable_cache } from 'next/cache';
import { ObjectId } from 'mongodb';

const newsProjection = {
  _id: 1,
  title: 1,
  slug: 1,
  seoTitle: 1,
  metaDescription: 1,
  headerImage: 1,
  createdAt: 1,
  tags: 1,
  NewsType: 1
};

const fullNewsProjection = {
  _id: 1,
  title: 1,
  slug: 1,
  seoTitle: 1,
  metaDescription: 1,
  headerImage: 1,
  content: 1,
  createdAt: 1,
  updatedAt: 1,
  tags: 1,
  NewsType: 1
};

// Helper to generate slug from name
const generateSlug = (str) => str?.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-') || '';

// Fetch news list with pagination and category filter
async function fetchNewsList(page = 1, limit = 12, search = '', category = '') {
  try {
    const db = await connectDB();
    const skip = (page - 1) * limit;

    // Fetch categories first (needed for both filtering and display)
    const categories = await db.collection('newscategories')
      .find({ isActive: true }, { projection: { _id: 1, name: 1, slug: 1 } })
      .sort({ name: 1 })
      .toArray();

    // Add slug to categories if not present
    const categoriesWithSlug = categories.map(cat => ({
      ...cat,
      slug: cat.slug || generateSlug(cat.name)
    }));

    const query = { isActive: true };

    // Search filter
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { seoTitle: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } }
      ];
    }

    // Category filter - support both ID and slug
    let matchedCategory = null;
    if (category) {
      matchedCategory = categoriesWithSlug.find(c =>
        c._id.toString() === category ||
        c.slug === category ||
        generateSlug(c.name) === category.toLowerCase()
      );
      if (matchedCategory) {
        // Handle both ObjectId and string stored in NewsType field
        const catId = matchedCategory._id;
        const catIdStr = catId.toString();
        // Try to create ObjectId from string if category param is an ID
        let catIdVariants = [catId, catIdStr];
        try {
          if (ObjectId.isValid(catIdStr)) {
            catIdVariants.push(new ObjectId(catIdStr));
          }
        } catch { /* ignore */ }
        query.NewsType = { $in: catIdVariants };
      }
    }

    const [news, total] = await Promise.all([
      db.collection('news')
        .find(query, { projection: newsProjection })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),

      db.collection('news').countDocuments(query)
    ]);

    // Create category map for lookup
    const categoryMap = new Map();
    categoriesWithSlug.forEach(cat => {
      categoryMap.set(cat._id.toString(), cat.name);
    });

    // Add category name to each news item
    const newsWithCategory = news.map(item => ({
      ...item,
      headerImage:
        typeof item.headerImage === 'string' && item.headerImage.startsWith('data:image/')
          ? `/api/news-image/${encodeURIComponent(item.slug)}`
          : item.headerImage,
      categoryName: item.NewsType ? categoryMap.get(item.NewsType.toString()) || 'Uncategorized' : 'Uncategorized'
    }));

    return {
      news: newsWithCategory,
      total,
      totalPages: Math.ceil(total / limit),
      page,
      categories: categoriesWithSlug,
      selectedCategory: matchedCategory
    };
  } catch (error) {
    console.error('Failed to fetch news list:', error);
    throw error;
  }
}

// Fetch single news by slug
async function fetchNewsBySlug(slug) {
  try {
    const db = await connectDB();

    const news = await db.collection('news').findOne(
      { slug, isActive: true },
      { projection: fullNewsProjection }
    );

    if (!news) return null;

    // Get category name
    if (news.NewsType) {
      const category = await db.collection('newscategories').findOne(
        { _id: news.NewsType },
        { projection: { name: 1 } }
      );
      news.categoryName = category?.name || 'Tech News';
    }

    // Get related news
    const relatedNews = await db.collection('news')
      .find(
        { isActive: true, slug: { $ne: slug } },
        { projection: newsProjection }
      )
      .sort({ createdAt: -1 })
      .limit(4)
      .toArray();

    return { news, relatedNews };
  } catch (error) {
    console.error('Failed to fetch news:', error);
    return null;
  }
}

// Increment view count
export async function incrementNewsView(slug) {
  try {
    const db = await connectDB();
    await db.collection('news').updateOne(
      { slug },
      { $inc: { views: 1 } }
    );
  } catch (error) {
    console.error('Failed to increment view:', error);
  }
}

// Cached exports
const getNewsListCached = unstable_cache(
  fetchNewsList,
  ['news-list-v2'],
  { revalidate: 1800, tags: ['news'] }
);

export async function getNewsList(page = 1, limit = 12, search = '', category = '') {
  try {
    return await getNewsListCached(page, limit, search, category);
  } catch (error) {
    console.error('News list is temporarily unavailable:', error);
    return { news: [], total: 0, totalPages: 0, page, categories: [], selectedCategory: null };
  }
}

export const getNewsBySlug = unstable_cache(
  fetchNewsBySlug,
  ['news-detail'],
  { revalidate: 3600, tags: ['news'] }
);
