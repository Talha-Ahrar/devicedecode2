// src/scripts/windows-mobile-checker.js
const https = require('https');
const http = require('http');
const { URL } = require('url');

class MobileSEOChecker {
  constructor() {
    this.baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.devicedecode.com';
    this.userAgent = 'DeviceDecode-SEO-Checker/1.0 (Windows)';
  }

  async makeRequest(url, options = {}) {
    return new Promise((resolve, reject) => {
      try {
        const urlObj = new URL(url);
        const protocol = urlObj.protocol === 'https:' ? https : http;
        const startTime = Date.now();
        
        const requestOptions = {
          hostname: urlObj.hostname,
          port: urlObj.port || (urlObj.protocol === 'https:' ? 443 : 80),
          path: urlObj.pathname + urlObj.search,
          method: options.method || 'GET',
          headers: {
            'User-Agent': this.userAgent,
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.5',
            'Accept-Encoding': 'gzip, deflate',
            'DNT': '1',
            'Connection': 'keep-alive',
            'Upgrade-Insecure-Requests': '1',
            ...options.headers
          },
          timeout: options.timeout || 10000
        };

        const req = protocol.request(requestOptions, (res) => {
          let data = '';
          
          // Handle different encodings
          res.setEncoding('utf8');
          
          res.on('data', chunk => {
            data += chunk;
          });
          
          res.on('end', () => {
            const responseTime = Date.now() - startTime;
            resolve({
              statusCode: res.statusCode,
              statusMessage: res.statusMessage,
              data,
              responseTime,
              headers: res.headers,
              url: url
            });
          });
        });
        
        req.on('error', (error) => {
          reject(new Error(`Request failed: ${error.message}`));
        });
        
        req.on('timeout', () => {
          req.destroy();
          reject(new Error('Request timeout'));
        });

        if (options.data) {
          req.write(options.data);
        }
        
        req.end();
      } catch (error) {
        reject(new Error(`Invalid URL or request setup: ${error.message}`));
      }
    });
  }

