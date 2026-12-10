import MobileDetailClient from './MobileDetailClient';
import { notFound } from 'next/navigation';
import { getRamStorageVariants } from '@/lib/mobileVariants.mjs';
import { getServerApiBaseUrl } from '@/lib/serverApiUrl';

function getSpecificationProperties(sections, ramStorage) {
  const safeSections = sections && typeof sections === 'object' ? sections : {};
  const sectionProperties = Object.entries(safeSections).flatMap(([sectionName, section]) => {
    const rows = Array.isArray(section) ? section : Object.values(section || {});

    return rows
      .filter((row) => row?.title && row?.description)
      .slice(0, 30)
      .map((row) => ({
        '@type': 'PropertyValue',
        name: `${sectionName}: ${row.title}`,
        value: String(row.description),
      }));
  });
  const variantProperties = getRamStorageVariants(ramStorage).map((variant) => ({
    '@type': 'PropertyValue',
    name: 'RAM and storage variant',
    value: variant.label,
  }));

  return [...sectionProperties, ...variantProperties].slice(0, 100);
}

function getVerifiedRating(mobile) {
  const reviewCount = Number(mobile.totalReviews || 0);
  const ratingValue = Number(mobile.averageRating || 0);

  if (reviewCount > 0 && ratingValue >= 1 && ratingValue <= 5) {
    return { reviewCount, ratingValue: Number(ratingValue.toFixed(1)) };
  }

  const embeddedReviews = Array.isArray(mobile.reviews)
    ? mobile.reviews.filter((review) => {
        const rating = Number(review.overall ?? review.rating);
        return rating >= 1 && rating <= 5;
      })
    : [];

  if (!embeddedReviews.length) return null;

  const total = embeddedReviews.reduce(
    (sum, review) => sum + Number(review.overall ?? review.rating),
    0,
  );

  return {
    reviewCount: embeddedReviews.length,
    ratingValue: Number((total / embeddedReviews.length).toFixed(1)),
  };
}

// Fetch mobile data with caching
async function getMobileData(slug) {
  const baseUrl = getServerApiBaseUrl(process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.NODE_ENV === 'production'
      ? 'https://www.devicedecode.com'
      : 'http://localhost:3000'));

  try {
    const response = await fetch(`${baseUrl}/ClientApi/openapi/mobiles/${slug}`, {
      next: { revalidate: 86400 }, // Increased to 24 hours to reduce ISR Writes and Function usage
      headers: { 'Accept': 'application/json' }
    });

    if (!response.ok) {
      if (response.status === 404) return null;
      throw new Error(`API error: ${response.status}`);
    }

    const result = await response.json();
    if (!result.success || !result.data) throw new Error('Invalid mobile API response');

    return {
      ...result.data,
      headerImage:
        typeof result.data.headerImage === 'string' &&
        result.data.headerImage.startsWith('data:image/')
          ? `/api/mobile-image/${encodeURIComponent(slug)}`
          : result.data.headerImage,
    };
  } catch (error) {
    console.error('Error fetching mobile data:', error);
    throw error;
  }
}

// Generate comprehensive SEO metadata
export async function generateMetadata({ params }) {
  try {
    const resolvedParams = await params;
    const slug = resolvedParams.slug;
    const mobile = await getMobileData(slug);

    if (!mobile) {
      return {
        title: 'Device Not Found | DeviceDecode',
        robots: { index: false, follow: true }
      };
    }

    const baseUrl = 'https://www.devicedecode.com';
    const canonicalUrl = `${baseUrl}/mobiles/${slug}`;
    const currentYear = new Date().getFullYear();

    // Dynamic title based on release status
    const isComingSoon = mobile.releaseDate === 'Coming Soon' || !mobile.releaseDate;
    const titleAction = isComingSoon ? 'Release Date, Specs & Price' : 'Full Specifications & Price';
    const hasReviews = Boolean(getVerifiedRating(mobile));
    let title = String(
      mobile.seoTitle || `${mobile.brand} ${mobile.model} ${titleAction}`
    )
      .replace(/\s*[|–—-]\s*DeviceDecode\s*$/i, '')
      .trim();
    if (!hasReviews) {
      title = title.replace(/\s*(?:&|and|,|-)?\s*\breviews?\b/gi, '').replace(/\s*[|–—&,-]\s*$/, '').trim();
    }

    // Build rich description (max 160 chars for optimal SERP)
    const variants = getRamStorageVariants(mobile.ramStorage);
    const price = mobile.prices?.[0]?.price ? `$${mobile.prices[0].price}` : '';

    let description = `Explore ${mobile.brand} ${mobile.model} specifications`;
    if (variants.length) description += `, including ${variants[0].ram}GB RAM and ${variants[0].storage}GB storage`;
    if (price) description += `, with prices from ${price}`;
    description += '. ';
    if (isComingSoon) {
      description += `Expected ${mobile.expectedReleaseDate || currentYear}.`;
    } else {
      description += `Released ${mobile.releaseDate}.`;
    }

    // OG Image - must be absolute URL, never base64 or relative
    let ogImage = `${baseUrl}/api/mobile-image/${slug}`;
    if (mobile.headerImage && mobile.headerImage.startsWith('http')) {
      ogImage = mobile.headerImage;
    }

    // Keywords
    const baseKeywords = [
      `${mobile.brand} ${mobile.model}`,
      `${mobile.model} specs`,
      `${mobile.model} price`,
      ...(hasReviews ? [`${mobile.model} review`] : []),
      `${mobile.brand} phones ${currentYear}`,
      'smartphone specifications'
    ];
    const dbTags = mobile.tags || [];
    const keywords = [...baseKeywords, ...dbTags].slice(0, 10).join(', ');

    return {
      title,
      description,
      keywords,
      alternates: {
        canonical: canonicalUrl
      },
      openGraph: {
        title,
        description,
        url: canonicalUrl,
        siteName: 'DeviceDecode',
        images: [{
          url: ogImage,
          width: 1200,
          height: 630,
          alt: `${mobile.brand} ${mobile.model} specifications`
        }],
        type: 'website',
        locale: 'en_US'
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: [ogImage],
        creator: '@DeviceDecode',
        site: '@DeviceDecode'
      },
      robots: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
        googleBot: {
          index: true,
          follow: true,
          'max-video-preview': -1,
          'max-image-preview': 'large',
          'max-snippet': -1
        }
      }
    };
  } catch (error) {
    console.error('Metadata generation error:', error);
    return {
      title: 'Mobile Specs | DeviceDecode',
      robots: { index: false }
    };
  }
}

