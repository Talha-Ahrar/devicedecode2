import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';

// --- Simple in-memory cache with TTL ---
class ArticleCache {
  constructor(maxSize = 500, ttl = 30 * 60 * 1000) {
    this.cache = new Map();
    this.maxSize = maxSize;
    this.ttl = ttl;
  }

  get(key) {
    const item = this.cache.get(key);
    if (!item) return null;
    if (Date.now() - item.timestamp > this.ttl) {
      this.cache.delete(key);
      return null;
    }
    return item.data;
  }

  set(key, data) {
    try {
      if (this.cache.size >= this.maxSize) {
        const oldestKey = this.cache.keys().next().value;
        this.cache.delete(oldestKey);
      }
      this.cache.set(key, { data, timestamp: Date.now() });
    } catch (e) {
      console.warn('Cache set failed:', e);
    }
  }

  delete(key) {
    this.cache.delete(key);
  }

  cleanup() {
    const now = Date.now();
    for (const [key, item] of this.cache.entries()) {
      if (now - item.timestamp > this.ttl) this.cache.delete(key);
    }
  }
}

const articleCache = new ArticleCache();

// --- Async view counting ---
async function updateViewCountAsync(slug) {
  try {
    const db = await connectDB();
    if (!db) return;

    const result = await db.collection('articles').updateOne(
      { slug, isActive: true },
      { $inc: { views: 1 }, $setOnInsert: { lastViewUpdate: new Date(), slug } },
      { upsert: false }
    );

    if (result.matchedCount > 0) {
      articleCache.delete(`article:${slug}`);
    }
  } catch (err) {
    console.error('Error updating view count:', { slug, error: err.message });
  }
}

