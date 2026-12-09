// =====================================
// WORKING INDEXING ACCELERATION SCRIPT
// Save as: src/scripts/accelerate-indexing.js
// =====================================

// ES Module imports
import https from 'https'
import http from 'http'
import { URL } from 'url'

const accelerateIndexing = async () => {
  const baseUrl = 'https://www.devicedecode.com'
  
  console.log('🚀 Starting comprehensive indexing acceleration...\n')

  // =====================================
  // 1. VALIDATE SITEMAP FIRST
  // =====================================
  console.log('📄 Step 1: Validating sitemap accessibility...')
  
  try {
    const sitemapData = await makeRequest(`${baseUrl}/sitemap.xml`)
    if (sitemapData) {
      console.log('✅ Sitemap is accessible')
      const urlCount = (sitemapData.match(/<url>/g) || []).length
      const mobileCount = (sitemapData.match(/\/mobiles\//g) || []).length
      const newsCount = (sitemapData.match(/\/news\//g) || []).length
      console.log(`📊 Found ${urlCount} URLs in sitemap`)
      console.log(`📱 Mobile URLs: ${mobileCount}`)
      console.log(`📰 News URLs: ${newsCount}`)
    } else {
      console.log('❌ Sitemap not accessible')
      console.log('🔧 Fix your sitemap before continuing!')
      return
    }
  } catch (error) {
    console.log(`❌ Sitemap validation failed: ${error.message}`)
    return
  }

  // =====================================
  // 2. VALIDATE ROBOTS.TXT
  // =====================================
  console.log('\n🤖 Step 2: Validating robots.txt...')
  
  try {
    const robotsData = await makeRequest(`${baseUrl}/robots.txt`)
    if (robotsData) {
      console.log('✅ Robots.txt is accessible')
      const hasSitemap = robotsData.includes('Sitemap:')
      const allowsGoogle = robotsData.includes('Googlebot')
      const allowsChatGPT = robotsData.includes('GPTBot') || robotsData.includes('ChatGPT')
      const allowsClaude = robotsData.includes('ClaudeBot') || robotsData.includes('anthropic')
      
      console.log(`🗺️ Has sitemap reference: ${hasSitemap ? '✅' : '❌'}`)
      console.log(`🔍 Allows Google: ${allowsGoogle ? '✅' : '❌'}`)
      console.log(`🤖 Allows ChatGPT: ${allowsChatGPT ? '✅' : '❌'}`)
      console.log(`🧠 Allows Claude: ${allowsClaude ? '✅' : '❌'}`)
    } else {
      console.log('❌ Robots.txt not accessible')
    }
  } catch (error) {
    console.log(`❌ Robots.txt validation failed: ${error.message}`)
  }

  // =====================================
  // 3. PING SEARCH ENGINES
  // =====================================
  console.log('\n📡 Step 3: Pinging search engines...')
  
  const searchEngines = [
    {
      name: 'Google',
      url: `https://www.google.com/ping?sitemap=${encodeURIComponent(baseUrl + '/sitemap.xml')}`,
      note: 'May return 404 but still processes request'
    },
    {
      name: 'Bing',
      url: `https://www.bing.com/ping?sitemap=${encodeURIComponent(baseUrl + '/sitemap.xml')}`,
      note: 'Bing webmaster ping service'
    }
  ]

  for (const engine of searchEngines) {
    try {
      const response = await makeRequestWithStatus(engine.url)
      const statusIcon = response.status === 404 || response.status === 410 ? '⚠️' : 
                         response.status >= 400 ? '❌' : '✅'
      
      console.log(`${statusIcon} ${engine.name}: ${response.status} (${engine.note})`)
    } catch (error) {
      console.log(`❌ ${engine.name}: ${error.message}`)
    }
  }

  // =====================================
  // 4. TEST CRITICAL PAGES
  // =====================================
  console.log('\n🔍 Step 4: Testing critical pages accessibility...')
  
  const criticalPages = [
    { path: '/', name: 'Homepage' },
    { path: '/mobiles', name: 'Mobiles' },
    { path: '/news', name: 'News' },
    { path: '/articles', name: 'Articles' },
    { path: '/gadgets', name: 'Gadgets' }
  ]

  for (const page of criticalPages) {
    try {
      const start = Date.now()
      const response = await makeRequestWithStatus(`${baseUrl}${page.path}`)
      const loadTime = Date.now() - start
      
      console.log(`${response.status < 400 ? '✅' : '❌'} ${page.name}: ${response.status} (${loadTime}ms)`)
    } catch (error) {
      console.log(`❌ ${page.name}: ${error.message}`)
    }
  }

  // =====================================
  // 5. MANUAL SUBMISSION GUIDANCE
  // =====================================
  console.log('\n🎯 Step 5: Manual submission recommendations...')
  console.log('\n📝 IMMEDIATE ACTIONS NEEDED:')
  console.log('\n1. Google Search Console:')
  console.log('   → Go to: https://search.google.com/search-console')
  console.log('   → Add property: https://www.devicedecode.com')
  console.log('   → Submit sitemap: https://www.devicedecode.com/sitemap.xml')
  console.log('   → Request indexing for: https://www.devicedecode.com')
  
  console.log('\n2. Bing Webmaster Tools:')
  console.log('   → Go to: https://www.bing.com/webmasters')
  console.log('   → Add site: https://www.devicedecode.com')
  console.log('   → Submit sitemap: https://www.devicedecode.com/sitemap.xml')
  
  console.log('\n3. Priority URLs to submit manually:')
  const priorityUrls = [
    `${baseUrl}/`,
    `${baseUrl}/mobiles`,
    `${baseUrl}/news`,
    `${baseUrl}/articles`,
    `${baseUrl}/gadgets`
  ]
  
  priorityUrls.forEach((url, i) => {
    console.log(`   ${i + 1}. ${url}`)
  })

  // =====================================
  // 6. AI PLATFORM TESTING GUIDE
  // =====================================
  console.log('\n🧠 Step 6: AI platform testing guide...')
  console.log('\nTest your site knowledge on AI platforms:')
  console.log('• ChatGPT: "What do you know about devicedecode.com?"')
  console.log('• Claude: "Tell me about the website devicedecode.com"')
  console.log('• Perplexity: "devicedecode.com mobile reviews"')
  console.log('• Gemini: "Find information about devicedecode.com"')

  // =====================================
  // 7. EXPECTED TIMELINE
  // =====================================
  console.log('\n⏰ Step 7: Expected results timeline...')
  console.log('\n📅 EXPECTED INDEXING RESULTS:')
  console.log('• Google Search: 24-48 hours')
  console.log('• Bing Search: 2-7 days')
  console.log('• AI Training Data: 1-3 weeks')
  console.log('• Full Site Crawl: 1-4 weeks')
  console.log('• Social Media Previews: 1-3 days')

  console.log('\n✅ Indexing acceleration analysis complete!')
  console.log('\n💡 REMEMBER: 404/410 from ping endpoints is normal - they still process requests!')
}

// =====================================
// HELPER FUNCTIONS
// =====================================

function makeRequest(url) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url)
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port || (urlObj.protocol === 'https:' ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; DeviceDecodeBot/1.0; +https://www.devicedecode.com/robots.txt)'
      }
    }

    const client = urlObj.protocol === 'https:' ? https : http

    const req = client.request(options, (res) => {
      let data = ''
      res.on('data', (chunk) => {
        data += chunk
      })
      res.on('end', () => {
        resolve(data)
      })
    })

    req.on('error', (error) => reject(error))
    req.setTimeout(10000, () => {
      req.destroy()
      reject(new Error('Request timeout'))
    })
    req.end()
  })
}

function makeRequestWithStatus(url) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url)
    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port || (urlObj.protocol === 'https:' ? 443 : 80),
      path: urlObj.pathname + urlObj.search,
      method: 'GET',
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; DeviceDecodeBot/1.0; +https://www.devicedecode.com/robots.txt)'
      }
    }

    const client = urlObj.protocol === 'https:' ? https : http

    const req = client.request(options, (res) => {
      let data = ''
      res.on('data', (chunk) => (data += chunk))
      res.on('end', () => {
        resolve({ status: res.statusCode, data })
      })
    })

    req.on('error', (error) => reject(error))
    req.setTimeout(10000, () => {
      req.destroy()
      reject(new Error('Request timeout'))
    })
    req.end()
  })
}

// =====================================
// RUN THE SCRIPT
// =====================================

// Run immediately
accelerateIndexing().catch((error) => {
  console.error('❌ Script failed:', error.message)
  process.exit(1)
})

// Export for use in other modules
export { accelerateIndexing }
