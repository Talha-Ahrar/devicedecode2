import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';

// In-memory cache with TTL (Time To Live)
let memoryCache = null;
let cacheTimestamp = 0;
const CACHE_TTL = 3600000; // 1 hour in milliseconds

export async function GET(request) {
  try {
    // Return cached data if still valid
    const now = Date.now();
    if (memoryCache && (now - cacheTimestamp) < CACHE_TTL) {
      return NextResponse.json({ 
        success: true, 
        data: memoryCache,
        cached: true 
      }, {
        headers: { 
          'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200',
          'CDN-Cache-Control': 'public, s-maxage=3600',
          'Vercel-CDN-Cache-Control': 'public, s-maxage=3600'
        }
      });
    }

    const dbConnection = await connectDB();
    const todayString = new Date().toISOString().split('T')[0];

    // Optimized projections - EXCLUDE headerImage to reduce payload from 822KB to ~15KB
    // Images will be loaded lazily on the client via Next/Image with URLs
    const mobileProject = {
      _id: 0,
      brand: 1,
      model: 1,
      slug: 1,
      releaseDate: 1
    };

    const contentProject = {
      _id: 0,
      title: 1,
      slug: 1,
      metaDescription: 1,
      createdAt: 1
    };

    const comparisonProject = {
      _id: 0,
      comparisonKey: 1,
      seoTitle: 1,
      slugs: 1,
      count: 1
    };

    // CRITICAL Performance Optimization: Use Promise.all for parallel fetching
    const [
      recentlyReleased, 
      upcomingPhones, 
      trendingPhones, 
      topComparisons, 
      articles, 
      news, 
      gadgets
    ] = await Promise.all([
      // 1. Recently Released - Reduced limit from 8 to 4 for faster response
      dbConnection.collection('mobiles')
        .find(
          { isActive: true, releaseDate: { $ne: 'Coming Soon', $exists: true } },
          { projection: mobileProject }
        )
        .sort({ releaseDate: -1 })
        .limit(4)
        .toArray(),

      // 2. Upcoming Phones - Reduced limit from 8 to 4
      dbConnection.collection('mobiles')
        .find(
          {
            isActive: true,
            $or: [
              { releaseDate: 'Coming Soon' },
              { expectedReleaseDate: { $gt: todayString } }
            ]
          },
          { projection: mobileProject }
        )
        .sort({ expectedReleaseDate: 1 })
        .limit(4)
        .toArray(),

      // 3. Trending Phones - Reduced limit from 8 to 4
      dbConnection.collection('mobiles')
        .find(
          { isActive: true, 'views.default': { $exists: true } },
          { projection: mobileProject }
        )
        .sort({ 'views.default': -1 })
        .limit(4)
        .toArray(),

      // 4. Top Comparisons - Based on comparison count/popularity
      dbConnection.collection('comparisons')
        .find(
          { count: { $gt: 0 } },
          { projection: comparisonProject }
        )
        .sort({ count: -1 })
        .limit(6)
        .toArray(),

      // 5. Articles - Latest blog posts/articles
      dbConnection.collection('articles')
        .find(
          { isActive: true },
          { projection: contentProject }
        )
        .sort({ createdAt: -1 })
        .limit(4)
        .toArray(),

      // 6. News - Latest tech news
      dbConnection.collection('news')
        .find(
          { isActive: true },
          { projection: contentProject }
        )
        .sort({ createdAt: -1 })
        .limit(4)
        .toArray(),

      // 7. Gadgets - Latest gadget listings
      dbConnection.collection('gadgets')
        .find(
          { isActive: true },
          { projection: contentProject }
        )
        .sort({ createdAt: -1 })
        .limit(4)
        .toArray()
    ]);

    const responseData = { 
      recentlyReleased, 
      upcomingPhones, 
      trendingPhones, 
      topComparisons, 
      articles, 
      news, 
      gadgets 
    };

    // Update memory cache and timestamp
    memoryCache = responseData;
    cacheTimestamp = Date.now();

    return NextResponse.json({ 
      success: true, 
      data: responseData,
      cached: false 
    }, {
      headers: { 
        'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200',
        'CDN-Cache-Control': 'public, s-maxage=3600',
        'Vercel-CDN-Cache-Control': 'public, s-maxage=3600'
      }
    });

  } catch (error) {
    console.error('API Error:', error);
    
    // Fallback: Return cached data on error if it exists, even if expired
    if (memoryCache) {
      return NextResponse.json({ 
        success: true, 
        data: memoryCache,
        cached: true,
        fallback: true 
      }, {
        headers: { 'Cache-Control': 'public, s-maxage=300' }
      });
    }

    return NextResponse.json(
      { success: false, error: 'Failed to fetch data' }, 
      { 
        status: 500,
        headers: { 'Cache-Control': 'no-cache' }
      }
    );
  }
}