// app/rss.js
import { connectDB } from '@/lib/mongodb'

export const revalidate = 1800

export async function GET() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.devicedecode.com'
  
  try {
    console.log('🚀 Generating RSS feed...')
    const db = await connectDB()

    // Helper functions
    const safeCollectionFetch = async (collectionName, query, projection, limit, sortField = { createdAt: -1 }) => {
      try {
        const collections = await db.listCollections({ name: collectionName }).toArray()
        if (collections.length === 0) {
          console.warn(`Collection ${collectionName} does not exist`)
          return []
        }
        
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error(`Timeout for ${collectionName}`)), 5000)
        )
        
        const queryPromise = db.collection(collectionName)
          .find(query)
          .project(projection)
          .sort(sortField)
          .limit(limit)
          .toArray()
        
        return await Promise.race([queryPromise, timeoutPromise])
      } catch (error) {
        console.error(`Error fetching ${collectionName}:`, error.message)
        return []
      }
    }

    const escapeXml = (text) => {
      if (!text) return ''
      return text.toString()
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
        .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    }

    const formatDate = (date) => {
      if (!date) return new Date().toUTCString()
      const d = date instanceof Date ? date : new Date(date)
      return isNaN(d.getTime()) ? new Date().toUTCString() : d.toUTCString()
    }

    const stripHtml = (html) => {
      if (!html) return ''
      return html
        .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
        .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&nbsp;/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, ' ')
        .trim()
    }

    const createDescription = (item, type) => {
      let description = ''

      switch (type) {
        case 'mobile':
          description = `${(item.brand || '')} ${(item.model || '')} specifications and review. `
          if (item.description) description += stripHtml(item.description.substring(0, 300))
          break
        case 'news':
          description = stripHtml(
            item.description ||
            item.summary ||
            (item.content ? item.content.substring(0, 300) : '') ||
            'Latest tech news update'
          )
          break
        case 'article':
          description = stripHtml(
            item.description ||
            item.summary ||
            (item.content ? item.content.substring(0, 300) : '') ||
            'Tech article and insights'
          )
          break
        case 'gadget':
          description = stripHtml(
            item.description ||
            item.summary ||
            `${item.name || 'Gadget'} review and specifications`
          )
          break
        default:
          description = 'Device Decode content update'
      }

      description = description.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim()
      return description.length > 300 ? description.substring(0, 297) + '...' : description
    }

    // Fetch recent content (last 45 days)
    const fortyFiveDaysAgo = new Date(Date.now() - 45 * 24 * 60 * 60 * 1000)
    
    const [newsResults, articleResults, mobileResults, gadgetResults] = await Promise.allSettled([
      // Recent News
      safeCollectionFetch(
        'news',
        { 
          isActive: true,
          slug: { $exists: true, $ne: "", $type: "string" },
          $or: [
            { isPublished: true },
            { isPublished: { $exists: false } }
          ],
          createdAt: { $gte: fortyFiveDaysAgo }
        },
        { slug: 1, title: 1, description: 1, summary: 1, content: 1, createdAt: 1, updatedAt: 1, author: 1, tags: 1 },
        25,
        { createdAt: -1 }
      ),

      // Recent Articles
      safeCollectionFetch(
        'articles',
        { 
          isActive: true,
          slug: { $exists: true, $ne: "", $type: "string" },
          $or: [
            { isPublished: true },
            { isPublished: { $exists: false } }
          ],
          createdAt: { $gte: fortyFiveDaysAgo }
        },
        { slug: 1, title: 1, description: 1, summary: 1, content: 1, createdAt: 1, updatedAt: 1, author: 1, tags: 1 },
        20,
        { createdAt: -1 }
      ),

      // Recent Mobile Reviews
      safeCollectionFetch(
        'mobiles',
        { 
          isActive: true,
          slug: { $exists: true, $ne: "", $type: "string" },
          $or: [
            { isPublished: true },
            { isPublished: { $exists: false } }
          ],
          createdAt: { $gte: fortyFiveDaysAgo }
        },
        { slug: 1, brand: 1, model: 1, title: 1, description: 1, createdAt: 1, updatedAt: 1 },
        15,
        { createdAt: -1 }
      ),

      // Recent Gadgets
      safeCollectionFetch(
        'gadgets',
        { 
          isActive: true,
          slug: { $exists: true, $ne: "", $type: "string" },
          $or: [
            { isPublished: true },
            { isPublished: { $exists: false } }
          ],
          createdAt: { $gte: fortyFiveDaysAgo }
        },
        { slug: 1, name: 1, title: 1, description: 1, createdAt: 1, updatedAt: 1 },
        10,
        { createdAt: -1 }
      )
    ])

    // Process and combine content
    let allItems = []

    // Process News
    if (newsResults.status === 'fulfilled') {
      const newsItems = newsResults.value
        .filter(item => item.slug)
        .map(item => ({
          ...item,
          type: 'news',
          url: `${baseUrl}/news/${item.slug}`,
          displayTitle: escapeXml(item.title || 'Tech News Update')
        }))
      allItems.push(...newsItems)
    }

    // Process Articles
    if (articleResults.status === 'fulfilled') {
      const articleItems = articleResults.value
        .filter(item => item.slug)
        .map(item => ({
          ...item,
          type: 'article',
          url: `${baseUrl}/articles/${item.slug}`,
          displayTitle: escapeXml(item.title || 'Tech Article')
        }))
      allItems.push(...articleItems)
    }

    // Process Mobiles
    if (mobileResults.status === 'fulfilled') {
      const mobileItems = mobileResults.value
        .filter(item => item.slug)
        .map(item => {
          const title = `${item.brand || ''} ${item.model || ''} ${item.title || 'Mobile Review'}`.trim()
          return {
            ...item,
            type: 'mobile',
            url: `${baseUrl}/mobiles/${item.slug}`,
            displayTitle: escapeXml(title)
          }
        })
      allItems.push(...mobileItems)
    }

    // Process Gadgets
    if (gadgetResults.status === 'fulfilled') {
      const gadgetItems = gadgetResults.value
        .filter(item => item.slug)
        .map(item => ({
          ...item,
          type: 'gadget',
          url: `${baseUrl}/gadgets/${item.slug}`,
          displayTitle: escapeXml(item.title || item.name || 'Gadget Review')
        }))
      allItems.push(...gadgetItems)
    }

    // Sort all items by creation date (newest first)
    allItems.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

    // Limit to top 60 items
    allItems = allItems.slice(0, 60)

    // Generate RSS XML
    const lastBuildDate = allItems.length > 0
      ? formatDate(allItems[0].updatedAt || allItems[0].createdAt)
      : formatDate(new Date())
    const pubDate = allItems.length > 0 ? formatDate(allItems[0].createdAt) : lastBuildDate

    let rssXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Device Decode - Latest Tech News, Mobile Reviews &amp; Gadgets</title>
    <description>Stay updated with the latest mobile phone reviews, tech news, gadget analysis, and device comparisons from Device Decode. Your ultimate source for technology insights.</description>
    <link>${baseUrl}</link>
    <language>en-US</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <pubDate>${pubDate}</pubDate>
    <ttl>60</ttl>
    <managingEditor>info@devicedecode.com (Device Decode Editorial Team)</managingEditor>
    <webMaster>info@devicedecode.com (Device Decode Webmaster)</webMaster>
    <category>Technology</category>
    <category>Mobile Phones</category>
    <category>Gadgets</category>
    <category>Reviews</category>
    <atom:link href="${baseUrl}/rss" rel="self" type="application/rss+xml"/>
    <image>
      <url>${baseUrl}/favicon-32x32.png</url>
      <title>Device Decode</title>
      <link>${baseUrl}</link>
      <width>32</width>
      <height>32</height>
    </image>
