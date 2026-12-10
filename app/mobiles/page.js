import { Suspense } from 'react';
import MobileListClient from './MobileListClient';
import { getServerApiBaseUrl } from '@/lib/serverApiUrl';

function getPage(value) {
  const page = Number(value);
  return Number.isSafeInteger(page) && page > 0 ? page : 1;
}

// Server-side data fetching for SEO and fast initial load
async function getMobilesData(searchParams) {
  const baseUrl = getServerApiBaseUrl(process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.NODE_ENV === 'production'
      ? 'https://www.devicedecode.com'
      : 'http://localhost:3000'));

  try {
    const params = new URLSearchParams();
    params.set('page', String(getPage(searchParams?.page)));
    params.set('limit', '12');
    params.set('sort', searchParams?.sort || 'latest');

    if (searchParams?.brand) params.set('brand', searchParams.brand);
    if (searchParams?.ram) params.set('ram', searchParams.ram);
    if (searchParams?.storage) params.set('storage', searchParams.storage);
    if (searchParams?.year) params.set('year', searchParams.year);
    if (searchParams?.priceRange) params.set('priceRange', searchParams.priceRange);
    if (searchParams?.releaseStatus) params.set('releaseStatus', searchParams.releaseStatus);
    if (searchParams?.search) params.set('search', searchParams.search);

    const [mobilesRes, brandsRes] = await Promise.all([
      fetch(`${baseUrl}/ClientApi/openapi/mobileslist?${params.toString()}`, {
        next: { revalidate: 3600 },
        headers: { 'Accept': 'application/json' }
      }),
      fetch(`${baseUrl}/ClientApi/openapi/getcat_menu?type=mobile`, {
        next: { revalidate: 3600 },
        headers: { 'Accept': 'application/json' }
      })
    ]);

    if (!mobilesRes.ok || !brandsRes.ok) {
      throw new Error(`Mobile list API error: ${mobilesRes.status}, ${brandsRes.status}`);
    }

    const [mobilesData, brandsData] = await Promise.all([
      mobilesRes.json(),
      brandsRes.json()
    ]);

    return {
      mobiles: mobilesData.success
        ? mobilesData.data.map((mobile) => ({
            ...mobile,
            headerImage:
              typeof mobile.headerImage === 'string' &&
              mobile.headerImage.startsWith('data:image/')
                ? `/api/mobile-image/${encodeURIComponent(mobile.slug)}`
                : mobile.headerImage,
          }))
        : [],
      brands: brandsData.success ? brandsData.data : [],
      pagination: mobilesData.pagination || { totalItems: 0 }
    };
  } catch (error) {
    console.error('Error fetching mobiles data:', error);
    throw error;
  }
}

// SEO Metadata
export async function generateMetadata({ searchParams }) {
  const params = await searchParams;
  const currentYear = new Date().getFullYear();
  const brand = params?.brand;
  const baseUrl = 'https://www.devicedecode.com';
  const page = Number(params?.page || '1');

  const hasSearch = Boolean(params?.search);
  const hasNonIndexFilters = Boolean(
    params?.ram ||
    params?.storage ||
    params?.year ||
    params?.priceRange ||
    params?.releaseStatus ||
    (params?.sort && params.sort !== 'latest') ||
    page > 1
  );
  const shouldIndex = !hasSearch && !hasNonIndexFilters;

  const title = brand
    ? `${brand} Phones ${currentYear} - Specs, Prices & Reviews`
    : `Mobile Phones ${currentYear} - Specs, Prices & Reviews`;

  const description = brand
    ? `Browse all ${brand} smartphones with full specifications, prices, and user reviews. Compare ${brand} phones released in ${currentYear}.`
    : `Explore ${currentYear}'s latest mobile phones with detailed specifications, prices, and reviews. Compare smartphones from Samsung, Apple, Xiaomi, and more.`;

  return {
    title,
    description,
    keywords: `mobile phones ${currentYear}, smartphone specs, phone prices, ${brand || 'Samsung, Apple, Xiaomi'}, phone reviews, compare phones`,
    alternates: {
      canonical: shouldIndex && brand ? `${baseUrl}/mobiles?brand=${brand}` : `${baseUrl}/mobiles`
    },
    openGraph: {
      title,
      description,
      url: `${baseUrl}/mobiles`,
      siteName: 'DeviceDecode',
      type: 'website',
      images: [{ url: `${baseUrl}/images/og-mobiles.jpg`, width: 1200, height: 630 }]
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description
    },
    robots: {
      index: shouldIndex,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      googleBot: {
        index: shouldIndex,
        follow: true,
      }
    }
  };
}