// --- GET handler ---
export async function GET(request, { params }) {
  try {
    const { slug } = await params; // Next.js 15 await params

    if (!slug || typeof slug !== 'string' || slug.trim().length === 0) {
      return NextResponse.json({ message: 'Invalid article slug', error: 'INVALID_SLUG' }, { status: 400 });
    }

    const cleanSlug = slug.trim().toLowerCase();
    const cacheKey = `article:${cleanSlug}`;
    const cachedData = articleCache.get(cacheKey);

    const { searchParams } = new URL(request.url);
    const skipViewCount = searchParams.get('skipViewCount') === 'true';
    const incrementView = searchParams.get('incrementView') === 'true';
    const userAgent = request.headers.get('user-agent') || '';
    const isCrawler = /googlebot|bingbot|slurp|duckduckbot|baiduspider|yandexbot|facebookexternalhit|twitterbot|rogerbot|linkedinbot/i.test(userAgent.toLowerCase());

    if (cachedData) {
      if (incrementView && !isCrawler && !skipViewCount) {
        setImmediate(() => updateViewCountAsync(cleanSlug));
      }
      return NextResponse.json(cachedData, {
        status: 200,
        headers: {
          'Cache-Control': 'public, max-age=1800, s-maxage=3600, stale-while-revalidate=86400',
          'X-Cache': 'HIT',
          'X-Cache-Key': cacheKey
        }
      });
    }

    const db = await connectDB();
    if (!db) throw new Error('Database connection failed');

    // --- MongoDB aggregation ---
    const articlePipeline = [
      { $match: { slug: cleanSlug, isActive: true } },
      { 
        $lookup: {
          from: 'articlecategories',
          let: { contentTypeId: { $toObjectId: '$contentType' } },
          pipeline: [
            { 
              $match: { 
                $expr: { 
                  $and: [
                    { $eq: ['$_id', '$$contentTypeId'] },
                    { $eq: ['$isActive', true] }
                  ]
                }
              }
            }
          ],
          as: 'categoryData'
        }
      },
      { 
        $lookup: {
          from: 'articles',
          let: { currentId: '$_id', contentType: '$contentType' },
          pipeline: [
            { 
              $match: { 
                $expr: { 
                  $and: [
                    { $eq: ['$isActive', true] },
                    { $ne: ['$_id', '$$currentId'] },
                    { $eq: ['$contentType', '$$contentType'] }
                  ]
                }
              }
            },
            { $sort: { views: -1, createdAt: -1 } },
            { $limit: 3 },
            { $project: { _id: 1, title: 1, slug: 1, seoTitle: 1, metaDescription: 1, headerImage: 1, createdAt: 1, tags: 1 } }
          ],
          as: 'relatedArticles'
        }
      },
      { 
        $project: {
          _id: 1,
          title: 1,
          slug: 1,
          content: { $substrBytes: ['$content', 0, 2000000] }, // Safety limit
          headerImage: 1,
          image: 1,
          seoTitle: 1,
          metaDescription: 1,
          isActive: 1,
          tags: 1,
          createdBy: 1,
          createdAt: 1,
          updatedAt: 1,
          favorites: 1,
          categoryData: 1,
          relatedArticles: 1,
          contentType: 1
        }
      }
    ];

    const results = await db.collection('articles').aggregate(articlePipeline).toArray();
    
    if (!results.length) {
      return NextResponse.json({ 
        message: 'Article not found', 
        error: 'ARTICLE_NOT_FOUND' 
      }, { status: 404 });
    }

    const article = results[0];

    // 🚀 PERFORMANCE FIX: STRIP BASE64 IMAGES
    // If headerImage is Base64, replace it with the lightweight API URL
    if (article.headerImage && article.headerImage.startsWith('data:image/')) {
        article.headerImage = `/api/article-image/${cleanSlug}`;
    }
    // Also check legacy 'image' field
    if (article.image && article.image.startsWith('data:image/')) {
        article.image = `/api/article-image/${cleanSlug}`;
    }

    const categoryInfo = article.categoryData?.[0] || null;
    const categoryName = categoryInfo?.name || 'Uncategorized';
    const categorySlug = categoryInfo?.slug || 'uncategorized';

    // Defensive word count
    const contentStr = typeof article.content === 'string' ? article.content : '';
    const wordCount = contentStr.replace(/<[^>]*>/g, '').split(/\s+/).filter(Boolean).length;

    const articleWithSEO = {
      ...article,
      headerImage: article.headerImage || article.image,
      categoryName,
      categorySlug,
      canonicalUrl: `${process.env.NEXT_PUBLIC_BASE_URL || 'https://www.devicedecode.com'}/articles/${cleanSlug}`,
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'Article',
        headline: article.seoTitle || article.title,
        description: article.metaDescription || '',
        datePublished: article.createdAt,
        dateModified: article.updatedAt || article.createdAt,
        keywords: Array.isArray(article.tags) ? article.tags.join(', ') : '',
        articleSection: categoryName,
        wordCount: wordCount
      }
    };

    // 🚀 PERFORMANCE FIX: Process Related Articles too
    const relatedArticles = (article.relatedArticles || []).map(item => {
      // If related article has Base64 image, convert it to URL
      if (item.headerImage && item.headerImage.startsWith('data:image/')) {
         item.headerImage = `/api/article-image/${item.slug}`;
      }
      
      return {
        ...item,
        categoryName,
        categorySlug,
        url: `/articles/${item.slug}`
      };
    });

    const responseData = {
      success: true,
      article: articleWithSEO,
      relatedArticles,
      meta: {
        category: categoryName,
        lastModified: article.updatedAt || article.createdAt,
        isCrawlerRequest: isCrawler,
        cacheKey,
        timestamp: new Date().toISOString()
      }
    };

    // Cache safely
    try { 
      articleCache.set(cacheKey, responseData); 
    } catch (e) { 
      console.warn('Cache error:', e); 
    }

    if (incrementView && !skipViewCount && !isCrawler) {
      setImmediate(() => updateViewCountAsync(cleanSlug));
    }

    const response = NextResponse.json(responseData, { status: 200 });
    response.headers.set('Cache-Control', 'public, max-age=1800, s-maxage=3600, stale-while-revalidate=86400');
    response.headers.set('Last-Modified', new Date(article.updatedAt || article.createdAt).toUTCString());
    response.headers.set('X-Robots-Tag', 'index, follow, max-image-preview:large, max-snippet:-1');
    response.headers.set('X-Cache', 'MISS');
    response.headers.set('X-Cache-Key', cacheKey);
    response.headers.set('Vary', 'Accept-Encoding, User-Agent');

    return response;

  } catch (error) {
    console.error('Error in GET /ClientApi/openapi/articles/[slug]:', { 
      error: error.message, 
      stack: error.stack, 
      slug: params?.slug || null 
    });
    
    return NextResponse.json({
      success: false,
      message: 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.message : 'SERVER_ERROR',
      timestamp: new Date().toISOString()
    }, { status: 500 });
  }
}

// --- OPTIONS handler for CORS ---
export async function OPTIONS(request) {
  const origin = request.headers.get('origin');
  const allowedOrigins = [
    'https://www.devicedecode.com',
    'https://devicedecode.com', 
    ...(process.env.NODE_ENV === 'development' ? ['http://localhost:3000'] : [])
  ];
  
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': allowedOrigins.includes(origin) ? origin : 'https://www.devicedecode.com',
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, Cache-Control',
      'Access-Control-Max-Age': '86400',
      'Cache-Control': 'public, max-age=86400'
    }
  });
}