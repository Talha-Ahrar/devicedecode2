// lib/getArticleData.js - Server-side data fetching for Article pages
import { connectDB } from '@/lib/mongodb';
import { unstable_cache } from 'next/cache';
import { ObjectId } from 'mongodb';

const articleProjection = {
  _id: 1,
  title: 1,
  slug: 1,
  seoTitle: 1,
  metaDescription: 1,
  headerImage: 1,
  createdAt: 1,
  tags: 1,
  contentType: 1,
  articleType: 1
};

const fullArticleProjection = {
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
  contentType: 1,
  articleType: 1
};

// Helper to generate slug from name
const generateSlug = (str) => str?.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-') || '';

// Fetch article list with pagination, search and category filter
async function fetchArticleList(page = 1, limit = 12, search = '', category = '') {
  try {
    const db = await connectDB();
    const skip = (page - 1) * limit;

    // Fetch categories first (needed for both filtering and display)
    const categories = await db.collection('articlecategories')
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
        { metaDescription: { $regex: search, $options: 'i' } },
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
        // Handle both ObjectId and string stored in category fields
        const catId = matchedCategory._id;
        const catIdStr = catId.toString();
        let catIdVariants = [catId, catIdStr];
        try {
          if (ObjectId.isValid(catIdStr)) {
            catIdVariants.push(new ObjectId(catIdStr));
          }
        } catch { /* ignore */ }

        const categoryFilter = {
          $or: [
            { contentType: { $in: catIdVariants } },
            { articleType: { $in: catIdVariants } }
          ]
        };

        if (query.$or) {
          const searchFilter = { $or: query.$or };
          delete query.$or;
          query.$and = [searchFilter, categoryFilter];
        } else {
          query.$or = categoryFilter.$or;
        }
      }
    }

    const [articles, total] = await Promise.all([
      db.collection('articles')
        .find(query, { projection: articleProjection })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),

      db.collection('articles').countDocuments(query)
    ]);

    // Create category map for lookup
    const categoryMap = new Map();
    categoriesWithSlug.forEach(cat => {
      categoryMap.set(cat._id.toString(), cat.name);
    });

    // Add category name to each article
    const articlesWithCategory = articles.map(item => ({
      ...item,
      headerImage:
        typeof item.headerImage === 'string' && item.headerImage.startsWith('data:image/')
          ? `/api/article-image/${encodeURIComponent(item.slug)}`
          : item.headerImage,
      categoryName: categoryMap.get(item.contentType?.toString()) ||
                    categoryMap.get(item.articleType?.toString()) ||
                    'Tech'
    }));

    return {
      articles: articlesWithCategory,
      total,
      totalPages: Math.ceil(total / limit),
      page,
      categories: categoriesWithSlug,
      selectedCategory: matchedCategory
    };
  } catch (error) {
    console.error('Failed to fetch article list:', error);
    // Let unstable_cache see a rejected request. Returning an empty result here
    // would cache a blank /articles page for the full revalidation window.
    throw error;
  }
}

// Fetch single article by slug
async function fetchArticleBySlug(slug) {
  try {
    const db = await connectDB();

    const article = await db.collection('articles').findOne(
      { slug, isActive: true },
      { projection: fullArticleProjection }
    );

    if (!article) return null;

    // Get category name
    const catId = article.contentType || article.articleType;
    if (catId) {
      const category = await db.collection('articlecategories').findOne(
        { _id: catId },
        { projection: { name: 1 } }
      );
      article.categoryName = category?.name || 'Tech';
    }

    // Get related articles
    const relatedArticles = await db.collection('articles')
      .find(
        { isActive: true, slug: { $ne: slug } },
        { projection: articleProjection }
      )
      .sort({ createdAt: -1 })
      .limit(4)
      .toArray();

    return { article, relatedArticles };
  } catch (error) {
    console.error('Failed to fetch article:', error);
    return null;
  }
}

// Increment view count
export async function incrementArticleView(slug) {
  try {
    const db = await connectDB();
    await db.collection('articles').updateOne(
      { slug },
      { $inc: { views: 1 } }
    );
  } catch (error) {
    console.error('Failed to increment view:', error);
  }
}

// Cached exports
const getArticleListCached = unstable_cache(
  fetchArticleList,
  ['article-list-v3'],
  { revalidate: 1800, tags: ['articles'] }
);

export async function getArticleList(page = 1, limit = 12, search = '', category = '') {
  try {
    return await getArticleListCached(page, limit, search, category);
  } catch (error) {
    console.error('Article list is temporarily unavailable:', error);
    return {
      articles: [],
      total: 0,
      totalPages: 0,
      page,
      categories: [],
      selectedCategory: null,
    };
  }
}

export const getArticleBySlug = unstable_cache(
  fetchArticleBySlug,
  ['article-detail'],
  { revalidate: 3600, tags: ['articles'] }
);
