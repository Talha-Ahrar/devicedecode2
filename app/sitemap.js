import { connectDB } from '@/lib/mongodb'

// Production-optimized configuration
// Cache for 1 hour (3600 seconds) to reduce server load
export const revalidate = 86400 // 1 day

export default async function sitemap() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.devicedecode.com'
  const startTime = Date.now()
  
  try {
    console.log('🚀 Generating HIGH-VOLUME sitemap...')
    const db = await connectDB()

    // ==========================================
    // 1. STATIC PAGES (Landing & Legal)
    // ==========================================
    const staticPages = [
      // Main Sections
      { url: baseUrl, changeFrequency: 'daily', priority: 1.0 },
      { url: `${baseUrl}/mobiles`, changeFrequency: 'daily', priority: 0.9 },
      { url: `${baseUrl}/benchmark`, changeFrequency: 'daily', priority: 0.9 },
      { url: `${baseUrl}/news`, changeFrequency: 'hourly', priority: 0.9 },
      { url: `${baseUrl}/articles`, changeFrequency: 'daily', priority: 0.8 },
      { url: `${baseUrl}/gadgets`, changeFrequency: 'daily', priority: 0.8 },
      { url: `${baseUrl}/compare/mobiles`, changeFrequency: 'daily', priority: 0.85 },

      // AdSense / Legal Requirements
       { url: `${baseUrl}/submit-product-for-review`, changeFrequency: 'monthly', priority: 0.6 },
      { url: `${baseUrl}/privacy-policy`, changeFrequency: 'monthly', priority: 0.6 },
      { url: `${baseUrl}/about-us`, changeFrequency: 'monthly', priority: 0.6 },
      { url: `${baseUrl}/contact-us`, changeFrequency: 'monthly', priority: 0.6 },
      { url: `${baseUrl}/terms-conditions`, changeFrequency: 'monthly', priority: 0.6 },
      { url: `${baseUrl}/cookie-policy`, changeFrequency: 'monthly', priority: 0.6 },
      { url: `${baseUrl}/data-disclaimer`, changeFrequency: 'monthly', priority: 0.6 },
      { url: `${baseUrl}/write-for-us`, changeFrequency: 'monthly', priority: 0.6 },
    ]

    // ==========================================
    // 2. OPTIMIZED DB QUERY FUNCTION
    // ==========================================
 const safeQuery = async (collection, query, projection, limit) => {
  try {
    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error(`Timeout: ${collection}`)), 10000)
    )
    
    // 1. DEBUG: Log what we are looking for
    // console.log(`🔍 Querying ${collection} with:`, JSON.stringify(query))

    const queryPromise = db.collection(collection)
      .find(query)
      .project(projection)
      .sort({ updatedAt: -1 })
      .limit(limit)
      .toArray()
    
    const result = await Promise.race([queryPromise, timeoutPromise])
    
    // 2. DEBUG: Log if we got 0 results
    if (result.length === 0) {
        console.warn(`⚠️ WARNING: ${collection} returned 0 items! Check your Query or Collection Name.`)
        
        // OPTIONAL: Run a test fetch without filters to see if the collection exists
        const testCount = await db.collection(collection).countDocuments();
        console.log(`   -> Total items in '${collection}' (ignoring filters): ${testCount}`);
    } else {
        console.log(`✅ ${collection}: ${result.length} fetched. First item slug: ${result[0].slug}`)
    }

    return result || []
  } catch (error) {
    console.error(`❌ ${collection} error:`, error.message)
    return []
  }
}

    // ==========================================
    // 3. FETCH DATA (INCREASED LIMITS)
    // ==========================================
    // We use Promise.allSettled so if one fails, others still load
    const [
      mobileRes, 
      newsRes,      
      articleRes,   
      gadgetRes,
      compareRes
    ] = await Promise.allSettled([
      
      // A. MOBILES (Limit: 1500)
      safeQuery('mobiles', 
        { isActive: true, slug: { $exists: true, $ne: "" } },
        { slug: 1, updatedAt: 1, createdAt: 1 }, 
        1500 
      ),

      // B. NEWS (Limit: 2500) - ⚡ INCREASED FOR YOU
      safeQuery('news', 
        { isActive: true, slug: { $exists: true } }, // Ensure your DB uses 'status' or 'isActive'
        { slug: 1, updatedAt: 1, createdAt: 1 }, 
        2500 
      ),

      // C. ARTICLES (Limit: 1000) - ⚡ INCREASED FOR YOU
      safeQuery('articles', 
        { isActive: true, slug: { $exists: true } },
        { slug: 1, updatedAt: 1, createdAt: 1 }, 
        1000 
      ),

      // D. GADGETS (Limit: 500)
      safeQuery('gadgets', 
        { isActive: true, slug: { $exists: true } },
        { slug: 1, updatedAt: 1, createdAt: 1 }, 
        500
      ),

      // E. COMPARISONS (Limit: 500)
      safeQuery('comparisons', 
        { count: { $gte: 5 }, comparisonKey: { $exists: true } },
        { comparisonKey: 1, updatedAt: 1, createdAt: 1 }, 
        500
      ),
    ])

    // ==========================================
    // 4. URL PROCESSOR
    // ==========================================
    const processResults = (result, pathPrefix, priority, freq) => {
      if (result.status !== 'fulfilled' || !Array.isArray(result.value)) return []
      return result.value
        .filter(item => item.slug || item.comparisonKey)
        .map(item => {
          const lastModified = item.updatedAt || item.createdAt
          return {
            url: `${baseUrl}${pathPrefix}/${item.slug || item.comparisonKey}`,
            ...(lastModified ? { lastModified } : {}),
            changeFrequency: freq,
            priority: priority
          }
        })
    }

    // Build Lists
    const mobileUrls = processResults(mobileRes, '/mobiles', 0.8, 'weekly')
    const newsUrls = processResults(newsRes, '/news', 0.9, 'daily')       
    const articleUrls = processResults(articleRes, '/articles', 0.8, 'weekly')
    const gadgetUrls = processResults(gadgetRes, '/gadgets', 0.8, 'weekly')
    const compareUrls = processResults(compareRes, '/compare', 0.7, 'weekly')
      .map((entry) => {
        const key = entry.url.split('/compare/')[1] || ''
        const deviceSlugs = key
          .split('-vs-')
          .map((slug) => slug.trim())
          .filter((slug) => slug && slug !== 'mobiles')
        if (deviceSlugs.length < 2) return null
        return {
          ...entry,
          url: `${baseUrl}/compare/${[...new Set(deviceSlugs)].sort().join('-vs-')}`
        }
      })
      .filter(Boolean)

    // ==========================================
    // 5. MERGE & RETURN
    // ==========================================
    const allUrls = [
      ...staticPages,
      ...newsUrls,      // News first (High Importance)
      ...mobileUrls,
      ...articleUrls,
      ...gadgetUrls,
      ...compareUrls,
    ]

    // Deduplicate URLs
    const uniqueMap = new Map()
    allUrls.forEach(entry => {
      // Ensure URL is valid string
      if (entry.url && typeof entry.url === 'string') {
        const cleanUrl = entry.url.trim()
        if (!uniqueMap.has(cleanUrl)) {
          uniqueMap.set(cleanUrl, entry)
        }
      }
    })
    
    // ⚡ Final Limit: 10,000 URLs (Safe for Vercel/Node)
    const finalUrls = Array.from(uniqueMap.values()).slice(0, 10000) 

    const duration = Date.now() - startTime
    console.log(`✅ Sitemap Generated: ${finalUrls.length} URLs in ${duration}ms`)
    
    return finalUrls

  } catch (error) {
    console.error('❌ Sitemap Critical Error:', error)
    
    // Emergency Fallback
    return [
      { url: baseUrl, lastModified: new Date() },
      { url: `${baseUrl}/news`, lastModified: new Date() },
      { url: `${baseUrl}/mobiles`, lastModified: new Date() },
      { url: `${baseUrl}/articles`, lastModified: new Date() },
      { url: `${baseUrl}/privacy-policy`, lastModified: new Date() },
    ]
  }
}
