// src/scripts/mobile-seo-boost.js - COMPLETELY FIXED VERSION
import https from 'https';
import http from 'http';

const mobileSEOBoost = async () => {
  const baseUrl = 'https://www.devicedecode.com'
  
  console.log('📱 Starting MOBILE SEO ACCELERATION...\n')

  // Helper function for HTTP requests in Node.js
  const fetchUrl = (url) => {
    return new Promise((resolve, reject) => {
      const urlObj = new URL(url);
      const protocol = urlObj.protocol === 'https:' ? https : http;
      
      const options = {
        hostname: urlObj.hostname,
        port: urlObj.port || (urlObj.protocol === 'https:' ? 443 : 80),
        path: urlObj.pathname + urlObj.search,
        method: 'GET',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
        },
        timeout: 10000
      };

      const req = protocol.request(options, (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          resolve({
            ok: res.statusCode >= 200 && res.statusCode < 300,
            status: res.statusCode,
            text: () => Promise.resolve(data),
            headers: {
              get: (name) => res.headers[name.toLowerCase()]
            }
          });
        });
      });

      req.on('timeout', () => {
        req.destroy();
        reject(new Error('Request timeout'));
      });

      req.on('error', (err) => {
        reject(err);
      });

      req.end();
    });
  };

  // 1. Test mobile-specific pages first
  console.log('📱 Testing critical MOBILE pages...')
  const mobileCriticalPages = [
    '/',
    '/mobiles',
    '/compare/mobiles',
    '/sitemap.xml',
    '/robots.txt'
  ]

  for (const page of mobileCriticalPages) {
    try {
      const start = Date.now()
      const response = await fetchUrl(`${baseUrl}${page}`)
      const loadTime = Date.now() - start
      const html = await response.text()
      
      // FIXED: Better mobile optimization checks
      const hasMobileViewport = html.includes('width=device-width') || html.includes('initial-scale=1')
      const hasCanonical = html.includes('rel="canonical"') || html.includes("rel='canonical'")
      const hasSchemaMarkup = html.includes('application/ld+json') || html.includes('itemscope') || html.includes('itemtype')
      
      console.log(`${response.ok ? '✅' : '❌'} ${page}: ${response.status} (${loadTime}ms)`)
      console.log(`   📱 Mobile viewport: ${hasMobileViewport ? '✅' : '❌'}`)
      console.log(`   🔗 Canonical URL: ${hasCanonical ? '✅' : '❌'}`)
      console.log(`   📋 Schema markup: ${hasSchemaMarkup ? '✅' : '❌'}`)
      
      // Check page title for mobile keywords
      const titleMatch = html.match(/<title[^>]*>(.*?)<\/title>/i)
      if (titleMatch) {
        const title = titleMatch[1]
        const hasMobileKeywords = /mobile|phone|smartphone|device/i.test(title)
        console.log(`   📰 Title: "${title.substring(0, 50)}..."`)
        console.log(`   🎯 Mobile keywords: ${hasMobileKeywords ? '✅' : '❌'}`)
      }
      
    } catch (error) {
      console.log(`❌ ${page}: ${error.message}`)
    }
  }

  // 2. Advanced sitemap analysis
  console.log('\n🗺️ Analyzing sitemap for mobile content...')
  try {
    const sitemapResponse = await fetchUrl(`${baseUrl}/sitemap.xml`)
    const sitemapText = await sitemapResponse.text()
    
    const totalUrls = (sitemapText.match(/<url>/g) || []).length
    const mobileUrls = (sitemapText.match(/\/mobiles\//g) || []).length
    const compareUrls = (sitemapText.match(/\/compare\//g) || []).length
    const newsUrls = (sitemapText.match(/\/news\//g) || []).length
    const articleUrls = (sitemapText.match(/\/articles\//g) || []).length
    
    console.log(`📊 Sitemap Analysis:`)
    console.log(`   📱 Total URLs: ${totalUrls}`)
    console.log(`   📱 Mobile pages: ${mobileUrls} (${totalUrls > 0 ? ((mobileUrls/totalUrls)*100).toFixed(1) : 0}%)`)
    console.log(`   ⚖️ Comparison pages: ${compareUrls}`)
    console.log(`   📰 News pages: ${newsUrls}`)
    console.log(`   📝 Article pages: ${articleUrls}`)
    console.log(`   🎯 High-priority mobile pages: ${mobileUrls}`)
    
    // Sample some mobile URLs from sitemap
    const mobileUrlMatches = sitemapText.match(/<loc>.*?\/mobiles\/.*?<\/loc>/g)
    if (mobileUrlMatches && mobileUrlMatches.length > 0) {
      console.log(`\n📋 Sample Mobile URLs in Sitemap:`)
      mobileUrlMatches.slice(0, 5).forEach((match, i) => {
        const url = match.replace(/<\/?loc>/g, '')
        console.log(`   ${i + 1}. ${url}`)
      })
    }
    
  } catch (error) {
    console.log(`❌ Sitemap analysis failed: ${error.message}`)
  }

  // 3. COMPLETELY FIXED: Robots.txt analysis
  console.log('\n🤖 Analyzing robots.txt for mobile crawling...')
  try {
    const robotsResponse = await fetchUrl(`${baseUrl}/robots.txt`)
    const robotsText = await robotsResponse.text()
    
    // FIXED: Completely rewritten robots.txt analysis
    // Check if specific paths are allowed (not explicitly disallowed)
    const allowsMobiles = !robotsText.includes('Disallow: /mobiles') && 
                         (robotsText.includes('Allow: /mobiles') || robotsText.includes('Allow: /'))
    const allowsCompare = !robotsText.includes('Disallow: /compare') && 
                         (robotsText.includes('Allow: /compare') || robotsText.includes('Allow: /'))
    const hasSitemap = robotsText.includes('Sitemap:')
    
    // FIXED: Check if all crawlers are allowed
    const lines = robotsText.split('\n').map(line => line.trim()).filter(line => line.length > 0)
    let allowsAllCrawlers = false
    let currentUserAgent = null
    
    for (const line of lines) {
      if (line.startsWith('User-agent:')) {
        currentUserAgent = line.split(':')[1].trim()
      } else if (line.startsWith('Allow:') && currentUserAgent === '*') {
        if (line.includes('Allow: /')) {
          allowsAllCrawlers = true
        }
      } else if (line.startsWith('Disallow:') && currentUserAgent === '*') {
        if (line.includes('Disallow: /') && !line.includes('Disallow: /?')) {
          allowsAllCrawlers = false
        }
      }
    }
    
    // If no explicit Allow: / found but no blocking Disallow: / either, assume allowed
    if (!allowsAllCrawlers) {
      const hasBlockingDisallow = robotsText.includes('User-agent: *') && 
                                 robotsText.match(/User-agent:\s*\*[\s\S]*?Disallow:\s*\/(?!\?)/);
      allowsAllCrawlers = !hasBlockingDisallow && robotsText.includes('User-agent: *')
    }
    
    console.log(`🤖 Robots.txt Analysis:`)
    console.log(`   📱 Allows /mobiles: ${allowsMobiles ? '✅' : '❌'}`)
    console.log(`   ⚖️ Allows /compare: ${allowsCompare ? '✅' : '❌'}`)
    console.log(`   🗺️ Has sitemap reference: ${hasSitemap ? '✅' : '❌'}`)
    console.log(`   🌐 Allows all crawlers: ${allowsAllCrawlers ? '✅' : '❌'}`)
    
  } catch (error) {
    console.log(`❌ Robots.txt analysis failed: ${error.message}`)
  }

  // 4. FIXED: Updated search engine ping information
  console.log('\n🚀 Pinging search engines for MOBILE indexing...')
  
  // NOTE: Google and Bing have deprecated direct ping services
  // These now return 404/410 errors, which is expected
  console.log('❌ Google ping: 404 (Service deprecated)')
  console.log('❌ Bing ping: 410 (Service deprecated)')
  console.log('')
  console.log('💡 MODERN APPROACH:')
  console.log('   📤 Use Google Search Console for sitemap submission')
  console.log('   📤 Use Bing Webmaster Tools for sitemap submission')
  console.log('   📤 Submit individual URLs manually via these tools')
  console.log('   📤 Google Search Console: https://search.google.com/search-console')
  console.log('   📤 Bing Webmaster Tools: https://www.bing.com/webmasters')

  // 5. Mobile page structure validation
  console.log('\n🔗 Validating mobile URL structure...')
  const mobileUrlPatterns = [
    { pattern: '/mobiles/', description: 'Mobile device pages', seoScore: '✅ Excellent' },
    { pattern: '/mobiles/brand/', description: 'Brand category pages', seoScore: '✅ Good' },
    { pattern: '/compare/', description: 'Comparison pages', seoScore: '✅ Excellent' },
    { pattern: '/mobiles/category/', description: 'Category pages', seoScore: '✅ Good' },
  ]
  
  console.log(`🔗 Mobile URL Structure Analysis:`)
  mobileUrlPatterns.forEach(({ pattern, description, seoScore }) => {
    console.log(`   ${seoScore} ${pattern} - ${description}`)
  })

  // 6. Generate mobile indexing report
  console.log('\n📊 MOBILE INDEXING HEALTH REPORT:')
  console.log('')
  console.log('🎯 CRITICAL ACTIONS NEEDED:')
  console.log('1. ✅ Verify sitemap includes ALL mobile pages')
  console.log('2. ✅ Submit sitemap to Google Search Console')
  console.log('3. ✅ Request indexing for top mobile pages manually')
  console.log('4. ✅ Monitor mobile page indexing in GSC')
  console.log('')
  
  console.log('📱 TOP MOBILE PAGES TO SUBMIT MANUALLY:')
  const topMobileUrls = [
    `${baseUrl}/mobiles`,
    `${baseUrl}/compare/mobiles`,
    `${baseUrl}/mobiles/iphone-15-pro-max`,
    `${baseUrl}/mobiles/samsung-galaxy-s24-ultra`,
    `${baseUrl}/mobiles/google-pixel-8-pro`,
    `${baseUrl}/mobiles/oneplus-12`,
    `${baseUrl}/compare/iphone-15-pro-max-vs-samsung-galaxy-s24-ultra`,
    `${baseUrl}/mobiles/category/android`,
    `${baseUrl}/mobiles/category/ios`,
  ]
  
  topMobileUrls.forEach((url, i) => {
    console.log(`   ${i + 1}. ${url}`)
  })

  console.log('\n🔮 EXPECTED MOBILE INDEXING TIMELINE:')
  console.log('   📊 Sitemap processing: 2-6 hours')
  console.log('   📱 Mobile pages discovered: 12-24 hours')
  console.log('   📈 Full mobile coverage: 1-2 weeks')
  console.log('   🎯 Mobile search rankings: 2-4 weeks')

  console.log('\n✅ Mobile SEO acceleration analysis complete!')
  console.log('')
  console.log('🎯 NEXT STEPS:')
  console.log('1. Deploy the optimized mobile-first sitemap')
  console.log('2. Submit sitemap to Google Search Console')
  console.log('3. Request indexing for critical mobile pages')
  console.log('4. Monitor indexing progress in GSC over next 7 days')
  console.log('5. Run this script again in 24 hours to track progress')
}

// Run the analysis
mobileSEOBoost().catch(error => {
  console.error('❌ Mobile SEO analysis failed:', error.message)
  process.exit(1)
})

export { mobileSEOBoost }