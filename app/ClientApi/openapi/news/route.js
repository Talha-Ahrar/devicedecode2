import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

// GET all News (open API without authentication)
export async function GET(request) {
  try {
    const db = await connectDB();
    
    // Get query parameters
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = Math.min(parseInt(searchParams.get('limit')) || 9, 20); // Limit max to 20
    const search = searchParams.get('search') || '';
    const category = searchParams.get('category') || '';
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') === 'asc' ? 1 : -1;
    
    // Build query
    const query = { isActive: true };
    
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { content: { $regex: search, $options: 'i' } },
        { seoTitle: { $regex: search, $options: 'i' } },
        { metaDescription: { $regex: search, $options: 'i' } },
        { tags: { $regex: search, $options: 'i' } }
      ];
    }
    
    // Handle Category Logic
    if (category) {
      // Check if the category is a valid ObjectId
      if (/^[0-9a-fA-F]{24}$/.test(category)) {
        query.NewsType = category;
      } else {
        try {
          // If it's not a valid ObjectId, try to find the category by name
          // Optimization: specific projection to save bandwidth
          const categoryDoc = await db.collection('newscategories').findOne(
            { 
              name: { $regex: new RegExp(`^${category.replace(/-/g, ' ')}$`, 'i') },
              isActive: true 
            },
            { projection: { _id: 1 } }
          );
          
          if (categoryDoc) {
            query.NewsType = categoryDoc._id.toString();
          } else {
            // Early return if category not found - Saves processing
            return NextResponse.json({
              news: [], categories: [], total: 0, page, limit,
              totalPages: 0, hasNextPage: false, hasPrevPage: false
            }, { status: 200 });
          }
        } catch (err) {
          console.error('Error finding category:', err);
        }
      }
    }
    
    // Calculate skip value for pagination
    const skip = (page - 1) * limit;

    // Optimized projection
    const projection = {
      _id: 1, title: 1, slug: 1, seoTitle: 1, metaDescription: 1,
      NewsType: 1, tags: 1, createdAt: 1, updatedAt: 1,
      favorites: 1, headerImage: 1,
      // Only get first 200 chars of content for preview to reduce payload drastically
      content: { $substr: ["$content", 0, 200] },
    };

    // --- OPTIMIZATION START: PARALLEL EXECUTION ---
    // Run the count, news fetch, and categories fetch at the same time
    // This reduces the API wait time significantly.
    const [total, news, categories] = await Promise.all([
      db.collection('news').countDocuments(query),
      
      db.collection('news')
        .find(query, { projection })
        .skip(skip)
        .limit(limit)
        .sort({ [sortBy]: sortOrder })
        .toArray(),

      db.collection('newscategories')
        .find({ isActive: true }, { projection: { _id: 1, name: 1, slug: 1 } })
        .sort({ name: 1 })
        .toArray()
    ]);
    // --- OPTIMIZATION END ---

    const totalPages = Math.ceil(total / limit);
    
    // Create category map for efficient lookup
    const categoryMap = new Map();
    categories.forEach(cat => {
      categoryMap.set(cat._id.toString(), cat.name);
    });
    
    // Format the news data to include category names
    const formattedNews = news.map(item => {
      return {
        ...item,
        categoryName: item.NewsType ? categoryMap.get(item.NewsType) || 'Uncategorized' : 'Uncategorized'
      };
    });
    
    // Format categories
    const formattedCategories = categories.map(cat => ({
      id: cat._id.toString(),
      name: cat.name,
      slug: cat.slug // ensure slug is passed if available
    }));
    
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;
    
    const response = NextResponse.json({
      news: formattedNews,
      categories: formattedCategories,
      total,
      page,
      limit,
      totalPages,
      hasNextPage,
      hasPrevPage
    }, { status: 200 });
    
    // --- COST OPTIMIZATION CACHE ---
    // s-maxage=3600: Cache on Vercel Edge for 1 Hour (Reduces bill)
    // stale-while-revalidate=86400: Serve old content while updating in background
    response.headers.set('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    response.headers.set('X-Total-Count', total.toString());
    
    return response;
    
  } catch (error) {
    console.error('Error in GET /ClientApi/openapi/news:', error);
    return NextResponse.json({ 
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    }, { status: 500 });
  }
}