// Loading skeleton component
function LoadingSkeleton() {
  return (
    <div className="container mx-auto px-4 py-6 max-w-7xl">
      <div className="animate-pulse">
        <div className="h-8 bg-gray-200 rounded w-64 mb-4" />
        <div className="h-4 bg-gray-100 rounded w-48 mb-6" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="bg-white rounded-xl p-3 border border-gray-100">
              <div className="bg-gray-100 aspect-[3/4] rounded-lg mb-3" />
              <div className="bg-gray-100 h-3 rounded w-3/4 mb-2" />
              <div className="bg-gray-100 h-3 rounded w-1/2" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default async function MobilesPage({ searchParams }) {
  const params = await searchParams;
  const initialData = await getMobilesData(params);
  const currentPage = getPage(params?.page);
  const totalPages = Math.ceil((initialData.pagination?.totalItems || 0) / 12);
  const pageUrl = (page) => {
    const query = new URLSearchParams();
    for (const key of ['brand', 'ram', 'storage', 'year', 'priceRange', 'releaseStatus', 'search', 'sort']) {
      if (typeof params?.[key] === 'string' && params[key]) query.set(key, params[key]);
    }
    if (page > 1) query.set('page', String(page));
    const suffix = query.toString();
    return `/mobiles${suffix ? `?${suffix}` : ''}`;
  };
  const currentYear = new Date().getFullYear();
  const baseUrl = 'https://www.devicedecode.com';

  // JSON-LD Schema for SEO
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${baseUrl}/mobiles#webpage`,
        "url": `${baseUrl}/mobiles`,
        "name": `Mobile Phones ${currentYear} - DeviceDecode`,
        "description": `Browse and compare the latest mobile phones of ${currentYear} with full specifications and prices.`,
        "isPartOf": { "@id": `${baseUrl}#website` },
        "breadcrumb": { "@id": `${baseUrl}/mobiles#breadcrumb` }
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${baseUrl}/mobiles#breadcrumb`,
        "itemListElement": [
          { "@type": "ListItem", "position": 1, "name": "Home", "item": baseUrl },
          { "@type": "ListItem", "position": 2, "name": "Mobile Phones", "item": `${baseUrl}/mobiles` }
        ]
      },
      {
        "@type": "ItemList",
        "@id": `${baseUrl}/mobiles#itemlist`,
        "name": "Mobile Phone List",
        "numberOfItems": initialData.pagination?.totalItems || 0,
        "itemListElement": initialData.mobiles.slice(0, 10).map((m, i) => ({
          "@type": "ListItem",
          "position": i + 1,
          "url": `${baseUrl}/mobiles/${m.slug}`,
          "name": `${m.brand} ${m.model}`
        }))
      }
    ]
  };

  return (
    <>
      {/* JSON-LD Schema */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Suspense fallback={<LoadingSkeleton />}>
        <MobileListClient
          initialMobiles={initialData.mobiles}
          initialBrands={initialData.brands}
          initialPagination={initialData.pagination}
          initialPage={currentPage}
          initialParams={params}
        />
      </Suspense>
      {totalPages > 1 && (
        <nav className="flex flex-wrap justify-center gap-4 py-6 text-sm font-semibold text-blue-700" aria-label="Mobile phone pages">
          {currentPage > 1 && <a href={pageUrl(currentPage - 1)}>Previous page</a>}
          {currentPage < totalPages && <a href={pageUrl(currentPage + 1)}>Next page</a>}
          {currentPage !== totalPages && <a href={pageUrl(totalPages)}>Last page ({totalPages})</a>}
        </nav>
      )}
    </>
  );
}
