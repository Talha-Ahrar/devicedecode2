import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';

// --- COST OPTIMIZATION CACHE ---
// s-maxage=3600: Cache on Vercel Edge for 1 Hour (Reduces bill significantly)
// stale-while-revalidate=86400: Serve old content for 1 day while updating in background
const CACHE_CONTROL = 'public, s-maxage=3600, stale-while-revalidate=86400';
const MAX_LIMIT = 24;
const DEFAULT_LIMIT = 12;

export async function GET(request) {
  try {
    const db = await connectDB();

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page')) || 1);
    const limit = Math.min(MAX_LIMIT, Math.max(1, parseInt(searchParams.get('limit')) || DEFAULT_LIMIT));
    const search = searchParams.get('search')?.trim() || '';
    const categorySlug = searchParams.get('category')?.trim() || '';
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') === 'asc' ? 1 : -1;

    const allowedSortFields = ['createdAt', 'updatedAt', 'title', 'views', 'favorites'];
    const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';

    // Build Query
    const query = { isActive: true };

    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { metaDescription: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } }
      ];
    }

    // --- OPTIMIZATION START: PARALLEL EXECUTION ---
    // 1. Fetch Categories first (needed for slug lookup) AND
    // 2. Prepare the Aggregation logic
    const categoriesPromise = db.collection('gadgetcategories')
      .find({ isActive: true }, { projection: { _id: 1, name: 1, slug: 1, gadgetCount: 1 } })
      .sort({ name: 1 })
      .toArray();

    // We await categories first because we might need to filter the main query by category ID
    const categories = await categoriesPromise;

    // Handle Category Filter
    if (categorySlug && categorySlug !== 'all') {
      const matchingCategory = categories.find(
        cat => (cat.slug === categorySlug) || (cat.name.toLowerCase().replace(/\s+/g, '-') === categorySlug)
      );
      
      if (matchingCategory) {
        query.gadgetType = matchingCategory._id.toString(); 
      } else {
        // If category not found, return empty immediately
        return NextResponse.json({ gadgets: [], categories: [], total: 0, totalPages: 0 }, { status: 200 });
      }
    }

    // Aggregation Pipeline
    const aggregationPipeline = [
      { $match: query },
      {
        $facet: {
          data: [
            { $sort: { [safeSortBy]: sortOrder } },
            { $skip: (page - 1) * limit },
            { $limit: limit },
            {
              // PROJECT ONLY WHAT IS NEEDED to save bandwidth
              $project: {
                title: 1,
                slug: 1,
                headerImage: 1,
                metaDescription: 1,
                createdAt: 1,
                gadgetType: 1,
                // Use MongoDB substring to limit content size server-side
                contentPreview: { $substrCP: [{ $ifNull: ["$content", ""] }, 0, 160] } 
              }
            }
          ],
          totalCount: [{ $count: 'count' }]
        }
      }
    ];

    // Run Aggregation
    const [result] = await db.collection('gadgets').aggregate(aggregationPipeline).toArray();

    const rawGadgets = result.data || [];
    const total = result.totalCount[0]?.count || 0;
    const totalPages = Math.ceil(total / limit);

    // Map categories for O(1) lookup
    const categoryMap = new Map();
    categories.forEach(cat => categoryMap.set(cat._id.toString(), cat));

    // Format Response
    const formattedGadgets = rawGadgets.map(item => {
      const categoryId = item.gadgetType?.toString();
      const categoryInfo = categoryId ? categoryMap.get(categoryId) : null;

      // Clean snippet from HTML tags
      const cleanSnippet = (item.metaDescription || item.contentPreview || '')
        .replace(/<[^>]*>?/gm, '')
        .substring(0, 150) + '...';

      return {
        _id: item._id.toString(),
        title: item.title,
        slug: item.slug,
        headerImage: item.headerImage,
        description: cleanSnippet,
        createdAt: item.createdAt,
        categoryName: categoryInfo?.name || 'Tech',
        categorySlug: categoryInfo?.slug || 'tech',
      };
    });

    const formattedCategories = categories.map(cat => ({
      id: cat._id.toString(),
      name: cat.name,
      slug: cat.slug || cat.name.toLowerCase().replace(/\s+/g, '-'),
      gadgetCount: cat.gadgetCount || 0
    }));

    return NextResponse.json({
      gadgets: formattedGadgets,
      categories: formattedCategories,
      total,
      page,
      limit,
      totalPages
    }, {
      status: 200,
      headers: {
        'Cache-Control': CACHE_CONTROL,
        'Content-Type': 'application/json'
      }
    });

  } catch (error) {
    console.error('Error in GET /ClientApi/openapi/gadgets:', error);
    return NextResponse.json({
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    }, { status: 500 });
  }
}