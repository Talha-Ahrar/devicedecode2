import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

const CACHE_CONTROL = 'public, s-maxage=3600, stale-while-revalidate=86400';

function generateSlug(str) {
  return str.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-');
}

// Function to escape regex characters
function escapeRegExp(string) {
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export async function GET(request) {
  try {
    const db = await connectDB();
    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get('page')) || 1);
    const limit = Math.min(parseInt(searchParams.get('limit')) || 12, 24);
    const search = searchParams.get('search') || '';
    const category = searchParams.get('category') || '';
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') === 'asc' ? 1 : -1;

    const query = { isActive: true };

    // Search Logic
    if (search) {
      const safeSearch = escapeRegExp(search);
      query.$or = [
        { title: { $regex: safeSearch, $options: 'i' } },
        { slug: { $regex: safeSearch, $options: 'i' } },
        { metaDescription: { $regex: safeSearch, $options: 'i' } }
      ];
    }

    // Category Logic
    const categories = await db.collection('articlecategories').find({ isActive: true }).toArray();
    
    if (category) {
      let targetCatId = null;
      if (ObjectId.isValid(category)) {
        targetCatId = category;
      } else {
        const found = categories.find(c => generateSlug(c.name) === category.toLowerCase());
        if (found) targetCatId = found._id.toString();
      }

      if (targetCatId) {
        // Wrap existing $or search logic into $and if search exists
        const catFilter = { $or: [{ contentType: targetCatId }, { articleType: targetCatId }] };
        if (query.$or) {
          const searchFilter = { $or: query.$or };
          delete query.$or;
          query.$and = [searchFilter, catFilter];
        } else {
          query.$or = catFilter.$or;
        }
      }
    }

    const pipeline = [
      { $match: query },
      { $sort: { [sortBy]: sortOrder } },
      {
        $facet: {
          metadata: [{ $count: 'total' }],
          articles: [
            { $skip: (page - 1) * limit },
            { $limit: limit },
            { $project: { title: 1, slug: 1, metaDescription: 1, headerImage: 1, createdAt: 1, contentType: 1, articleType: 1 } }
          ]
        }
      }
    ];

    const result = await db.collection('articles').aggregate(pipeline).toArray();
    const total = result[0]?.metadata[0]?.total || 0;
    const articles = result[0]?.articles || [];

    const categoryMap = new Map(categories.map(c => [c._id.toString(), c.name]));

    const formattedArticles = articles.map(item => ({
      _id: item._id.toString(),
      title: item.title,
      slug: item.slug,
      metaDescription: item.metaDescription,
      headerImage: item.headerImage,
      createdAt: item.createdAt,
      categoryName: categoryMap.get(item.contentType?.toString() || item.articleType?.toString()) || 'Tech',
    }));

    const response = NextResponse.json({
      articles: formattedArticles,
      categories: categories.map(c => ({ id: c._id.toString(), name: c.name, slug: generateSlug(c.name) })),
      total,
      page,
      totalPages: Math.ceil(total / limit)
    });

    response.headers.set('Cache-Control', CACHE_CONTROL);
    return response;

  } catch (error) {
    return NextResponse.json({ message: 'Error', error: error.message }, { status: 500 });
  }
}