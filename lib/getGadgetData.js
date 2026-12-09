// lib/getGadgetData.js - Server-side data fetching for Gadget pages
import { connectDB } from '@/lib/mongodb';
import { unstable_cache } from 'next/cache';
import { ObjectId } from 'mongodb';

const gadgetProjection = {
  _id: 1,
  title: 1,
  slug: 1,
  seoTitle: 1,
  metaDescription: 1,
  description: 1,
  headerImage: 1,
  createdAt: 1,
  tags: 1,
  gadgetType: 1,
  categoryId: 1
};

const fullGadgetProjection = {
  _id: 1,
  title: 1,
  slug: 1,
  seoTitle: 1,
  metaDescription: 1,
  description: 1,
  headerImage: 1,
  content: 1,
  createdAt: 1,
  updatedAt: 1,
  tags: 1,
  gadgetType: 1,
  categoryId: 1
};

// Helper to generate slug from name
const generateSlug = (str) => str?.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-') || '';

// Fetch gadget list with pagination, search and category filter
async function fetchGadgetList(page = 1, limit = 12, search = '', category = '') {
  try {
    const db = await connectDB();
    const skip = (page - 1) * limit;

    // Fetch categories first (needed for both filtering and display)
    const categories = await db.collection('gadgetcategories')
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
        { description: { $regex: search, $options: 'i' } },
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
            { gadgetType: { $in: catIdVariants } },
            { categoryId: { $in: catIdVariants } }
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

    const [gadgets, total] = await Promise.all([
      db.collection('gadgets')
        .find(query, { projection: gadgetProjection })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),

      db.collection('gadgets').countDocuments(query)
    ]);

    // Create category map for lookup
    const categoryMap = new Map();
    categoriesWithSlug.forEach(cat => {
      categoryMap.set(cat._id.toString(), cat.name);
    });

    // Add category name to each gadget
    const gadgetsWithCategory = gadgets.map(item => ({
      ...item,
      headerImage:
        typeof item.headerImage === 'string' && item.headerImage.startsWith('data:image/')
          ? `/api/gadget-image/${encodeURIComponent(item.slug)}`
          : item.headerImage,
      categoryName: categoryMap.get(item.gadgetType?.toString()) ||
                    categoryMap.get(item.categoryId?.toString()) ||
                    'Tech'
    }));

    return {
      gadgets: gadgetsWithCategory,
      total,
      totalPages: Math.ceil(total / limit),
      page,
      categories: categoriesWithSlug,
      selectedCategory: matchedCategory
    };
  } catch (error) {
    console.error('Failed to fetch gadget list:', error);
    throw error;
  }
}

// Fetch single gadget by slug
async function fetchGadgetBySlug(slug) {
  try {
    const db = await connectDB();

    const gadget = await db.collection('gadgets').findOne(
      { slug, isActive: true },
      { projection: fullGadgetProjection }
    );

    if (!gadget) return null;

    // Get category name
    const catId = gadget.gadgetType || gadget.categoryId;
    if (catId) {
      const category = await db.collection('gadgetcategories').findOne(
        { _id: catId },
        { projection: { name: 1 } }
      );
      gadget.categoryName = category?.name || 'Tech';
    }

    // Get related gadgets
    const relatedGadgets = await db.collection('gadgets')
      .find(
        { isActive: true, slug: { $ne: slug } },
        { projection: gadgetProjection }
      )
      .sort({ createdAt: -1 })
      .limit(4)
      .toArray();

    return { gadget, relatedGadgets };
  } catch (error) {
    console.error('Failed to fetch gadget:', error);
    return null;
  }
}

// Increment view count
export async function incrementGadgetView(slug) {
  try {
    const db = await connectDB();
    await db.collection('gadgets').updateOne(
      { slug },
      { $inc: { views: 1 } }
    );
  } catch (error) {
    console.error('Failed to increment view:', error);
  }
}

// Cached exports
const getGadgetListCached = unstable_cache(
  fetchGadgetList,
  ['gadget-list-v2'],
  { revalidate: 1800, tags: ['gadgets'] }
);

export async function getGadgetList(page = 1, limit = 12, search = '', category = '') {
  try {
    return await getGadgetListCached(page, limit, search, category);
  } catch (error) {
    console.error('Gadget list is temporarily unavailable:', error);
    return { gadgets: [], total: 0, totalPages: 0, page, categories: [], selectedCategory: null };
  }
}

export const getGadgetBySlug = unstable_cache(
  fetchGadgetBySlug,
  ['gadget-detail'],
  { revalidate: 3600, tags: ['gadgets'] }
);
