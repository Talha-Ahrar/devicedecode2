import ArticleViewClient from './ArticleViewClient';
import { notFound } from 'next/navigation';
import { getServerApiBaseUrl } from '@/lib/serverApiUrl';

// Keep indexed article URLs fast while allowing newly-published and edited
// content to appear without waiting for a new deployment.
export const revalidate = 300;
export const dynamic = 'force-static';
export const dynamicParams = true;

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://www.devicedecode.com'
).replace(/\/$/, '');

const PLACEHOLDER_IMAGE = '/images/placeholder-article.jpg';

const cleanText = (value = '') =>
  String(value)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const getDescription = (article) => {
  for (const value of [article.metaDescription, article.excerpt, article.content]) {
    const text = cleanText(value);
    if (text.length <= 160 && /[.!?]$/.test(text)) return text;
    const sentence = text.match(/^(.{1,160}?[.!?])(?:\s|$)/);
    if (sentence) return sentence[1];
  }
  return `Read ${cleanText(article.title || 'this technology article')} on DeviceDecode for technology news and insights.`;
};

const toAbsoluteUrl = (value) => {
  if (!value) return `${SITE_URL}${PLACEHOLDER_IMAGE}`;
  if (/^https?:\/\//i.test(value)) return value;
  return `${SITE_URL}${value.startsWith('/') ? value : `/${value}`}`;
};

const getOptimizedImageUrl = (slug, imageField) => {
  if (!imageField) return PLACEHOLDER_IMAGE;

  if (imageField.startsWith('data:image/')) {
    return `/api/article-image/${encodeURIComponent(slug)}`;
  }

  if (/^https?:\/\//i.test(imageField)) return imageField;
  return imageField.startsWith('/') ? imageField : `/${imageField}`;
};

const getArticle = async (slug) => {
  const res = await fetch(
    `${getServerApiBaseUrl(SITE_URL)}/ClientApi/openapi/articles/${encodeURIComponent(slug)}`,
    {
      headers: { Accept: 'application/json' },
      next: {
        revalidate: 300,
        tags: ['articles', `article:${slug}`],
      },
    }
  );

  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Article API error: ${res.status}`);

  const data = await res.json();
  if (!data?.article) return null;

  return {
    article: data.article,
    relatedArticles: Array.isArray(data.relatedArticles)
      ? data.relatedArticles
      : [],
  };
};

export async function generateStaticParams() {
  try {
    const res = await fetch(
      `${getServerApiBaseUrl(SITE_URL)}/ClientApi/openapi/articles?limit=100`,
      {
        headers: { Accept: 'application/json' },
        next: { revalidate: 300, tags: ['articles'] },
      }
    );

    if (!res.ok) return [];

    const data = await res.json();
    const articles = Array.isArray(data)
      ? data
      : Array.isArray(data?.articles)
        ? data.articles
        : Array.isArray(data?.data)
          ? data.data
          : [];

    return articles
      .filter((article) => article?.slug)
      .map((article) => ({ slug: article.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({ params }) {
  const { slug } = await params;

  try {
    const result = await getArticle(slug);

    if (!result?.article) {
      return {
        title: 'Article Not Found | DeviceDecode',
        robots: { index: false, follow: false },
      };
    }

    const { article } = result;
    const canonicalUrl = `${SITE_URL}/articles/${encodeURIComponent(slug)}`;
    const imagePath = getOptimizedImageUrl(
      slug,
      article.headerImage || article.image
    );
    const imageUrl = toAbsoluteUrl(imagePath);

    const rawTitle = cleanText(article.seoTitle || article.title || 'Tech Article');
    const title = rawTitle
      .replace(/\s*[|–—-]\s*DeviceDecode\s*$/i, '')
      .trim();

    const description = getDescription(article);

    return {
      title,
      description,
      authors: [{ name: 'DeviceDecode', url: SITE_URL }],
      category: article.categoryName || 'Technology',
      alternates: {
        canonical: canonicalUrl,
      },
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
      // Google ignores meta-keywords, but other consumers may still read them.
      keywords: Array.isArray(article.tags) ? article.tags : undefined,
      openGraph: {
        type: 'article',
        locale: 'en_US',
        url: canonicalUrl,
        siteName: 'DeviceDecode',
        title: cleanText(article.title || rawTitle),
        description,
        publishedTime: article.createdAt || undefined,
        modifiedTime: article.updatedAt || article.createdAt || undefined,
        section: article.categoryName || 'Technology',
        tags: Array.isArray(article.tags) ? article.tags : undefined,
        images: [
          {
            url: imageUrl,
            width: 1200,
            height: 630,
            alt: cleanText(article.title || 'DeviceDecode article image'),
          },
        ],
      },
      twitter: {
        card: 'summary_large_image',
        title: cleanText(article.title || rawTitle),
        description,
        images: [imageUrl],
      },
    };
  } catch {
    return {
      title: 'DeviceDecode',
      description: 'Mobile specifications, comparisons, reviews, and technology news.',
      robots: { index: true, follow: true },
    };
  }
}

export default async function ArticlePage({ params }) {
  const { slug } = await params;
  const result = await getArticle(slug);
  if (!result?.article) notFound();

  try {
    const { article, relatedArticles } = result;

    const headerImage = getOptimizedImageUrl(
      slug,
      article.headerImage || article.image
    );

    const normalizedArticle = {
      ...article,
      headerImage,
    };

    const canonicalUrl = `${SITE_URL}/articles/${encodeURIComponent(slug)}`;
    const schemaImage = toAbsoluteUrl(headerImage);
    const description = getDescription(article);

    const jsonLd = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      '@id': `${canonicalUrl}#article`,
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': canonicalUrl,
      },
      url: canonicalUrl,
      headline: cleanText(article.seoTitle || article.title),
      description,
      image: [schemaImage],
      datePublished: article.createdAt,
      dateModified: article.updatedAt || article.createdAt,
      articleSection: article.categoryName || 'Technology',
      keywords: Array.isArray(article.tags) ? article.tags.join(', ') : undefined,
      inLanguage: 'en',
      isAccessibleForFree: true,
      author: [
        {
          '@type': 'Organization',
          name: 'DeviceDecode',
          url: SITE_URL,
        },
      ],
      publisher: {
        '@type': 'Organization',
        name: 'DeviceDecode',
        url: SITE_URL,
        logo: {
          '@type': 'ImageObject',
          url: `${SITE_URL}/android-chrome-512x512.png`,
          width: 512,
          height: 512,
        },
      },
    };

    const safeJsonLd = JSON.stringify(jsonLd).replace(/</g, '\\u003c');

    return (
      <>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd }}
        />

        <main id="main-content" className="min-w-0">
          <ArticleViewClient
            slug={slug}
            initialArticle={normalizedArticle}
            initialRelatedArticles={relatedArticles}
          />

        </main>
      </>
    );
  } catch {
    notFound();
  }
}
