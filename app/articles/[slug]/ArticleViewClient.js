'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Calendar,
  ChevronRight,
  Clock,
  Flame,
  Layers,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import CommentSection from '@/components/CommentSection';
import { useAuth } from '@/components/client/AuthContext';
import AdUnit from '@/components/AdUnit';
import { formatPublishedDate } from '@/lib/dateFormat';

const PLACEHOLDER_IMAGE = '/images/placeholder-article.jpg';

const getValidSrc = (src) => {
  if (!src || src === '' || src.includes('loading.svg')) return PLACEHOLDER_IMAGE;
  return src;
};

// Keep the full article fixed in place and make only wide tables scroll.
const wrapArticleTables = (html = '') => {
  if (
    !html ||
    !/<table\b/i.test(html) ||
    html.includes('article-table-scroll')
  ) {
    return html;
  }

  return html
    .replace(
      /<table\b([^>]*)>/gi,
      '<div class="article-table-scroll" role="region" aria-label="Scrollable article table" tabindex="0"><table$1>'
    )
    .replace(/<\/table>/gi, '</table></div>');
};

// Rich-text editors sometimes save every ordinary space as a non-breaking
// space. That turns whole paragraphs into effectively unbreakable lines on
// mobile. Normalize them before rendering while preserving the saved markup.
const normalizeEditorHtml = (html = '') =>
  String(html)
    .replace(/&nbsp;|&#160;|&#xA0;/gi, ' ')
    .replace(/\u00a0/g, ' ')
    .replace(/(<p\b[^>]*>)\s*(?:<br\s*\/?>)?\s*(<\/p>)/gi, '');

function SidebarCard({ mobile, badge }) {
  if (!mobile?.slug) return null;

  const mobileName = [mobile.brand, mobile.model].filter(Boolean).join(' ');

  return (
    <Link
      href={`/mobiles/${mobile.slug}`}
      className="group flex min-w-0 items-start gap-2 border-b border-gray-100 py-2.5 last:border-0"
    >
      <div className="relative h-10 w-10 flex-shrink-0 overflow-hidden rounded-md bg-gray-50">
        <Image
          src={`/api/mobile-image/${mobile.slug}`}
          alt={mobileName || 'Mobile phone'}
          fill
          sizes="40px"
          className="object-contain p-1"
        />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 flex-wrap items-center gap-1">
          {mobile.brand && (
            <p className="break-words text-[9px] font-semibold uppercase tracking-wide text-indigo-600">
              {mobile.brand}
            </p>
          )}
          {badge && (
            <span className="flex-shrink-0 rounded bg-orange-100 px-1.5 py-0.5 text-[8px] text-orange-700">
              {badge}
            </span>
          )}
        </div>
        <p className="break-words text-xs font-medium leading-snug text-gray-900 group-hover:text-indigo-600">
          {mobile.model || mobileName}
        </p>
      </div>
    </Link>
  );
}

export default function ArticleViewClient({
  slug,
  initialArticle,
  initialRelatedArticles,
}) {
  const article = initialArticle || null;
  const relatedArticles = Array.isArray(initialRelatedArticles)
    ? initialRelatedArticles
    : [];

  const [trends, setTrends] = useState({
    recentlyReleased: [],
    upcomingPhones: [],
    topComparisons: [],
    trendingPhones: [],
  });

  const { user } = useAuth();

  const articleHtml = useMemo(
    () => wrapArticleTables(normalizeEditorHtml(article?.content || '')),
    [article?.content]
  );

  useEffect(() => {
    const controller = new AbortController();

    fetch('/ClientApi/openapi/mobile-trends', {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.success && json?.data) {
          setTrends({
            recentlyReleased: json.data.recentlyReleased || [],
            upcomingPhones: json.data.upcomingPhones || [],
            topComparisons: json.data.topComparisons || [],
            trendingPhones: json.data.trendingPhones || [],
          });
        }
      })
      .catch((error) => {
        if (error?.name !== 'AbortError') {
          // Non-critical sidebar content: fail silently.
        }
      });

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!slug) return;

    const today = new Date().toISOString().slice(0, 10);
    const viewedKey = `va_${slug}`;

    try {
      if (sessionStorage.getItem(viewedKey) === today) return;

      fetch(`/ClientApi/openapi/articles/${slug}?incrementView=true`, {
        method: 'HEAD',
        keepalive: true,
      }).catch(() => {});

      sessionStorage.setItem(viewedKey, today);
    } catch {
      // Storage can be unavailable in privacy mode; article rendering must continue.
    }
  }, [slug]);

  if (!article) return null;

  const publishedDate = formatPublishedDate(article.createdAt);

  return (
    <div className="min-h-screen bg-gray-50">
      <style
        dangerouslySetInnerHTML={{
          __html: `
            .content-body,
            .content-body * {
              box-sizing: border-box;
            }

            .content-body {
              width: 100%;
              max-width: 100%;
              min-width: 0;
              color: #374151;
              font-size: 1rem;
              line-height: 1.8;
              white-space: normal;
              overflow: visible;
              overflow-wrap: anywhere;
              word-break: normal;
            }

            /* Prevent editor-generated fixed widths and nowrap text from clipping. */
            .content-body :where(
              div,
              section,
              article,
              header,
              footer,
              aside,
              main,
              figure,
              figcaption,
              p,
              h1,
              h2,
              h3,
              h4,
              h5,
              h6,
              li,
              blockquote
            ) {
              max-width: 100% !important;
              min-width: 0;
              white-space: normal !important;
              overflow-wrap: anywhere;
            }

            .content-body :where(
              p,
              li,
              h1,
              h2,
              h3,
              h4,
              h5,
              h6,
              a,
              span,
              strong,
              b,
              em,
              i
            ) {
              max-width: 100% !important;
              overflow: visible !important;
              text-overflow: clip !important;
              white-space: normal !important;
              overflow-wrap: anywhere;
            }

            .content-body h1,
            .content-body h2,
            .content-body h3,
            .content-body h4,
            .content-body h5,
            .content-body h6 {
              color: #111827;
              font-weight: 700;
              overflow-wrap: anywhere;
            }

            .content-body h1 {
              margin: 1.9rem 0 0.85rem;
              font-size: 1.75rem;
              line-height: 1.25;
            }

            .content-body h2 {
              margin: 1.75rem 0 0.75rem;
              font-size: 1.5rem;
              line-height: 1.3;
            }

            .content-body h3 {
              margin: 1.4rem 0 0.6rem;
              color: #1f2937;
              font-size: 1.2rem;
              line-height: 1.35;
            }

            .content-body h4,
            .content-body h5,
            .content-body h6 {
              margin: 1.2rem 0 0.5rem;
              color: #1f2937;
              font-size: 1.05rem;
              line-height: 1.4;
            }

            .content-body p {
              margin: 0 0 0.75rem;
            }

            .content-body strong,
            .content-body b {
              color: #1f2937;
              font-weight: 700;
            }

            .content-body a {
              color: #4f46e5;
              font-weight: 600;
              text-decoration: underline;
              text-decoration-thickness: 1px;
              text-underline-offset: 2px;
              overflow-wrap: anywhere;
              word-break: break-word;
            }

            .content-body a:hover {
              color: #3730a3;
            }

            .content-body img {
              display: block;
              max-width: 100% !important;
              height: auto !important;
              margin: 1.25rem auto;
              border-radius: 0.625rem;
            }

            .content-body figure {
              width: 100% !important;
              margin: 1rem 0;
            }

            .content-body figcaption {
              margin-top: 0.5rem;
              color: #6b7280;
              font-size: 0.875rem;
              line-height: 1.5;
              text-align: center;
            }

            .content-body iframe,
            .content-body video,
            .content-body embed,
            .content-body object,
            .content-body svg,
            .content-body canvas {
              display: block;
              width: 100%;
              max-width: 100% !important;
              height: auto;
              margin: 1.25rem auto;
            }

            /* Tailwind reset removes bullets/numbers, so restore real article lists. */
            .content-body ul,
            .content-body ol {
              display: block !important;
              margin: 1rem 0 !important;
              padding-left: 1.6rem !important;
              list-style-position: outside !important;
            }

            .content-body ul {
              list-style-type: disc !important;
            }

            .content-body ol {
              list-style-type: decimal !important;
            }

            .content-body ul ul {
              list-style-type: circle !important;
            }

            .content-body ul ul ul {
              list-style-type: square !important;
            }

            .content-body ol ol {
              list-style-type: lower-alpha !important;
            }

            .content-body li {
              display: list-item !important;
              margin: 0.45rem 0;
              padding-left: 0.2rem;
              overflow: visible !important;
            }

            .content-body li::marker {
              color: #4f46e5;
              font-weight: 700;
            }

            .content-body li > p {
              margin-bottom: 0.5rem;
            }

            .content-body blockquote {
              margin: 1.25rem 0;
              border-left: 3px solid #4f46e5;
              padding: 0.35rem 0 0.35rem 1rem;
              color: #6b7280;
              font-style: italic;
            }

            .content-body hr {
              height: 1px;
              margin: 2rem 0;
              border: 0;
              background: #e5e7eb;
            }

            .content-body pre {
              display: block;
              width: 100%;
              max-width: 100%;
              margin: 1.25rem 0;
              overflow-x: auto;
              border-radius: 0.5rem;
              padding: 1rem;
              white-space: pre;
              -webkit-overflow-scrolling: touch;
            }

            .content-body :not(pre) > code {
              border-radius: 0.25rem;
              background: #f3f4f6;
              padding: 0.1rem 0.3rem;
              overflow-wrap: anywhere;
            }

            /* Only a genuinely wide table scrolls. The page and article never clip it. */
            .content-body .article-table-scroll {
              display: block;
              width: 100%;
              max-width: 100%;
              margin: 1.5rem 0;
              overflow-x: auto;
              overflow-y: hidden;
              border: 1px solid #d1d5db;
              border-radius: 0.625rem;
              background: #ffffff;
              -webkit-overflow-scrolling: touch;
              scrollbar-width: thin;
            }

            .content-body .article-table-scroll:focus {
              outline: 2px solid #6366f1;
              outline-offset: 2px;
            }

            .content-body table {
              width: max-content;
              min-width: 100%;
              max-width: none !important;
              margin: 0;
              border: 0 !important;
              border-collapse: collapse !important;
              border-spacing: 0;
              background: #ffffff;
              color: #374151;
              font-size: 0.95rem;
              table-layout: auto;
            }

            .content-body table th,
            .content-body table td {
              min-width: 120px;
              max-width: 360px;
              border: 1px solid #d1d5db !important;
              padding: 0.75rem;
              text-align: left;
              vertical-align: top;
              white-space: normal !important;
              overflow-wrap: anywhere;
            }

            .content-body table th {
              background: #f3f4f6;
              color: #111827;
              font-weight: 700;
            }

            .content-body table tr:nth-child(even) td {
              background: #f9fafb;
            }

            .content-body table p {
              margin: 0;
            }

            .content-body table ul,
            .content-body table ol {
              margin: 0.35rem 0 !important;
              padding-left: 1.25rem !important;
            }

            .content-body .table-controls,
            .content-body .table-btn {
              display: none !important;
            }

            @media (max-width: 640px) {
              .content-body {
                font-size: 0.975rem;
                line-height: 1.65;
              }

              .content-body h1 {
                font-size: 1.45rem;
              }

              .content-body h2 {
                font-size: 1.3rem;
              }

              .content-body h3 {
                font-size: 1.125rem;
              }

              .content-body ul,
              .content-body ol {
                padding-left: 1.35rem !important;
              }

              .content-body table {
                font-size: 0.875rem;
              }

              .content-body table th,
              .content-body table td {
                min-width: 105px;
                max-width: 260px;
                padding: 0.5rem;
              }
            }
          `,
        }}
      />

      <div className="mx-auto w-full max-w-6xl px-3 py-5 sm:px-4 sm:py-6">
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex min-w-0 flex-wrap items-center gap-y-1 text-xs text-gray-500"
        >
          <Link href="/" className="flex-shrink-0 hover:text-indigo-600">
            Home
          </Link>
          <ChevronRight size={12} className="mx-1 flex-shrink-0" aria-hidden="true" />
          <Link href="/articles" className="flex-shrink-0 hover:text-indigo-600">
            Articles
          </Link>
          <ChevronRight size={12} className="mx-1 flex-shrink-0" aria-hidden="true" />
          <span className="min-w-0 break-words text-gray-900" aria-current="page">{article.title}</span>
        </nav>

        <div className="flex min-w-0 flex-col items-start gap-6 lg:flex-row">
          <main className="w-full min-w-0 lg:flex-1">
            <article className="w-full min-w-0 rounded-xl bg-white shadow-sm ring-1 ring-gray-100">
              <header className="p-4 pb-0 sm:p-5 sm:pb-0 md:p-6 md:pb-0">
                <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="rounded-full bg-indigo-600 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-white">
                    {article.categoryName || 'Tech Article'}
                  </span>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                    {publishedDate && (
                      <time
                        dateTime={article.createdAt}
                        className="flex items-center gap-1"
                      >
                        <Clock size={13} aria-hidden="true" />
                        {publishedDate}
                      </time>
                    )}
                  </div>
                </div>

                <h1 className="mb-5 break-words text-2xl font-bold leading-tight text-gray-950 sm:text-3xl">
                  {article.title}
                </h1>
              </header>

              <div className="relative aspect-video w-full overflow-hidden bg-gray-100">
                <Image
                  src={getValidSrc(article.headerImage)}
                  alt={article.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 760px"
                  className="object-cover"
                />
              </div>

              <div className="min-w-0 p-4 sm:p-5 md:p-6">
                <div
                  className="content-body min-w-0"
                  dangerouslySetInnerHTML={{ __html: articleHtml }}
                />

                <div className="mt-6 w-full min-w-0 max-w-full overflow-x-auto">
                  <AdUnit slot="2939320228" minHeight="100px" />
                </div>
              </div>

              <section className="border-t px-4 py-3 sm:px-5 sm:py-4 md:px-6" aria-label="Comments">
                <CommentSection slug={slug} contentType="article" user={user} />
              </section>

              {article.tags?.length > 0 && (
                <section className="border-t bg-gray-50 px-4 py-4 sm:px-5 md:px-6" aria-label="Article topics">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Topics</p>
                  <nav aria-label="Article tags" className="flex flex-wrap gap-2">
                    {article.tags.map((tag) => (
                      <Link
                        key={tag}
                        href={`/articles?search=${encodeURIComponent(tag)}`}
                        className="max-w-full break-words rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-600 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        #{tag}
                      </Link>
                    ))}
                  </nav>
                </section>
              )}

              {relatedArticles.length > 0 && (
                <section
                  className="border-t bg-gray-50 p-4 sm:p-5 md:p-6"
                  aria-labelledby="related-articles-heading"
                >
                  <h2
                    id="related-articles-heading"
                    className="mb-4 flex items-center gap-2 text-sm font-bold text-gray-900"
                  >
                    <Flame className="text-orange-500" size={16} aria-hidden="true" />
                    More Articles
                  </h2>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {relatedArticles.slice(0, 4).map((item) => (
                      <Link
                        key={item._id || item.slug}
                        href={`/articles/${item.slug}`}
                        className="group flex min-w-0 gap-3 rounded-lg border bg-white p-2.5 transition-colors hover:border-indigo-200"
                      >
                        <div className="relative h-16 w-16 flex-shrink-0 overflow-hidden rounded-md bg-gray-100">
                          <Image
                            src={getValidSrc(item.headerImage)}
                            alt={item.title}
                            fill
                            sizes="64px"
                            className="object-cover"
                          />
                        </div>
                        <h3 className="min-w-0 break-words text-sm font-medium leading-snug text-gray-800 group-hover:text-indigo-600">
                          {item.title}
                        </h3>
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </article>
          </main>

          <aside className="w-full min-w-0 space-y-6 lg:w-[320px] lg:flex-shrink-0 xl:w-[350px]">
            {trends.topComparisons.length > 0 && (
              <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-gray-100">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-900">
                  <Layers className="text-indigo-600" size={16} aria-hidden="true" />
                  Hot Comparisons
                </h2>

                <nav aria-label="Popular phone comparisons">
                  <ul className="space-y-2">
                    {trends.topComparisons.slice(0, 5).map((comp, index) => {
                      const formatSlug = (value = '') =>
                        value
                          .split('-')
                          .filter(Boolean)
                          .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
                          .join(' ');

                      let parts = [];

                      if (Array.isArray(comp.slugs) && comp.slugs.length >= 2) {
                        parts = comp.slugs.map(formatSlug);
                      } else if (comp.seoTitle) {
                        parts = comp.seoTitle
                          .split(/\s+vs\s+/i)
                          .map((part) => part.trim())
                          .filter(Boolean);
                      }

                      if (parts.length < 2 || !comp.comparisonKey) return null;

                      return (
                        <li key={comp.comparisonKey || index}>
                          <Link
                            href={`/compare/${comp.comparisonKey}`}
                            className="group flex min-w-0 items-center justify-between gap-2 rounded-lg bg-gray-50 p-2.5 text-xs transition-colors hover:bg-indigo-50"
                            title={`Compare ${parts[0]} vs ${parts[1]}`}
                          >
                            <span className="min-w-0 break-words font-medium leading-snug text-gray-800">
                              {parts[0]}{' '}
                              <span className="font-bold text-indigo-600">vs</span>{' '}
                              {parts[1]}
                            </span>
                            <ChevronRight
                              size={13}
                              className="flex-shrink-0 text-gray-400 group-hover:text-indigo-600"
                              aria-hidden="true"
                            />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </nav>

                <Link
                  href="/compare/mobiles"
                  className="mt-3 block text-center text-xs font-medium text-indigo-600 hover:underline"
                >
                  Compare More Phones →
                </Link>
              </section>
            )}

            {trends.trendingPhones.length > 0 && (
              <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-gray-100">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-900">
                  <TrendingUp className="text-red-500" size={16} aria-hidden="true" />
                  Trending Phones
                </h2>
                <nav aria-label="Trending mobile phones">
                  {trends.trendingPhones.slice(0, 5).map((mobile) => (
                    <SidebarCard key={mobile.slug} mobile={mobile} />
                  ))}
                </nav>
              </section>
            )}

            {trends.recentlyReleased.length > 0 && (
              <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-gray-100">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-900">
                  <Sparkles className="text-orange-500" size={16} aria-hidden="true" />
                  Latest Arrivals
                </h2>
                <nav aria-label="Recently released smartphones">
                  {trends.recentlyReleased.slice(0, 5).map((mobile) => (
                    <SidebarCard key={mobile.slug} mobile={mobile} />
                  ))}
                </nav>
                <Link
                  href="/mobiles"
                  className="mt-3 block text-center text-xs font-medium text-indigo-600 hover:underline"
                >
                  View All Mobiles →
                </Link>
              </section>
            )}

            {trends.upcomingPhones.length > 0 && (
              <section className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-gray-100">
                <h2 className="mb-3 flex items-center gap-2 text-sm font-bold text-gray-900">
                  <Calendar className="text-purple-500" size={16} aria-hidden="true" />
                  Coming Soon
                </h2>
                <nav aria-label="Upcoming smartphone releases">
                  {trends.upcomingPhones.slice(0, 5).map((mobile) => (
                    <SidebarCard key={mobile.slug} mobile={mobile} badge="Rumor" />
                  ))}
                </nav>
              </section>
            )}

          </aside>
        </div>
      </div>
    </div>
  );
}
