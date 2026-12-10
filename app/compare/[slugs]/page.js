import ComparisonPage from './ComparisonPage';
import { redirect } from 'next/navigation';
import { getServerApiBaseUrl } from '@/lib/serverApiUrl';

// --- SEO CONFIGURATION ---
// Canonicals must always point to the public domain, including local previews.
const BASE_URL = 'https://www.devicedecode.com';
const API_URL = getServerApiBaseUrl(process.env.NEXT_PUBLIC_API_URL || 'https://www.devicedecode.com');

const COMPARISON_KEYWORDS = [
  'compare mobile phones',
  'phone comparison',
  'smartphone comparison',
  'phone size comparison',
  'compare phone specs',
];

const parseCompareSlugs = (rawSlugs) => {
  if (!rawSlugs) return [];
  return [...new Set(
    rawSlugs
      .split(/(?:-vs-|,)+/)
      .map((slug) => slug.trim().toLowerCase())
      .filter((slug) => slug && slug !== 'mobiles' && slug.length > 2)
  )];
};

// 1. Helper: Format Slug for SEO Titles
const formatDeviceName = (slug) => {
  if (!slug) return '';
  const specializedTerms = {
    'iphone': 'iPhone', 'ios': 'iOS', '5g': '5G', '4g': '4G',
    'samsung': 'Samsung', 'xiaomi': 'Xiaomi', 'oneplus': 'OnePlus',
    'fe': 'FE', 'se': 'SE', 'pro': 'Pro', 'max': 'Max', 'ultra': 'Ultra', 'plus': 'Plus'
  };
  return slug.split('-').map(word => {
    const lower = word.toLowerCase();
    return specializedTerms[lower] || (word.charAt(0).toUpperCase() + word.slice(1));
  }).join(' ');
};

// 2. Server-Side Data Fetching
async function getComparisonData(slugs) {
  const uniqueSlugs = [...new Set(slugs)];
  const validSlugs = uniqueSlugs.filter(s => s && s !== 'mobiles' && s.length > 2);
  
  if (validSlugs.length === 0) return [];

  try {
    const mobilePromises = validSlugs.map(async (slug) => {
      try {
        const [mRes, rRes] = await Promise.all([
          fetch(`${API_URL}/ClientApi/openapi/mobiles/${slug}`, { next: { revalidate: 3600 } }).then(r => r.json()),
          fetch(`${API_URL}/ClientApi/openapi/reviews?mobileSlug=${slug}`, { next: { revalidate: 3600 } }).then(r => r.json())
        ]);

        if (mRes.data) {
          return { 
            ...mRes.data,
            // Keep base64 blobs out of the server-rendered comparison payload.
            // The existing image endpoint serves the same image with caching.
            headerImage:
              typeof mRes.data.headerImage === 'string' &&
              mRes.data.headerImage.startsWith('data:image/')
                ? `/api/mobile-image/${encodeURIComponent(slug)}`
                : mRes.data.headerImage,
            reviews: rRes.success ? { averageRatings: rRes.averageRatings, reviews: rRes.reviews } : null 
          };
        }
        return null;
      } catch (innerErr) {
        console.error(`Failed to fetch ${slug}:`, innerErr);
        return null;
      }
    });

    const results = await Promise.all(mobilePromises);
    return results.filter(Boolean);
  } catch (error) {
    console.error("Server Fetch Error:", error);
    return [];
  }
}

