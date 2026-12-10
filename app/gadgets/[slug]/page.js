import GadgetViewClient from './GadgetViewClient';
import { notFound } from 'next/navigation';
import { getServerApiBaseUrl } from '@/lib/serverApiUrl';

// 💰 LOW COST: Cache statically for 24 hours. Minimal serverless bills.
export const revalidate = 300; 
export const dynamic = 'force-static';

const getOptimizedImageUrl = (baseUrl, slug, imageField) => {
  if (!imageField) return `${baseUrl}/images/placeholder-gadget.jpg`;
  if (imageField.startsWith('data:image/')) return `/api/gadget-image/${slug}`;
  if (imageField.startsWith('http')) return imageField;
  return `${baseUrl}${imageField.startsWith('/') ? '' : '/'}${imageField}`;
};

async function getGadgetData(slug) {
  const baseUrl = getServerApiBaseUrl(process.env.NEXT_PUBLIC_SITE_URL || 'https://www.devicedecode.com');
  const res = await fetch(`${baseUrl}/ClientApi/openapi/gadgets/${slug}`, {
    next: { revalidate: 300, tags: ['gadgets', `gadget:${slug}`] }
  });

  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Gadget API error: ${res.status}`);
  return await res.json();
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const data = await getGadgetData(slug);
  if (!data || !data.gadget) {
    return { title: 'Gadget Not Found', robots: { index: false, follow: false } };
  }

  const gadget = data.gadget;
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.devicedecode.com';
  const canonicalUrl = `${baseUrl}/gadgets/${slug}`;
  const relativeImg = getOptimizedImageUrl('', slug, gadget.headerImage);
  const absoluteImageUrl = relativeImg.startsWith('http') ? relativeImg : `${baseUrl}${relativeImg}`;
  const description = String(
    gadget.metaDescription || gadget.excerpt || gadget.content || gadget.title
  )
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);

  return {
    title: String(gadget.seoTitle || gadget.title)
      .replace(/\s*[|–—-]\s*DeviceDecode\s*$/i, '')
      .trim(),
    description: description,
    alternates: { canonical: canonicalUrl },
    authors: [{ name: 'DeviceDecode', url: baseUrl }],
    category: gadget.categoryName || 'Technology',
    keywords: gadget.tags,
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
    openGraph: {
      title: gadget.title,
      description: description,
      url: canonicalUrl,
      images: [{ url: absoluteImageUrl, width: 1200, height: 630 }],
      type: 'article',
      siteName: 'DeviceDecode',
      locale: 'en_US',
      publishedTime: gadget.createdAt,
      modifiedTime: gadget.updatedAt || gadget.createdAt,
      section: gadget.categoryName || 'Technology',
      tags: gadget.tags,
    },
    twitter: {
      card: 'summary_large_image',
      title: gadget.title,
      description: description,
      images: [absoluteImageUrl],
    },
  };
}

export default async function GadgetPage({ params }) {
  const { slug } = await params;
  const data = await getGadgetData(slug);

  if (!data || !data.gadget) return notFound();

  const gadget = data.gadget;
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.devicedecode.com';
  const clientImage = getOptimizedImageUrl('', slug, gadget.headerImage);
  const schemaImage = clientImage.startsWith('http') ? clientImage : `${baseUrl}${clientImage}`;
  const canonicalUrl = `${baseUrl}/gadgets/${slug}`;
  const description = String(
    gadget.metaDescription || gadget.excerpt || gadget.content || gadget.title
  )
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);
  
  // Update data object for client
  data.gadget.headerImage = clientImage;

  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "TechArticle",
    "@id": `${canonicalUrl}#article`,
    "url": canonicalUrl,
    "mainEntityOfPage": { "@type": "WebPage", "@id": canonicalUrl },
    "headline": gadget.title,
    "image": [schemaImage],
    "datePublished": gadget.createdAt,
    "dateModified": gadget.updatedAt || gadget.createdAt,
    "author": { "@type": "Organization", "name": "DeviceDecode", "url": baseUrl },
    "publisher": {
      "@type": "Organization",
      "name": "DeviceDecode",
      "logo": { "@type": "ImageObject", "url": `${baseUrl}/android-chrome-512x512.png` }
    },
    "description": description,
    "articleSection": gadget.categoryName || "Technology",
    "keywords": Array.isArray(gadget.tags) ? gadget.tags.join(', ') : undefined,
    "inLanguage": "en",
    "isAccessibleForFree": true
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema).replace(/</g, '\\u003c') }}
      />
      <GadgetViewClient slug={slug} initialData={data} />
    </>
  );
}