// Generate static params for popular phones
export async function generateStaticParams() {
  try {
    const baseUrl = getServerApiBaseUrl(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.devicedecode.com');
    const response = await fetch(`${baseUrl}/ClientApi/openapi/mobileslist?limit=200&sort=popular`, {
      next: { revalidate: 86400 }
    });

    const data = await response.json();
    if (!data.success) return [];

    return data.data.map((mobile) => ({
      slug: mobile.slug
    }));
  } catch (error) {
    console.error('generateStaticParams error:', error);
    return [];
  }
}

// Page component
export default async function MobilePage({ params }) {
  const resolvedParams = await params;
  const slug = resolvedParams.slug;
  const mobile = await getMobileData(slug);

  if (!mobile) {
    notFound();
  }

  const siteUrl = 'https://www.devicedecode.com';
  const canonicalUrl = `${siteUrl}/mobiles/${slug}`;
  const schemaImage = `${siteUrl}/api/mobile-image/${encodeURIComponent(slug)}`;
  const name = `${mobile.brand} ${mobile.model}`;
  const description = mobile.metaDescription || `${name} full specifications and detailed mobile phone information.`;
  const verifiedRating = getVerifiedRating(mobile);
  const specificationProperties = getSpecificationProperties(mobile.sections, mobile.ramStorage);
  const mainEntity = verifiedRating ? {
    '@type': 'Product',
    '@id': `${canonicalUrl}#product`,
    url: canonicalUrl,
    mainEntityOfPage: { '@id': `${canonicalUrl}#webpage` },
    name: `${mobile.brand} ${mobile.model}`,
    image: [schemaImage],
    description,
    brand: { '@type': 'Brand', name: mobile.brand },
    category: 'Mobile Phone',
    model: mobile.model,
    ...(specificationProperties.length
      ? { additionalProperty: specificationProperties }
      : {}),
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: verifiedRating.ratingValue,
      bestRating: 5,
      worstRating: 1,
      reviewCount: verifiedRating.reviewCount,
    },
  } : {
    // A specifications page with no real offer or review must not claim
    // Product rich-result eligibility. The visible phone data remains fully
    // indexable and machine-readable as the subject of this WebPage.
    '@type': 'Thing',
    '@id': `${canonicalUrl}#device`,
    name,
    image: schemaImage,
    description,
    url: canonicalUrl,
    identifier: slug,
  };

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name,
        description,
        primaryImageOfPage: {
          '@type': 'ImageObject',
          url: schemaImage,
        },
        about: { '@id': mainEntity['@id'] },
        breadcrumb: { '@id': `${canonicalUrl}#breadcrumb` },
        datePublished: mobile.createdAt,
        dateModified: mobile.updatedAt || mobile.createdAt,
        isPartOf: {
          '@type': 'WebSite',
          '@id': `${siteUrl}/#website`,
          name: 'DeviceDecode',
          url: `${siteUrl}/`,
        },
      },
      mainEntity,
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${siteUrl}/` },
          { '@type': 'ListItem', position: 2, name: 'Mobiles', item: `${siteUrl}/mobiles` },
          { '@type': 'ListItem', position: 3, name: `${mobile.brand} ${mobile.model}`, item: canonicalUrl },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />
      <MobileDetailClient slug={slug} initialMobileData={mobile} />
    </>
  );
}