`

    // Add RSS items
    allItems.forEach(item => {
      const itemPubDate = formatDate(item.createdAt)
      const itemDescription = createDescription(item, item.type).replace(/]]>/g, ']]&gt;')
      const author = escapeXml(item.author || 'Device Decode Team')
      
      // Create categories
      let categories = []
      categories.push(item.type === 'mobile' ? 'Mobile Reviews' : 
                     item.type === 'news' ? 'Tech News' : 
                     item.type === 'article' ? 'Articles' : 'Gadgets')
      
      if (item.tags && Array.isArray(item.tags)) {
        categories.push(...item.tags.slice(0, 3).map(tag => escapeXml(tag)))
      }

      rssXml += `
    <item>
      <title>${item.displayTitle}</title>
      <description><![CDATA[${itemDescription}]]></description>
      <link>${item.url}</link>
      <guid isPermaLink="true">${item.url}</guid>
      <pubDate>${itemPubDate}</pubDate>
      <author>editor@devicedecode.com (${author})</author>`

      // Add categories
      categories.forEach(category => {
        rssXml += `
      <category>${escapeXml(category)}</category>`
      })

      rssXml += `
    </item>`
    })

    rssXml += `
  </channel>
</rss>`

    console.log(`RSS feed generated with ${allItems.length} items`)

    return new Response(rssXml, {
      status: 200,
      headers: {
        'Content-Type': 'application/rss+xml; charset=UTF-8',
        'Cache-Control': 'public, max-age=1800, s-maxage=1800',
        'CDN-Cache-Control': 'public, max-age=1800',
        'Vercel-CDN-Cache-Control': 'public, max-age=1800'
      }
    })

  } catch (error) {
    console.error('RSS generation error:', error)
    
    // Fallback RSS
    const fallbackRss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>Device Decode</title>
    <description>Latest tech news and device reviews</description>
    <link>${baseUrl}</link>
    <language>en-US</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <item>
      <title>Welcome to Device Decode</title>
      <description>Your source for mobile reviews, tech news, and gadget analysis</description>
      <link>${baseUrl}</link>
      <pubDate>${new Date().toUTCString()}</pubDate>
      <guid isPermaLink="true">${baseUrl}</guid>
    </item>
  </channel>
</rss>`

    return new Response(fallbackRss, {
      status: 200,
      headers: {
        'Content-Type': 'application/rss+xml; charset=UTF-8'
      }
    })
  }
}
