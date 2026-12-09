import { connectDB } from '@/lib/mongodb';

export const revalidate = 300;

export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.devicedecode.com';
  const twoDaysAgo = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);

  try {
    const db = await connectDB();
    const newsItems = await db.collection('news')
      .find(
        {
          isActive: true,
          slug: { $exists: true, $ne: '' },
          createdAt: { $gte: twoDaysAgo }
        },
        { projection: { slug: 1, title: 1, createdAt: 1, updatedAt: 1 } }
      )
      .sort({ createdAt: -1 })
      .limit(1000)
      .toArray();

    const escapeXml = (text) => (text || '')
      .toString()
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');

    const urls = newsItems.map((item) => {
      const loc = `${baseUrl}/news/${item.slug}`;
      const title = escapeXml(item.title || 'News');
      const pubDate = new Date(item.createdAt || Date.now()).toISOString();

      return `
  <url>
    <loc>${loc}</loc>
    <news:news>
      <news:publication>
        <news:name>DeviceDecode</news:name>
        <news:language>en</news:language>
      </news:publication>
      <news:publication_date>${pubDate}</news:publication_date>
      <news:title>${title}</news:title>
    </news:news>
  </url>`;
    }).join('');

    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${urls}
</urlset>`;

    return new Response(xml, {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'public, s-maxage=300, stale-while-revalidate=60'
      }
    });
  } catch {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9"></urlset>`;

    return new Response(xml, {
      headers: {
        'Content-Type': 'application/xml; charset=utf-8'
      }
    });
  }
}