// 3. Structured Data
// Comparison pages are informational pages, not product sales pages.
// Use one server-rendered WebPage + ItemList graph and avoid Product rich-result
// markup here. Product markup requires real offers, reviews, or aggregate
// ratings and was being duplicated by the client component and HTML microdata.
const generateStructuredData = (mobiles) => {
  if (!mobiles || mobiles.length < 2) return null;

  const deviceNames = mobiles.map((m) => `${m.brand} ${m.model}`);
  const canonicalSlugs = mobiles.map((m) => m.slug).filter(Boolean).sort();
  const canonicalUrl = `${BASE_URL}/compare/${canonicalSlugs.join('-vs-')}`;
  const comparisonName = `${deviceNames.join(' vs ')} Comparison`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        '@id': `${canonicalUrl}#webpage`,
        url: canonicalUrl,
        name: comparisonName,
        description: `Detailed side-by-side comparison of ${deviceNames.join(', ')} specifications, dimensions, display, camera, battery, and hardware.`,
        mainEntity: {
          '@id': `${canonicalUrl}#comparison-list`,
        },
        breadcrumb: {
          '@id': `${canonicalUrl}#breadcrumb`,
        },
      },
      {
        '@type': 'ItemList',
        '@id': `${canonicalUrl}#comparison-list`,
        name: comparisonName,
        numberOfItems: mobiles.length,
        itemListOrder: 'https://schema.org/ItemListUnordered',
        itemListElement: mobiles.map((mobile, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: `${mobile.brand} ${mobile.model}`,
          url: `${BASE_URL}/mobiles/${mobile.slug}`,
        })),
      },
      {
        '@type': 'BreadcrumbList',
        '@id': `${canonicalUrl}#breadcrumb`,
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'Home',
            item: `${BASE_URL}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: 'Compare Mobile Phones',
            item: `${BASE_URL}/compare/mobiles`,
          },
          {
            '@type': 'ListItem',
            position: 3,
            name: comparisonName,
            item: canonicalUrl,
          },
        ],
      },
    ],
  };
};

// 4. Metadata Generator (SEO POWERED)
export async function generateMetadata(props) {
  const params = await props.params;
  const rawSlugs = params?.slugs ? decodeURIComponent(params.slugs.toString()) : '';
  const validSlugs = parseCompareSlugs(rawSlugs);
  const canonicalSlugs = [...validSlugs].sort();

  let title, description;
  const isMobilesLanding = rawSlugs.trim().toLowerCase() === 'mobiles';
  const shouldIndex = canonicalSlugs.length >= 2 || isMobilesLanding;
  const canonicalPath = canonicalSlugs.length ? `/compare/${canonicalSlugs.join('-vs-')}` : '/compare/mobiles';
  const canonicalUrl = `${BASE_URL}${canonicalPath}`;
  const currentYear = new Date().getFullYear();
  const keywordString = COMPARISON_KEYWORDS.join(', ');

  if (canonicalSlugs.length >= 2) {
    const formattedNames = canonicalSlugs.map(formatDeviceName);
    const sharedBrand = formattedNames[0].split(' ')[0];
    const names = formattedNames
      .map((name, index) =>
        index > 0 && name.startsWith(`${sharedBrand} `)
          ? name.slice(sharedBrand.length + 1)
          : name
      )
      .join(' vs ');
    title = `${names} Comparison`;
    description = `Compare ${names} side by side: dimensions, display, cameras, performance, battery and key specifications for ${currentYear}.`;
  } else if (canonicalSlugs.length === 1) {
    const name = formatDeviceName(canonicalSlugs[0]);
    title = `Compare ${name} Size & Specs – Price & Alternatives (${currentYear})`;
    description = `Compare ${name} dimensions and phone size with other smartphones. Full mobile phone size comparison, specs, and price comparison tool.`;
  } else {
    title = `Compare Mobile Phones Side by Side (${currentYear})`;
    description = `Compare up to five mobile phones side by side. Review available dimensions, display, camera, battery and hardware specifications on DeviceDecode.`;
  }

  return {
    title,
    description,
    keywords: keywordString,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      type: 'website',
      siteName: 'DeviceDecode',
      images: [{
        url: `${BASE_URL}/images/mobilecom.webp`,
        width: 1200,
        height: 630,
        alt: 'Compare mobile phones side by side on DeviceDecode',
      }]
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [`${BASE_URL}/images/mobilecom.webp`],
    },
    robots: {
      index: shouldIndex,
      follow: true,
      googleBot: {
        index: shouldIndex,
        follow: true,
      },
    },
  };
}

// 5. MAIN SERVER COMPONENT
export default async function Page(props) {
  const params = await props.params;
  const rawSlugs = params?.slugs ? decodeURIComponent(params.slugs.toString()) : '';
  const normalizedRawSlugs = rawSlugs.trim().toLowerCase();
  const isMobilesLanding = normalizedRawSlugs === 'mobiles';
  const validSlugs = parseCompareSlugs(rawSlugs);
  const canonicalSlugs = [...validSlugs].sort();
  const canonicalJoined = canonicalSlugs.join('-vs-');

  // Keep /compare/mobiles renderable; only redirect malformed empty compare slugs.
  if (canonicalSlugs.length === 0 && !isMobilesLanding) {
    redirect('/compare/mobiles');
  }

  // Consolidate legacy and duplicate compare URL formats into one canonical path.
  if (canonicalSlugs.length > 0 && rawSlugs !== canonicalJoined) {
    redirect(`/compare/${canonicalJoined}`);
  }

  const initialData = await getComparisonData(canonicalSlugs);
  const structuredData = isMobilesLanding
    ? {
        '@context': 'https://schema.org',
        '@graph': [
          {
            '@type': 'WebPage',
            '@id': `${BASE_URL}/compare/mobiles#webpage`,
            url: `${BASE_URL}/compare/mobiles`,
            name: 'Compare Mobile Phones Side by Side',
            description: 'Compare smartphone dimensions, displays, cameras, performance, batteries and specifications side by side.',
            breadcrumb: { '@id': `${BASE_URL}/compare/mobiles#breadcrumb` },
          },
          {
            '@type': 'BreadcrumbList',
            '@id': `${BASE_URL}/compare/mobiles#breadcrumb`,
            itemListElement: [
              { '@type': 'ListItem', position: 1, name: 'Home', item: `${BASE_URL}/` },
              { '@type': 'ListItem', position: 2, name: 'Compare Mobile Phones', item: `${BASE_URL}/compare/mobiles` },
            ],
          },
          {
            '@type': 'FAQPage',
            mainEntity: [
              {
                '@type': 'Question',
                name: 'How do I compare mobile phones?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'Select Start Comparing Phones, search for a smartphone, and add up to five devices to compare their specifications side by side.',
                },
              },
              {
                '@type': 'Question',
                name: 'Can I compare phone sizes and dimensions?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'The comparison shows height, width, thickness and weight when those details are available for the selected phones.',
                },
              },
              {
                '@type': 'Question',
                name: 'Is the phone comparison tool free?',
                acceptedAnswer: {
                  '@type': 'Answer',
                  text: 'Yes. The DeviceDecode phone comparison tool is free and does not require registration.',
                },
              },
            ],
          },
        ],
      }
    : generateStructuredData(initialData);

  return (
    <>
      {structuredData && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      )}
      <ComparisonPage initialMobiles={initialData} />
    </>
  );
}
