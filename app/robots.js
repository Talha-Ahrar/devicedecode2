export default function robots() {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.devicedecode.com'

  // Common disallow paths - only block sensitive routes
  // NOTE: Do NOT block /_next/ - Google needs JS/CSS/fonts to render pages!
  // NOTE: Do NOT block public /api/ and /ClientApi/ endpoints - Googlebot's
  //       Chrome renderer respects robots.txt for XHR requests too!
  //       Blocking these causes JS errors during rendering.
  const commonDisallow = [
    '/api/auth/',
    '/api/admin/',
    '/api/userapi/',
    '/ClientApi/auth/',
    '/ClientApi/admin/',
    '/admin/',
    '/dashboard/',
    '/login',
    '/signup',
    '/userlogin',
    '/userdashboard',
    '/userdashboard/',
    '/profile/',
    '/settings/',
    '/private/',
  ]

  return {
    rules: [
      // ============ PRIORITY 1: GOOGLE (Fastest) ============
      {
        userAgent: ['Googlebot', 'Googlebot-Image', 'Googlebot-News', 'Googlebot-Video', 'Storebot-Google', 'Google-Extended'],
        allow: '/',
        disallow: commonDisallow,
      },
      {
        userAgent: ['Mediapartners-Google', 'AdsBot-Google', 'AdsBot-Google-Mobile'],
        allow: '/',
      },

      // ============ PRIORITY 2: MAJOR SEARCH ENGINES ============
      // Bing & Microsoft
      {
        userAgent: ['Bingbot', 'BingPreview', 'msnbot', 'adidxbot'],
        allow: '/',
        disallow: commonDisallow,
      },
      // Yahoo
      {
        userAgent: ['Slurp', 'Yahoo'],
        allow: '/',
        disallow: commonDisallow,
      },
      // DuckDuckGo & Brave
      {
        userAgent: ['DuckDuckBot', 'Brave'],
        allow: '/',
        disallow: commonDisallow,
      },

      // ============ PRIORITY 3: RUSSIAN SEARCH ENGINES ============
      {
        userAgent: [
          'YandexBot',
          'YandexImages',
          'YandexVideo',
          'YandexMedia',
          'YandexNews',
          'YandexMobileBot',
          'Mail.RU_Bot',
          'SputnikBot',
        ],
        allow: '/',
        disallow: commonDisallow,
      },

      // ============ PRIORITY 4: CHINESE SEARCH ENGINES ============
      {
        userAgent: [
          'Baiduspider',
          'Baiduspider-image',
          'Baiduspider-video',
          'Baiduspider-news',
          'Sogou',
          'Sogou web spider',
          'Sosospider',
          '360Spider',
          'HaoSouSpider',
          'Bytespider',
          'Yisouspider',
          'Shenma',
        ],
        allow: '/',
        disallow: commonDisallow,
      },

      // ============ PRIORITY 5: OTHER REGIONAL SEARCH ENGINES ============
      {
        userAgent: [
          'NaverBot',         // Korea
          'Yeti',             // Korea (Naver)
          'coccoc',           // Vietnam
          'SeznamBot',        // Czech
          'Qwantify',         // France
          'ia_archiver',      // Alexa
          'archive.org_bot',  // Internet Archive
        ],
        allow: '/',
        disallow: commonDisallow,
      },

      // ============ PRIORITY 6: AI CRAWLERS ============
      {
        userAgent: [
          'GPTBot',           // OpenAI/ChatGPT
          'ChatGPT-User',     // ChatGPT browsing
          'OAI-SearchBot',    // OpenAI Search
          'Claude-Web',       // Anthropic Claude
          'anthropic-ai',     // Anthropic
          'ClaudeBot',        // Claude
          'PerplexityBot',    // Perplexity AI
          'FacebookBot',      // Meta AI
          'meta-externalagent', // Meta
          'cohere-ai',        // Cohere
          'Applebot',         // Apple/Siri
          'YouBot',           // You.com
          'CCBot',            // Common Crawl
          'Diffbot',          // Diffbot
          'Amazonbot',        // Amazon Alexa
          'AI2Bot',           // Allen AI
          'Omgilibot',        // Webz.io
        ],
        allow: '/',
        disallow: [
          '/api/',
          '/ClientApi/',
          '/admin/',
          '/dashboard/',
          '/profile/',
          '/private/',
        ],
      },

      // ============ PRIORITY 7: SOCIAL MEDIA BOTS ============
      {
        userAgent: [
          'facebookexternalhit',
          'Facebot',
          'Twitterbot',
          'LinkedInBot',
          'Pinterest',
          'TelegramBot',
          'WhatsApp',
          'Slackbot',
          'Discordbot',
          'vkShare',
        ],
        allow: '/',
        disallow: commonDisallow,
      },

      // ============ DEFAULT: ALL OTHER CRAWLERS ============
      {
        userAgent: '*',
        allow: '/',
        disallow: commonDisallow,
      }
    ],
    sitemap: [
      `${baseUrl}/sitemap.xml`,
      `${baseUrl}/news-sitemap.xml`
    ],
  }
}
