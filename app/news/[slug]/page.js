import NewsViewClient from './NewsViewClient';
import { notFound } from 'next/navigation';
import { getServerApiBaseUrl } from '@/lib/serverApiUrl';

// Cache for 24 hours — ISR only rewrites once per day per page
export const revalidate = 300;
export const dynamic = 'force-static';
export const dynamicParams = true;

// --- ROBUST IMAGE HELPER ---
const getOptimizedImageUrl = (baseUrl, slug, imageField) => {
  if (!imageField) return `${baseUrl}/images/placeholder-news.jpg`;
  
  // Base64 -> Relative API Path
  if (imageField.startsWith('data:image/')) {
    return `/api/news-image/${slug}`;
  }
  
  if (imageField.startsWith('http')) return imageField;
  
  // Relative Path
  return `${baseUrl}${imageField.startsWith('/') ? '' : '/'}${imageField}`;
};

// --- DATA FETCHER ---
async function getNewsData(slug) {
  const BASE_URL = getServerApiBaseUrl(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.devicedecode.com');
  const res = await fetch(`${BASE_URL}/ClientApi/openapi/news/${slug}`, {
    next: { revalidate: 300, tags: ['news', `news:${slug}`] }
  });

  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`News API error: ${res.status}`);
  return await res.json();
}

// --- METADATA GENERATOR ---
export async function generateMetadata({ params }) {
  const { slug } = await params;
  const data = await getNewsData(slug);

  if (!data || !data.news) {
    return { title: 'Article Not Found', robots: { index: false } };
  }

  const { news } = data;
  const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.devicedecode.com';
  const canonicalUrl = `${BASE_URL}/news/${slug}`;
  
  const relativeImg = getOptimizedImageUrl('', slug, news.headerImage || news.image);
  const absoluteImageUrl = relativeImg.startsWith('http') ? relativeImg : `${BASE_URL}${relativeImg}`;

  const description = String(
    news.metaDescription || news.excerpt || news.content || news.title
  )
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);

  return {
    title: String(news.seoTitle || news.title)
      .replace(/\s*[|–—-]\s*DeviceDecode\s*$/i, '')
      .trim(),
    description: description,
    alternates: { canonical: canonicalUrl },
    authors: [{ name: 'DeviceDecode', url: BASE_URL }],
    category: news.categoryName || 'Technology',
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-image-preview': 'large',
        'max-snippet': -1,
        'max-video-preview': -1,
      },
    },
    keywords: news.tags,
    openGraph: {
      title: news.title,
      description: description,
      url: canonicalUrl,
      images: [{ url: absoluteImageUrl, width: 1200, height: 630, alt: news.title }],
      type: 'article',
      siteName: 'DeviceDecode',
      locale: 'en_US',
      publishedTime: news.createdAt,
      modifiedTime: news.updatedAt || news.createdAt,
      section: news.categoryName || 'Technology',
      tags: news.tags,
    },
    twitter: {
        card: 'summary_large_image',
        title: news.title,
        description: description,
        images: [absoluteImageUrl],
    },
    other: {}
  };
}

// --- MAIN PAGE COMPONENT ---
export default async function NewsPage({ params }) {
  const { slug } = await params;
  const data = await getNewsData(slug);

  if (!data || !data.news) return notFound();

  // Fix image for client data
  const clientImage = getOptimizedImageUrl('', slug, data.news.headerImage || data.news.image);
  data.news.headerImage = clientImage;

  const BASE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.devicedecode.com';
  const canonicalUrl = `${BASE_URL}/news/${slug}`;
  const absoluteImageUrl = clientImage.startsWith('http') ? clientImage : `${BASE_URL}${clientImage}`;
  const description = String(
    data.news.metaDescription || data.news.excerpt || data.news.content || data.news.title
  )
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);

  const newsSchema = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    "headline": data.news.seoTitle || data.news.title,
    "image": [absoluteImageUrl],
    "datePublished": data.news.createdAt,
    "dateModified": data.news.updatedAt,
    "mainEntityOfPage": { "@type": "WebPage", "@id": canonicalUrl },
    "url": canonicalUrl,
    "author": { "@type": "Organization", "name": "DeviceDecode", "url": BASE_URL },
    "publisher": {
      "@type": "Organization",
      "name": "DeviceDecode",
      "logo": { "@type": "ImageObject", "url": `${BASE_URL}/android-chrome-512x512.png` }
    },
    "description": description,
    "inLanguage": "en",
    "isAccessibleForFree": true
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(newsSchema).replace(/</g, '\\u003c') }} />
      <NewsViewClient slug={slug} initialData={data} />
    </>
  );
}