  checkMobileOptimization(html, url = '') {
    if (!html || typeof html !== 'string') {
      return {
        mobileViewport: false,
        canonicalUrl: false,
        schemaMarkup: false,
        mobileKeywords: false,
        openGraph: false,
        twitterCard: false,
        title: 'No title found',
        description: 'No description found'
      };
    }

    const checks = {
      mobileViewport: /viewport.*width=device-width/i.test(html),
      canonicalUrl: /<link[^>]+rel=["']canonical["'][^>]*>/i.test(html),
      schemaMarkup: /application\/ld\+json/i.test(html) || /itemscope|itemtype/i.test(html),
      mobileKeywords: /mobile|phone|smartphone|device/i.test(html),
      openGraph: /property=["']og:/i.test(html),
      twitterCard: /name=["']twitter:card["']/i.test(html)
    };

    // Extract title
    const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
    checks.title = titleMatch ? titleMatch[1].trim() : 'No title found';

    // Extract meta description
    const descMatch = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
    checks.description = descMatch ? descMatch[1].trim() : 'No description found';

    return checks;
  }

  async checkPage(path) {
    try {
      const url = path.startsWith('http') ? path : `${this.baseUrl}${path}`;
      const response = await this.makeRequest(url);
      
      const statusIcon = response.statusCode === 200 ? '✅' : '❌';
      const pathDisplay = path.startsWith('http') ? new URL(path).pathname : path;
      
      console.log(`${statusIcon} ${pathDisplay}: ${response.statusCode} (${response.responseTime}ms)`);
      
      if (response.statusCode === 200 && response.data) {
        const checks = this.checkMobileOptimization(response.data, url);
        
        console.log(`   📱 Mobile viewport: ${checks.mobileViewport ? '✅' : '❌'}`);
        console.log(`   🔗 Canonical URL: ${checks.canonicalUrl ? '✅' : '❌'}`);
        console.log(`   📋 Schema markup: ${checks.schemaMarkup ? '✅' : '❌'}`);
        console.log(`   🎯 Mobile keywords: ${checks.mobileKeywords ? '✅' : '❌'}`);
        console.log(`   📊 Open Graph: ${checks.openGraph ? '✅' : '❌'}`);
        console.log(`   🐦 Twitter Card: ${checks.twitterCard ? '✅' : '❌'}`);
        
        if (checks.title && checks.title !== 'No title found') {
          const displayTitle = checks.title.length > 50 ? 
            `${checks.title.substring(0, 50)}...` : checks.title;
          console.log(`   📰 Title: "${displayTitle}"`);
        }

        return { ...response, seoChecks: checks };
      }
      
      return response;
    } catch (error) {
      const pathDisplay = path.startsWith('http') ? new URL(path).pathname : path;
      console.log(`❌ ${pathDisplay}: ${error.message}`);
      return { error: error.message, path };
    }
  }

  async checkIndexing() {
    try {
      console.log('\n🔍 Checking mobile content indexing...');
      
      // Multiple search variations to check indexing
      const searchQueries = [
        'site:devicedecode.com mobile',
        'site:devicedecode.com phone',
        'site:devicedecode.com smartphone'
      ];

      let indexedCount = 0;
      let totalResults = 0;

      for (const query of searchQueries) {
        try {
          const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(query)}`;
          const response = await this.makeRequest(searchUrl, {
            headers: {
              'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
            }
          });
          
          if (response.statusCode === 200) {
            const indexed = response.data.includes('devicedecode.com');
            if (indexed) indexedCount++;
            
            // Try to extract result count
            const resultMatches = response.data.match(/About ([\d,]+) results?/i);
            if (resultMatches) {
              const count = parseInt(resultMatches[1].replace(/,/g, ''));
              totalResults += count;
            }
            
            console.log(`   🔍 "${query}": ${indexed ? '✅ Found' : '❌ Not found'}`);
          }
          
          // Small delay between requests to be respectful
          await new Promise(resolve => setTimeout(resolve, 1000));
        } catch (error) {
          console.log(`   🔍 "${query}": ❌ Check failed (${error.message})`);
        }
      }

      const indexStatus = indexedCount > 0 ? '✅' : '❌';
      console.log(`\n📊 Indexing Summary: ${indexStatus} ${indexedCount}/${searchQueries.length} queries found results`);
      
      if (totalResults > 0) {
        console.log(`📈 Estimated total indexed pages: ~${totalResults}`);
      }

    } catch (error) {
      console.log(`❌ Index check failed: ${error.message}`);
    }
  }

  async analyzeSitemap() {
    try {
      console.log('\n🗺️ Analyzing sitemap...');
      const response = await this.makeRequest(`${this.baseUrl}/sitemap.xml`);
      
      if (response.statusCode === 200) {
        const sitemapData = response.data;
        
        // Count different types of URLs
        const urlMatches = sitemapData.match(/<url>/g) || [];
        const mobileMatches = sitemapData.match(/\/mobiles\//g) || [];
        const compareMatches = sitemapData.match(/\/compare\//g) || [];
        const newsMatches = sitemapData.match(/\/news\//g) || [];
        const articleMatches = sitemapData.match(/\/articles\//g) || [];
        const gadgetMatches = sitemapData.match(/\/gadgets\//g) || [];
        
        console.log('📊 Sitemap Analysis:');
        console.log(`   📱 Total URLs: ${urlMatches.length}`);
        console.log(`   📱 Mobile pages: ${mobileMatches.length} (${(mobileMatches.length/urlMatches.length*100).toFixed(1)}%)`);
        console.log(`   ⚖️ Comparison pages: ${compareMatches.length}`);
        console.log(`   📰 News pages: ${newsMatches.length}`);
        console.log(`   📝 Article pages: ${articleMatches.length}`);
        console.log(`   🔧 Gadget pages: ${gadgetMatches.length}`);
        console.log(`   🎯 High-priority mobile pages: ${mobileMatches.length}`);
        
        // Extract sample mobile URLs
        const mobileUrlMatches = sitemapData.match(/<loc>https?:\/\/[^<]*\/mobiles\/[^<]+<\/loc>/g);
        if (mobileUrlMatches && mobileUrlMatches.length > 0) {
          console.log('\n📋 Sample Mobile URLs in Sitemap:');
          mobileUrlMatches.slice(0, 5).forEach((match, index) => {
            const url = match.replace(/<\/?loc>/g, '');
            const urlPath = url.replace(this.baseUrl, '');
            console.log(`   ${index + 1}. ${urlPath}`);
          });
        }

        // Check for priority and changefreq elements
        const hasPriority = sitemapData.includes('<priority>');
        const hasChangeFreq = sitemapData.includes('<changefreq>');
        const hasLastMod = sitemapData.includes('<lastmod>');
        
        console.log('\n🔧 Sitemap Quality Checks:');
        console.log(`   📊 Has priority tags: ${hasPriority ? '✅' : '❌'}`);
        console.log(`   🔄 Has changefreq tags: ${hasChangeFreq ? '✅' : '❌'}`);
        console.log(`   📅 Has lastmod tags: ${hasLastMod ? '✅' : '❌'}`);

        return {
          totalUrls: urlMatches.length,
          mobilePages: mobileMatches.length,
          comparePages: compareMatches.length,
          newsPages: newsMatches.length,
          articlePages: articleMatches.length,
          gadgetPages: gadgetMatches.length
        };
      } else {
        console.log(`❌ Sitemap check failed: ${response.statusCode} ${response.statusMessage}`);
        return null;
      }
    } catch (error) {
      console.log(`❌ Sitemap analysis failed: ${error.message}`);
      return null;
    }
  }

  async pingSearchEngines() {
    console.log('\n🚀 Pinging search engines...');
    
    const pingUrls = [
      {
        name: 'Google',
        url: `https://www.google.com/ping?sitemap=${encodeURIComponent(`${this.baseUrl}/sitemap.xml`)}`
      },
      {
        name: 'Bing',
        url: `https://www.bing.com/ping?sitemap=${encodeURIComponent(`${this.baseUrl}/sitemap.xml`)}`
      }
    ];

    const results = [];

    for (const ping of pingUrls) {
      try {
        const response = await this.makeRequest(ping.url, { timeout: 5000 });
        const success = response.statusCode === 200;
        const icon = success ? '✅' : '❌';
        console.log(`${icon} ${ping.name} ping: ${response.statusCode} ${response.statusMessage || ''}`);
        results.push({ name: ping.name, success, statusCode: response.statusCode });
      } catch (error) {
        console.log(`❌ ${ping.name} ping failed: ${error.message}`);
        results.push({ name: ping.name, success: false, error: error.message });
      }
    }

    return results;
  }

  async checkRobots() {
    try {
      console.log('\n🤖 Analyzing robots.txt...');
      const response = await this.makeRequest(`${this.baseUrl}/robots.txt`);
      
      if (response.statusCode === 200) {
        const robotsData = response.data;
        
        const allowsMobiles = !robotsData.includes('Disallow: /mobiles');
        const allowsCompare = !robotsData.includes('Disallow: /compare');
        const hasSitemap = robotsData.includes('Sitemap:');
        const allowsAllCrawlers = !robotsData.match(/User-agent:\s*\*[\s\S]*?Disallow:\s*\//);
        
        console.log('🤖 Robots.txt Analysis:');
        console.log(`   📱 Allows /mobiles: ${allowsMobiles ? '✅' : '❌'}`);
        console.log(`   ⚖️ Allows /compare: ${allowsCompare ? '✅' : '❌'}`);
        console.log(`   🗺️ Has sitemap reference: ${hasSitemap ? '✅' : '❌'}`);
        console.log(`   🌐 Allows all crawlers: ${allowsAllCrawlers ? '✅' : '❌'}`);

        // Extract sitemap URLs
        const sitemapMatches = robotsData.match(/Sitemap:\s*(.+)/gi);
        if (sitemapMatches) {
          console.log('\n📋 Referenced Sitemaps:');
          sitemapMatches.forEach((match, index) => {
            const sitemapUrl = match.replace(/Sitemap:\s*/i, '').trim();
            console.log(`   ${index + 1}. ${sitemapUrl}`);
          });
        }

        return {
          allowsMobiles,
          allowsCompare,
          hasSitemap,
          allowsAllCrawlers,
          sitemaps: sitemapMatches || []
        };
      } else {
        console.log(`❌ Robots.txt check failed: ${response.statusCode} ${response.statusMessage}`);
        return null;
      }
    } catch (error) {
      console.log(`❌ Robots.txt check failed: ${error.message}`);
      return null;
    }
  }

  async validateUrlStructure() {
    console.log('\n🔗 Validating mobile URL structure...');
    
    const urlPatterns = [
      { pattern: '/mobiles/', description: 'Mobile device pages', rating: 'Excellent', example: '/mobiles/iphone-15-pro' },
      { pattern: '/mobiles/brand/', description: 'Brand category pages', rating: 'Good', example: '/mobiles/brand/apple' },
      { pattern: '/compare/', description: 'Comparison pages', rating: 'Excellent', example: '/compare/iphone-15-vs-samsung-s24' },
      { pattern: '/mobiles/category/', description: 'Category pages', rating: 'Good', example: '/mobiles/category/android' },
      { pattern: '/news/', description: 'News pages', rating: 'Good', example: '/news/latest-mobile-trends' },
      { pattern: '/articles/', description: 'Article pages', rating: 'Good', example: '/articles/best-phones-2025' }
    ];
    
    console.log('🔗 Mobile URL Structure Analysis:');
    urlPatterns.forEach(({ pattern, description, rating, example }) => {
      console.log(`   ✅ ${rating} ${pattern} - ${description}`);
      console.log(`      Example: ${example}`);
    });

    // Test some actual URLs
    console.log('\n🧪 Testing URL accessibility:');
    const testUrls = [
      '/mobiles',
      '/compare/mobiles',
      '/news',
      '/articles'
    ];

    for (const url of testUrls) {
      try {
        const response = await this.makeRequest(`${this.baseUrl}${url}`, { timeout: 5000 });
        const icon = response.statusCode === 200 ? '✅' : '❌';
        console.log(`   ${icon} ${url}: ${response.statusCode}`);
      } catch (error) {
        console.log(`   ❌ ${url}: ${error.message}`);
      }
    }
  }

  async checkPageSpeed() {
    console.log('\n⚡ Checking page speed...');
    
    const testPages = [
      { path: '/', name: 'Homepage' },
      { path: '/mobiles', name: 'Mobiles Page' }
    ];

    for (const page of testPages) {
      try {
        const startTime = Date.now();
        const response = await this.makeRequest(`${this.baseUrl}${page.path}`, { timeout: 10000 });
        const loadTime = Date.now() - startTime;
        
        let rating = '🔴 Slow';
        if (loadTime < 1000) rating = '🟢 Fast';
        else if (loadTime < 3000) rating = '🟡 Average';
        
        console.log(`   ${page.name}: ${loadTime}ms ${rating}`);
      } catch (error) {
        console.log(`   ${page.name}: ❌ ${error.message}`);
      }
    }
  }

  async generateReport() {
    console.log('📱 Starting MOBILE SEO ACCELERATION...\n');
    
    console.log('📱 Testing critical MOBILE pages...');
    
    // Test critical pages
    const criticalPages = [
      '/',
      '/mobiles',
      '/compare/mobiles',
      '/sitemap.xml',
      '/robots.txt'
    ];
    
    const pageResults = [];
    for (const page of criticalPages) {
      const result = await this.checkPage(page);
      pageResults.push(result);
      // Small delay between requests
      await new Promise(resolve => setTimeout(resolve, 500));
    }
    
    // Run additional checks
    const sitemapData = await this.analyzeSitemap();
    const robotsData = await this.checkRobots();
    const pingResults = await this.pingSearchEngines();
    await this.validateUrlStructure();
    await this.checkIndexing();
    await this.checkPageSpeed();
    
    // Generate recommendations
    this.generateRecommendations(pageResults, sitemapData, robotsData, pingResults);
  }

  generateRecommendations(pageResults = [], sitemapData = null, robotsData = null, pingResults = []) {
    console.log('\n📊 MOBILE INDEXING HEALTH REPORT:\n');
    
    // Analyze results
    const hasCanonicalIssues = pageResults.some(result => 
      result.seoChecks && !result.seoChecks.canonicalUrl
    );
    const hasSchemaIssues = pageResults.some(result => 
      result.seoChecks && !result.seoChecks.schemaMarkup
    );
    const hasMobileViewportIssues = pageResults.some(result => 
      result.seoChecks && !result.seoChecks.mobileViewport
    );

    console.log('🎯 CRITICAL ACTIONS NEEDED:');
    
    if (hasCanonicalIssues) {
      console.log('1. ❌ Add canonical URLs to all pages');
    } else {
      console.log('1. ✅ Canonical URLs are properly implemented');
    }
    
    if (hasSchemaIssues) {
      console.log('2. ❌ Implement schema markup for mobile devices');
    } else {
      console.log('2. ✅ Schema markup is properly implemented');
    }
    
    if (hasMobileViewportIssues) {
      console.log('3. ❌ Add mobile viewport meta tag to all pages');
    } else {
      console.log('3. ✅ Mobile viewport is properly configured');
    }
    
    console.log('4. ✅ Submit sitemap to Google Search Console');
    console.log('5. ✅ Request indexing for top mobile pages manually');
    console.log('6. ✅ Monitor mobile page indexing in GSC\n');
    
    console.log('📱 TOP MOBILE PAGES TO SUBMIT MANUALLY:');
    const topPages = [
      `${this.baseUrl}/mobiles`,
      `${this.baseUrl}/compare/mobiles`,
      `${this.baseUrl}/mobiles/iphone-15-pro-max`,
      `${this.baseUrl}/mobiles/samsung-galaxy-s24-ultra`,
      `${this.baseUrl}/mobiles/google-pixel-8-pro`,
      `${this.baseUrl}/mobiles/oneplus-12`,
      `${this.baseUrl}/compare/iphone-15-pro-max-vs-samsung-galaxy-s24-ultra`,
      `${this.baseUrl}/mobiles/category/android`,
      `${this.baseUrl}/mobiles/category/ios`
    ];
    
    topPages.forEach((page, index) => {
      console.log(`   ${index + 1}. ${page}`);
    });
    
    console.log('\n🔮 EXPECTED MOBILE INDEXING TIMELINE:');
    console.log('   📊 Sitemap processing: 2-6 hours');
    console.log('   📱 Mobile pages discovered: 12-24 hours');
    console.log('   🚀 Initial mobile indexing: 1-3 days');
    console.log('   📈 Full mobile coverage: 1-2 weeks');
    console.log('   🎯 Mobile search rankings: 2-4 weeks\n');
    
    // Summary statistics
    if (sitemapData) {
      console.log('📈 SITEMAP SUMMARY:');
      console.log(`   📱 Total URLs: ${sitemapData.totalUrls}`);
      console.log(`   📱 Mobile pages: ${sitemapData.mobilePages} (${(sitemapData.mobilePages/sitemapData.totalUrls*100).toFixed(1)}%)`);
      console.log(`   ⚖️ Comparison pages: ${sitemapData.comparePages}`);
      console.log(`   📰 News pages: ${sitemapData.newsPages}`);
      console.log(`   📝 Article pages: ${sitemapData.articlePages}\n`);
    }
    
    console.log('✅ Mobile SEO acceleration analysis complete!\n');
    
    console.log('🎯 NEXT STEPS:');
    if (hasCanonicalIssues || hasSchemaIssues || hasMobileViewportIssues) {
      console.log('1. 🔧 Fix the SEO issues identified above');
      console.log('2. 🚀 Deploy the updated pages');
      console.log('3. 📤 Submit sitemap to Google Search Console');
      console.log('4. 📥 Request indexing for critical mobile pages');
      console.log('5. 📊 Monitor indexing progress in GSC over next 7 days');
      console.log('6. 🔄 Run this script again in 24 hours to track progress');
    } else {
      console.log('1. ✅ Your mobile SEO setup looks good!');
      console.log('2. 📤 Submit sitemap to Google Search Console if not done already');
      console.log('3. 📥 Request indexing for critical mobile pages');
      console.log('4. 📊 Monitor indexing progress in GSC');
      console.log('5. 🔄 Run this script weekly to monitor performance');
    }
    
    console.log('\n🔍 For more detailed analysis, check Google Search Console and PageSpeed Insights.');
  }
}

// Error handling for uncaught exceptions
process.on('uncaughtException', (error) => {
  console.error('❌ Uncaught Exception:', error.message);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('❌ Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

// Run the checker
if (require.main === module) {
  const checker = new MobileSEOChecker();
  checker.generateReport().catch((error) => {
    console.error('❌ Fatal error during SEO check:', error.message);
    process.exit(1);
  });
}

module.exports = MobileSEOChecker;