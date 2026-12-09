'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Clock, ChevronRight, Flame, Calendar, Sparkles, Layers, TrendingUp } from 'lucide-react';
import PushSubscribeButton from '@/components/PushSubscribeButton';
import CommentSection from '@/components/CommentSection';
import { useAuth } from '@/components/client/AuthContext';
import AdUnit from '@/components/AdUnit';
import { normalizeRichContent } from '@/lib/richContent';
import { formatPublishedDate } from '@/lib/dateFormat';

const getValidSrc = (src) => (!src || src === "" || src.includes("loading.svg") ? "/images/placeholder-news.jpg" : src);

// Sidebar Mobile Card - uses API route for images
function SidebarCard({ mobile, badge }) {
  return (
    <Link href={`/mobiles/${mobile.slug}`} className="group flex items-center gap-2 py-2 border-b border-gray-50 last:border-0">
      <div className="relative w-9 h-9 bg-gray-50 flex-shrink-0 rounded overflow-hidden">
        <Image
          src={`/api/mobile-image/${mobile.slug}`}
          alt={`${mobile.brand} ${mobile.model}`}
          fill
          sizes="36px"
          className="object-contain p-0.5"
        />
      </div>
      <div className="overflow-hidden flex-1 min-w-0">
        <div className="flex items-center gap-1">
          <p className="text-[8px] font-semibold text-indigo-600 uppercase">{mobile.brand}</p>
          {badge && <span className="text-[7px] bg-orange-100 text-orange-600 px-1 rounded">{badge}</span>}
        </div>
        <p className="text-xs font-medium text-gray-900 group-hover:text-indigo-600 truncate">{mobile.model}</p>
      </div>
    </Link>
  );
}

