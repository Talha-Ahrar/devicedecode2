import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';

// IndexNow API Key - also saved as public/[key].txt
const INDEXNOW_KEY = '4f7b8c9d2e1a3f5b6c8d9e0a1b2c3d4e';
const SITE_URL = 'https://www.devicedecode.com';

// POST /api/indexnow - Submit URLs to IndexNow (Bing, Yandex)
export async function POST(request) {
  try {
    const { urls, type = 'all', limit = 100 } = await request.json();

    let urlList = urls || [];

    // If no URLs provided, fetch from database
    if (!urlList.length && type) {
      const db = await connectDB();

      if (type === 'mobiles' || type === 'all') {
        const mobiles = await db.collection('mobiles')
          .find({ isActive: true, slug: { $exists: true } })
          .project({ slug: 1 })
          .limit(type === 'all' ? 500 : limit)
          .toArray();
        urlList.push(...mobiles.map(m => `${SITE_URL}/mobiles/${m.slug}`));
      }

      if (type === 'news' || type === 'all') {
        const news = await db.collection('news')
          .find({ isActive: true, slug: { $exists: true } })
          .project({ slug: 1 })
          .sort({ createdAt: -1 })
          .limit(type === 'all' ? 200 : limit)
          .toArray();
        urlList.push(...news.map(n => `${SITE_URL}/news/${n.slug}`));
      }

      if (type === 'articles' || type === 'all') {
        const articles = await db.collection('articles')
          .find({ isActive: true, slug: { $exists: true } })
          .project({ slug: 1 })
          .limit(type === 'all' ? 100 : limit)
          .toArray();
        urlList.push(...articles.map(a => `${SITE_URL}/articles/${a.slug}`));
      }
    }

    if (!urlList.length) {
      return NextResponse.json({ success: false, error: 'No URLs to submit' }, { status: 400 });
    }

    // Limit to 10,000 URLs per request (IndexNow limit)
    urlList = urlList.slice(0, 10000);

    // Submit to IndexNow
    const indexNowPayload = {
      host: 'www.devicedecode.com',
      key: INDEXNOW_KEY,
      keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
      urlList: urlList
    };

    const response = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(indexNowPayload)
    });

    const status = response.status;

    return NextResponse.json({
      success: status === 200 || status === 202,
      submitted: urlList.length,
      status: status,
      message: status === 200 ? 'URLs submitted successfully' :
               status === 202 ? 'URLs accepted for processing' :
               'Submission may have failed'
    });

  } catch (error) {
    console.error('IndexNow error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// GET /api/indexnow - Show instructions
export async function GET() {
  return NextResponse.json({
    instructions: 'POST to this endpoint with { type: "mobiles" | "news" | "articles" | "all" }',
    examples: [
      'POST /api/indexnow with { "type": "mobiles", "limit": 100 }',
      'POST /api/indexnow with { "urls": ["https://www.devicedecode.com/mobiles/iphone-15"] }'
    ],
    indexNowKey: INDEXNOW_KEY
  });
}
