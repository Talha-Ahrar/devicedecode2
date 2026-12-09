// components/SEOHead.js
import Head from 'next/head'
import { useRouter } from 'next/router'

const SEOHead = ({
  title,
  description,
  keywords,
  image,
  article = false,
  noindex = false,
  canonical,
  alternateUrls = [],
  structuredData,
}) => {
  const router = useRouter()
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.devicedecode.com'
  
  // Generate canonical URL
  const getCanonicalUrl = () => {
    if (canonical) return canonical
    
    // Remove query parameters for canonical URL
    const cleanPath = router.asPath.split('?')[0].split('#')[0]
    return `${baseUrl}${cleanPath}`
  }
  
  const canonicalUrl = getCanonicalUrl()
  
  // Generate proper meta tags
  const metaTitle = title || 'DeviceDecode - Latest Mobile Phones, Gadgets & Tech News'
  const metaDescription = description || 'Discover the latest mobile phones, gadgets, and technology news. Compare devices, read reviews, and stay updated with tech trends.'
  const metaImage = image || `${baseUrl}/images/default-og-image.jpg`
  
  // Determine if page should be indexed
  const shouldIndex = !noindex && !router.query.search && !router.query.filter
  
  return (
    <Head>
      {/* Basic Meta Tags */}
      <title>{metaTitle}</title>
      <meta name="description" content={metaDescription} />
      {keywords && <meta name="keywords" content={keywords} />}
      
      {/* Robots Meta */}
      <meta 
        name="robots" 
        content={shouldIndex ? 'index, follow' : 'noindex, nofollow'} 
      />
      
      {/* Canonical URL */}
      <link rel="canonical" href={canonicalUrl} />
      
      {/* Alternate URLs */}
      {alternateUrls.map((alt, index) => (
        <link 
          key={index}
          rel="alternate" 
          hrefLang={alt.hrefLang} 
          href={alt.href} 
        />
      ))}
      
      {/* Open Graph Tags */}
      <meta property="og:type" content={article ? 'article' : 'website'} />
      <meta property="og:title" content={metaTitle} />
      <meta property="og:description" content={metaDescription} />
      <meta property="og:image" content={metaImage} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:site_name" content="DeviceDecode" />
      
      {/* Twitter Card Tags */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={metaTitle} />
      <meta name="twitter:description" content={metaDescription} />
      <meta name="twitter:image" content={metaImage} />
      
      {/* Article specific tags */}
      {article && (
        <>
          <meta property="article:publisher" content="DeviceDecode" />
          <meta property="article:section" content="Technology" />
        </>
      )}
      
      {/* Structured Data */}
      {structuredData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      )}
      
      {/* Additional SEO Tags */}
      <meta name="author" content="DeviceDecode" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <meta httpEquiv="Content-Language" content="en" />
      
      {/* Prevent parameter-based duplicate content */}
      {(router.query.search || router.query.filter || Object.keys(router.query).length > 0) && (
        <meta name="robots" content="noindex, nofollow" />
      )}
      
      {/* DNS Prefetch for performance */}
      <link rel="dns-prefetch" href="//fonts.googleapis.com" />
      <link rel="dns-prefetch" href="//fonts.gstatic.com" />
      
      {/* Favicon */}
      <link rel="icon" href="/favicon.ico" />
      <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
      <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
      <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
    </Head>
  )
}

export default SEOHead

// Usage examples:

// For mobile listing page
export const MobileListingSEO = ({ filters = {} }) => {
  const hasFilters = Object.keys(filters).length > 0
  
  return (
    <SEOHead
      title={hasFilters ? undefined : "Latest Mobile Phones - DeviceDecode"}
      description={hasFilters ? undefined : "Browse the latest mobile phones with detailed specifications, prices, and reviews."}
      noindex={hasFilters} // Don't index filtered pages
      structuredData={{
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": "Mobile Phones",
        "description": "Collection of latest mobile phones",
        "url": "https://www.devicedecode.com/mobiles"
      }}
    />
  )
}

// For individual mobile page
export const MobileSEO = ({ mobile }) => {
  // Convert base64 images to API URLs for schema.org (never use data: URLs in schema)
  let schemaImage = mobile.image;
  if (mobile.image?.startsWith('data:image')) {
    schemaImage = `https://www.devicedecode.com/api/mobile-image/${mobile.slug || mobile.name?.toLowerCase().replace(/\s+/g, '-')}`;
  }
  
  return (
    <SEOHead
      title={`${mobile.name} - Specifications, Price & Review | DeviceDecode`}
      description={`${mobile.name} detailed specifications, price, features and review. ${mobile.description || ''}`}
      keywords={`${mobile.name}, ${mobile.brand}, specifications, price, review, mobile phone`}
      image={mobile.image}
      article={true}
      structuredData={{
        "@context": "https://schema.org",
        "@type": "Product",
        "name": mobile.name,
        "brand": mobile.brand,
        "description": mobile.description,
        "image": schemaImage,
        "aggregateRating": {
          "@type": "AggregateRating",
          "ratingValue": mobile.reviews?.length > 0
            ? parseFloat((mobile.reviews.reduce((a, r) => a + (r.rating || 0), 0) / mobile.reviews.length).toFixed(1))
            : 4.0,
          "bestRating": 5,
          "worstRating": 1,
          "reviewCount": Math.max(mobile.reviews?.length || 0, 1)
        }
      }}
    />
  );
}

// For news/article pages
export const NewsSEO = ({ article }) => (
  <SEOHead
    title={`${article.title} | DeviceDecode`}
    description={article.excerpt}
    keywords={article.tags?.join(', ')}
    image={article.featuredImage}
    article={true}
    structuredData={{
      "@context": "https://schema.org",
      "@type": "NewsArticle",
      "headline": article.title,
      "description": article.excerpt,
      "image": article.featuredImage,
      "datePublished": article.publishedAt,
      "dateModified": article.updatedAt,
      "author": {
        "@type": "Organization",
        "name": "DeviceDecode"
      },
      "publisher": {
        "@type": "Organization",
        "name": "DeviceDecode",
        "logo": {
          "@type": "ImageObject",
          "url": "https://www.devicedecode.com/logo.png"
        }
      }
    }}
  />
)