export default function NewsViewClient({ slug, initialData }) {
  const news = initialData?.news || null;
  const relatedNews = initialData?.relatedNews || [];
  const [trends, setTrends] = useState({ recentlyReleased: [], upcomingPhones: [], topComparisons: [], trendingPhones: [] });
  const { user } = useAuth();
  const contentHtml = useMemo(
    () => normalizeRichContent(news?.content || ''),
    [news?.content]
  );

  // Load trends after page renders (non-blocking)
  useEffect(() => {
    fetch('/ClientApi/openapi/mobile-trends')
      .then(res => res.json())
      .then(json => json.success && setTrends(json.data))
      .catch(() => {});
  }, []);

  // View tracking
  useEffect(() => {
    if (!slug) return;
    const viewedKey = `v_${slug}`;
    const today = new Date().toISOString().slice(0, 10);
    if (sessionStorage.getItem(viewedKey) !== today) {
      fetch(`/ClientApi/openapi/news/${slug}?incrementView=true`, { method: 'HEAD', keepalive: true });
      sessionStorage.setItem(viewedKey, today);
    }
  }, [slug]);

  if (!news) return null;

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Content Styles */}
      <style dangerouslySetInnerHTML={{ __html: `
        .content-body { color: #374151; line-height: 1.75; font-size: 1rem; }
        .content-body h2 { font-size: 1.375rem; font-weight: 700; margin: 1.5rem 0 0.75rem; color: #111827; }
        .content-body h3 { font-size: 1.125rem; font-weight: 600; margin: 1.25rem 0 0.5rem; color: #1f2937; }
        .content-body p { margin-bottom: 1rem; }
        .content-body a { color: #4f46e5; font-weight: 500; text-decoration: underline; }
        .content-body a:hover { color: #3730a3; }
        .content-body img { display: block; max-width: 100%; height: auto; border-radius: 0.5rem; margin: 1rem 0; }
        .content-body ul, .content-body ol { margin: 1rem 0; padding-left: 1.5rem; }
        .content-body li { margin-bottom: 0.5rem; }
        .content-body blockquote { border-left: 3px solid #4f46e5; padding-left: 1rem; margin: 1rem 0; color: #6b7280; font-style: italic; }
      `}} />

      <div className="max-w-6xl mx-auto px-4 py-6">

        {/* Breadcrumb */}
        <nav className="flex items-center text-xs text-gray-500 mb-4">
          <Link href="/" className="hover:text-indigo-600">Home</Link>
          <ChevronRight size={12} className="mx-1" />
          <Link href="/news" className="hover:text-indigo-600">News</Link>
          <ChevronRight size={12} className="mx-1" />
          <span className="text-gray-900 truncate max-w-[200px]">{news.title}</span>
        </nav>

        <div className="flex flex-col lg:flex-row gap-6">

          {/* Main Content */}
          <main className="lg:w-2/3">
            <article className="bg-white rounded-lg shadow-sm overflow-hidden">

              {/* Header */}
              <header className="p-5 pb-0">
                <div className="flex items-center gap-3 mb-3">
                  <span className="bg-indigo-600 text-white text-[10px] font-semibold px-2 py-0.5 rounded">
                    {news.categoryName || 'Tech News'}
                  </span>
                  <div className="flex items-center gap-3 text-gray-400 text-xs">
                    <time dateTime={news.createdAt} className="flex items-center gap-1">
                      <Clock size={12} /> {formatPublishedDate(news.createdAt)}
                    </time>
                  </div>
                </div>
                <h1 className="text-xl md:text-2xl font-bold text-gray-900 leading-tight mb-4">
                  {news.title}
                </h1>
              </header>

              {/* Hero Image */}
              <div className="relative w-full aspect-video bg-gray-100">
                <Image
                  src={getValidSrc(news.headerImage)}
                  alt={news.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  className="object-cover"
                />
              </div>

              {/* Content */}
              <div className="p-5">

                {/* Article Body */}
                <div className="content-body min-w-0" dangerouslySetInnerHTML={{ __html: contentHtml }} />

                {/* Bottom Ad */}
                <div className="mt-6">
                  <AdUnit slot="2939320228" minHeight="100px" />
                </div>
              </div>

              {/* Comments */}
              <section className="p-5 border-t">
                <h2 className="text-base font-bold text-gray-900 mb-4 flex items-center gap-2">
                  Comments
                </h2>
                <CommentSection slug={slug} contentType="news" user={user} newsId={news._id} />
              </section>

              {news.tags?.length > 0 && (
                <section className="border-t bg-gray-50 p-5" aria-label="News topics">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">Topics</p>
                  <nav aria-label="News tags" className="flex flex-wrap gap-2">
                    {news.tags.map((tag) => (
                      <Link
                        key={tag}
                        href={`/news?search=${encodeURIComponent(tag)}`}
                        className="rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs text-gray-600 transition-colors hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        #{tag}
                      </Link>
                    ))}
                  </nav>
                </section>
              )}

              {/* Related News */}
              {relatedNews.length > 0 && (
                <section className="p-5 border-t bg-gray-50">
                  <h2 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <Flame className="text-orange-500" size={16} /> More Stories
                  </h2>
                  <div className="grid grid-cols-2 gap-3">
                    {relatedNews.slice(0, 4).map((item) => (
                      <Link key={item._id} href={`/news/${item.slug}`} className="group flex gap-2 bg-white p-2 rounded border hover:border-indigo-200 transition-colors">
                        <div className="relative w-14 h-14 flex-shrink-0 bg-gray-100 rounded overflow-hidden">
                          <Image src={getValidSrc(item.headerImage)} alt={item.title} fill sizes="56px" className="object-cover" />
                        </div>
                        <h3 className="text-xs font-medium text-gray-800 line-clamp-2 group-hover:text-indigo-600">{item.title}</h3>
                      </Link>
                    ))}
                  </div>
                </section>
              )}

            </article>
          </main>

          {/* Sidebar */}
          <aside className="lg:w-1/3 space-y-6">

            {/* Notifications */}
            <section className="bg-white p-4 rounded-lg shadow-sm">
              <h3 className="text-sm font-bold mb-2">Get News Alerts</h3>
              <p className="text-xs text-gray-500 mb-3">Enable notifications for breaking news and new articles.</p>
              <PushSubscribeButton className="w-full" />
            </section>

            {/* Hot Comparisons - SEO Important */}
            {trends.topComparisons.length > 0 && (
              <section className="bg-white p-4 rounded-lg shadow-sm">
                <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
                  <Layers className="text-indigo-600" size={16} /> Hot Comparisons
                </h3>
                <nav aria-label="Popular phone comparisons">
                  <ul className="space-y-2">
                    {trends.topComparisons.slice(0, 5).map((comp, i) => {
                      // Helper to format slug to readable name
                      const formatSlug = (slug) => slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

                      // Try to get device names from slugs array first (most reliable)
                      let parts = [];
                      if (comp.slugs && Array.isArray(comp.slugs) && comp.slugs.length >= 2) {
                        parts = comp.slugs.map(formatSlug);
                      } else if (comp.seoTitle) {
                        parts = comp.seoTitle.split(/\s+vs\s+/i).map(p => p.trim()).filter(p => p);
                      }

                      if (parts.length < 2) return null;

                      return (
                        <li key={i}>
                          <Link
                            href={`/compare/${comp.comparisonKey}`}
                            className="flex items-center justify-between p-2 bg-gray-50 hover:bg-indigo-50 rounded text-xs transition-colors group"
                            title={`Compare ${parts[0]} vs ${parts[1]}`}
                          >
                            <span className="truncate font-medium">
                              {parts[0]} <span className="text-indigo-600 font-bold">vs</span> {parts[1]}
                            </span>
                            <ChevronRight size={12} className="text-gray-400 group-hover:text-indigo-600" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </nav>
                <Link href="/compare/mobiles" className="block text-center mt-3 text-xs text-indigo-600 font-medium hover:underline">
                  Compare More Phones →
                </Link>
              </section>
            )}

            {/* Trending Phones - SEO Internal Links */}
            {trends.trendingPhones?.length > 0 && (
              <section className="bg-white p-4 rounded-lg shadow-sm">
                <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
                  <TrendingUp className="text-red-500" size={16} /> Trending Phones
                </h3>
                <nav aria-label="Trending mobile phones">
                  {trends.trendingPhones.slice(0, 5).map((m) => (
                    <SidebarCard key={m.slug} mobile={m} />
                  ))}
                </nav>
              </section>
            )}

            {/* Latest Arrivals - SEO Internal Links */}
            {trends.recentlyReleased.length > 0 && (
              <section className="bg-white p-4 rounded-lg shadow-sm">
                <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
                  <Sparkles className="text-orange-500" size={16} /> Latest Arrivals
                </h3>
                <nav aria-label="Recently released smartphones">
                  {trends.recentlyReleased.slice(0, 5).map((m) => (
                    <SidebarCard key={m.slug} mobile={m} />
                  ))}
                </nav>
                <Link href="/mobiles" className="block text-center mt-3 text-xs text-indigo-600 font-medium hover:underline">
                  View All Mobiles →
                </Link>
              </section>
            )}

            {/* Upcoming - SEO Internal Links */}
            {trends.upcomingPhones.length > 0 && (
              <section className="bg-white p-4 rounded-lg shadow-sm">
                <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
                  <Calendar className="text-purple-500" size={16} /> Coming Soon
                </h3>
                <nav aria-label="Upcoming smartphone releases">
                  {trends.upcomingPhones.slice(0, 5).map((m) => (
                    <SidebarCard key={m.slug} mobile={m} badge="Rumor" />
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
