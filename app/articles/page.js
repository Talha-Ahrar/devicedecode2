import Image from 'next/image';
import Link from 'next/link';
import { getArticleList } from '@/lib/getArticleData';
import { getHomePageData } from '@/lib/getHomePageData';
import {
  Clock, TrendingUp, Layers, ChevronRight, ChevronLeft, Sparkles, BookOpen, Search, Tag, X
} from 'lucide-react';
import AdUnit from '@/components/AdUnit';
import ArticleSearchForm from './ArticleSearchForm';

export async function generateMetadata({ searchParams }) {
  const params = await searchParams;
  const page = Number(params?.page || '1');
  const hasFilters = Boolean(params?.search || params?.category || page > 1);

  return {
    title: 'Expert Tech Articles & Reviews',
    description: 'In-depth tech articles, expert reviews, and detailed analysis of smartphones, gadgets, and technology trends. Stay informed with DeviceDecode.',
    keywords: ['tech articles', 'smartphone reviews', 'gadget analysis', 'technology news', 'expert reviews'],
    alternates: {
      canonical: 'https://www.devicedecode.com/articles',
    },
    openGraph: {
      title: 'Expert Tech Articles & Reviews | DeviceDecode',
      description: 'In-depth tech articles and expert reviews',
      url: 'https://www.devicedecode.com/articles',
      siteName: 'DeviceDecode',
      type: 'website',
    },
    robots: {
      index: !hasFilters,
      follow: true,
      googleBot: {
        index: !hasFilters,
        follow: true,
      },
    },
  };
}

const getValidSrc = (src) => (!src || src === "" || src.includes("loading.svg") ? "/images/placeholder-article.jpg" : src);

const formatDate = (dateString) => {
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return 'Recently';
    const now = new Date();
    const diffHours = Math.floor((now - date) / (1000 * 60 * 60));
    if (diffHours < 24) return `${diffHours}h ago`;
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch { return 'Recently'; }
};

// Featured Article Card
function FeaturedCard({ article }) {
  return (
    <article className="mb-8">
      <Link href={`/articles/${article.slug}`} className="block bg-white border border-gray-100 hover:border-indigo-200 transition-colors rounded-lg overflow-hidden">
        <div className="relative aspect-[21/9] overflow-hidden bg-gray-100">
          <Image
            src={getValidSrc(article.headerImage)}
            alt={article.title}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 70vw"
            className="object-contain"
          />
          {article.categoryName && article.categoryName !== 'Tech' && (
            <span className="absolute top-3 left-3 bg-indigo-600 text-white text-[9px] font-semibold px-2 py-0.5 rounded">
              {article.categoryName}
            </span>
          )}
        </div>
        <div className="p-5">
          <span className="text-indigo-600 text-[10px] font-bold uppercase tracking-wider">Featured Article</span>
          <h2 className="text-xl md:text-2xl font-bold text-gray-900 leading-tight mt-1 hover:text-indigo-600 transition-colors">
            {article.title}
          </h2>
          <p className="text-gray-500 text-sm mt-2 line-clamp-2">{article.metaDescription}</p>
          <div className="flex gap-4 mt-3 text-gray-400 text-xs">
            <span className="flex items-center gap-1"><Clock size={12} /> {formatDate(article.createdAt)}</span>
          </div>
        </div>
      </Link>
    </article>
  );
}

// Regular Article Card
function ArticleCard({ article }) {
  return (
    <article className="group bg-white border border-gray-100 rounded-lg overflow-hidden hover:border-indigo-200 transition-colors">
      <Link href={`/articles/${article.slug}`} className="block">
        <div className="relative aspect-video overflow-hidden bg-gray-50">
          <Image
            src={getValidSrc(article.headerImage)}
            alt={article.title}
            fill
            sizes="(max-width: 768px) 100vw, 33vw"
            className="object-cover group-hover:scale-105 transition-transform duration-300"
          />
          {article.categoryName && article.categoryName !== 'Tech' && (
            <span className="absolute top-2 left-2 bg-indigo-600/90 text-white text-[8px] font-semibold px-1.5 py-0.5 rounded">
              {article.categoryName}
            </span>
          )}
        </div>
        <div className="p-4">
          <h3 className="text-sm font-semibold text-gray-900 leading-tight mb-2 group-hover:text-indigo-600 line-clamp-2">
            {article.title}
          </h3>
          <div className="flex items-center justify-between text-[10px] text-gray-400">
            <span>{formatDate(article.createdAt)}</span>
          </div>
        </div>
      </Link>
    </article>
  );
}

// Mobile Sidebar Card - uses API route for images
function MobileMiniCard({ mobile }) {
  return (
    <Link href={`/mobiles/${mobile.slug}`} className="group flex items-center gap-2 py-2 border-b border-gray-50 last:border-0">
      <div className="relative w-9 h-9 bg-gray-50 flex-shrink-0 rounded overflow-hidden">
        <Image
          src={`/api/mobile-image/${mobile.slug}`}
          alt={mobile.model}
          fill
          sizes="36px"
          className="object-contain p-0.5"
        />
      </div>
      <div className="overflow-hidden flex-1 min-w-0">
        <p className="text-[8px] font-semibold text-indigo-600 uppercase">{mobile.brand}</p>
        <p className="text-xs font-medium text-gray-900 group-hover:text-indigo-600 truncate">{mobile.model}</p>
      </div>
    </Link>
  );
}

// Pagination Component
function Pagination({ currentPage, totalPages, search, category }) {
  if (totalPages <= 1) return null;

  const pages = [];
  for (let i = 1; i <= totalPages; i++) {
    if (i === 1 || i === totalPages || (i >= currentPage - 1 && i <= currentPage + 1)) {
      pages.push(i);
    }
  }

  const buildUrl = (page) => {
    const params = new URLSearchParams();
    if (page > 1) params.set('page', page);
    if (search) params.set('search', search);
    if (category) params.set('category', category);
    const qs = params.toString();
    return `/articles${qs ? `?${qs}` : ''}`;
  };

  return (
    <nav className="flex justify-center items-center gap-2 mt-10" aria-label="Pagination">
      <Link
        href={currentPage > 1 ? buildUrl(currentPage - 1) : '#'}
        className={`w-9 h-9 flex items-center justify-center border rounded ${currentPage === 1 ? 'opacity-30 pointer-events-none' : 'hover:border-indigo-600'}`}
      >
        <ChevronLeft size={16} />
      </Link>

      {pages.map((p, idx) => (
        <Link
          key={idx}
          href={buildUrl(p)}
          className={`w-9 h-9 flex items-center justify-center border rounded text-xs font-medium ${currentPage === p ? 'bg-indigo-600 text-white border-indigo-600' : 'hover:border-indigo-600'}`}
        >
          {p}
        </Link>
      ))}

      <Link
        href={currentPage < totalPages ? buildUrl(currentPage + 1) : '#'}
        className={`w-9 h-9 flex items-center justify-center border rounded ${currentPage === totalPages ? 'opacity-30 pointer-events-none' : 'hover:border-indigo-600'}`}
      >
        <ChevronRight size={16} />
      </Link>
    </nav>
  );
}

// Main Page Component
export default async function ArticleListPage({ searchParams }) {
  const params = await searchParams;
  const currentPage = Number(params?.page) || 1;
  const search = params?.search || '';
  const category = params?.category || '';

  const [articleData, trendData] = await Promise.all([
    getArticleList(currentPage, 13, search, category),
    getHomePageData()
  ]);

  const isFiltered = search || category;
  const featuredArticle = currentPage === 1 && !isFiltered ? articleData.articles[0] : null;
  const regularArticles = currentPage === 1 && !isFiltered ? articleData.articles.slice(1) : articleData.articles;

  // Get selected category from server data (supports both ID and slug)
  const selectedCategoryName = articleData.selectedCategory?.name || null;

  return (
    <div className="min-h-screen bg-gray-50 pb-12">

      {/* Header */}
      <header className="bg-gradient-to-r from-indigo-700 to-indigo-900 text-white py-8">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <BookOpen size={20} />
                <span className="text-xs font-medium text-indigo-200 uppercase tracking-wider">Articles</span>
              </div>
              <h1 className="text-2xl md:text-3xl font-bold">Expert Tech Articles</h1>
              <p className="text-indigo-200 text-sm mt-1">In-depth reviews, analysis, and tech insights</p>
            </div>

            {/* Search Form */}
            <ArticleSearchForm initialSearch={search} />
          </div>
        </div>
      </header>

      {/* Active Filters */}
      {isFiltered && (
        <div className="max-w-6xl mx-auto px-4 pt-4">
          <div className="flex items-center gap-2 flex-wrap">
            {search && (
              <Link
                href={category ? `/articles?category=${category}` : '/articles'}
                className="inline-flex items-center gap-1 bg-indigo-100 text-indigo-700 text-xs font-medium px-2 py-1 rounded hover:bg-indigo-200"
              >
                Search: &ldquo;{search}&rdquo; <X size={12} />
              </Link>
            )}
            {selectedCategoryName && (
              <Link
                href={search ? `/articles?search=${search}` : '/articles'}
                className="inline-flex items-center gap-1 bg-indigo-100 text-indigo-700 text-xs font-medium px-2 py-1 rounded hover:bg-indigo-200"
              >
                {selectedCategoryName} <X size={12} />
              </Link>
            )}
            <Link href="/articles" className="text-xs text-gray-500 hover:text-indigo-600 ml-2">
              Clear all
            </Link>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-6">

          {/* Articles Column */}
          <div className="lg:w-2/3">

            {/* Featured */}
            {featuredArticle && <FeaturedCard article={featuredArticle} />}

            {/* Ad after featured */}
            <div className="mb-6">
              <AdUnit slot="2939320228" minHeight="100px" />
            </div>

            {/* Articles Grid */}
            <h2 className="text-sm font-bold text-gray-900 mb-4 flex items-center gap-2 border-l-4 border-indigo-600 pl-3">
              {isFiltered
                ? `${articleData.total} result${articleData.total !== 1 ? 's' : ''} found`
                : 'Latest Articles'}
            </h2>

            {regularArticles.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {regularArticles.map((item) => (
                  <ArticleCard key={item._id || item.slug} article={item} />
                ))}
              </div>
            ) : (
              <div className="text-center py-16 bg-white rounded-lg border">
                <Search size={32} className="mx-auto text-gray-300 mb-3" />
                <p className="text-gray-500 text-sm mb-2">No articles found</p>
                <Link href="/articles" className="text-indigo-600 text-sm hover:underline">
                  View all articles →
                </Link>
              </div>
            )}

            {/* Pagination */}
            <Pagination
              currentPage={currentPage}
              totalPages={articleData.totalPages}
              search={search}
              category={category}
            />

            {/* SEO Content Block */}
            {currentPage === 1 && !isFiltered && (
              <section className="mt-10 bg-white rounded-lg p-6 border border-gray-100">
                <h2 className="text-base font-bold text-gray-900 mb-3">In-Depth Tech Articles &amp; Expert Reviews</h2>
                <p className="text-gray-600 text-sm leading-relaxed mb-3">
                  DeviceDecode publishes expert-written technology articles covering the latest smartphones, gadgets, and consumer electronics. Our editorial team delivers thorough analysis, hands-on reviews, and buying guides to help you make informed decisions before purchasing any device.
                </p>
                <p className="text-gray-600 text-sm leading-relaxed">
                  Browse our library of detailed tech reviews covering display quality, processor performance, camera systems, battery life, and build quality. From flagship phones to budget picks, our articles break down every major specification so you know exactly what you are getting. Whether you follow Samsung, Apple, Xiaomi, OnePlus, or Google, our category filters make it easy to find content most relevant to your interests.
                </p>
              </section>
            )}
          </div>

          {/* Sidebar */}
          <aside className="lg:w-1/3 space-y-6">

            {/* Categories - Scrollable */}
            {articleData.categories?.length > 0 && (
              <section className="bg-white p-4 rounded-lg shadow-sm">
                <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
                  <Tag className="text-indigo-600" size={16} /> Categories
                </h3>
                <div className="flex flex-wrap gap-2 max-h-[120px] overflow-y-auto">
                  <Link
                    href={search ? `/articles?search=${search}` : '/articles'}
                    className={`inline-block px-3 py-1.5 rounded text-xs font-medium transition-colors ${!category ? 'bg-indigo-600 text-white' : 'bg-gray-100 hover:bg-indigo-50'}`}
                  >
                    All
                  </Link>
                  {articleData.categories.map((cat) => (
                    <Link
                      key={cat._id}
                      href={search ? `/articles?search=${search}&category=${cat.slug}` : `/articles?category=${cat.slug}`}
                      className={`inline-block px-3 py-1.5 rounded text-xs font-medium transition-colors ${category === cat.slug || category === cat._id.toString() ? 'bg-indigo-600 text-white' : 'bg-gray-100 hover:bg-indigo-50'}`}
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Top Compared Mobiles - SEO Important */}
            {trendData?.topComparisons?.length > 0 && (
              <section className="bg-white p-4 rounded-lg shadow-sm">
                <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
                  <Layers className="text-indigo-600" size={16} /> Popular Comparisons
                </h3>
                <nav aria-label="Popular phone comparisons">
                  <ul className="space-y-2">
                    {trendData.topComparisons.slice(0, 6).map((comp, i) => {
                      // Helper to format slug to readable name
                      const formatSlug = (slug) => slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

                      // Try to get device names from slugs array first (most reliable)
                      let parts = [];
                      if (comp.slugs && Array.isArray(comp.slugs) && comp.slugs.length >= 2) {
                        parts = comp.slugs.map(formatSlug);
                      } else {
                        // Fallback: parse from seoTitle or comparisonKey
                        const title = comp.seoTitle || comp.comparisonKey || '';
                        const cleanTitle = title
                          .replace(/\s+comparison\s+\d{4}/gi, '')
                          .replace(/\s+-\s+which\s+is\s+better\?.*$/gi, '')
                          .replace(/\s+\|\s+devicedecode$/gi, '')
                          .replace(/-/g, ' ')
                          .trim();
                        parts = cleanTitle.split(/\s+vs\s+/i).map(d => d.trim()).filter(d => d);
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
                              <span className="capitalize">{parts[0]}</span>
                              <span className="text-indigo-600 font-bold mx-1">vs</span>
                              <span className="capitalize">{parts[1]}</span>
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

            {/* Trending Mobiles - SEO Internal Links */}
            {trendData?.trendingPhones?.length > 0 && (
              <section className="bg-white p-4 rounded-lg shadow-sm">
                <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
                  <TrendingUp className="text-red-500" size={16} /> Trending Phones
                </h3>
                <nav aria-label="Trending mobile phones">
                  {trendData.trendingPhones.slice(0, 5).map((m) => (
                    <MobileMiniCard key={m.slug} mobile={m} />
                  ))}
                </nav>
              </section>
            )}

            {/* New Arrivals */}
            {trendData?.recentlyReleased?.length > 0 && (
              <section className="bg-white p-4 rounded-lg shadow-sm">
                <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
                  <Sparkles className="text-orange-500" size={16} /> New Releases
                </h3>
                <nav aria-label="Recently released smartphones">
                  {trendData.recentlyReleased.slice(0, 5).map((m) => (
                    <MobileMiniCard key={m.slug} mobile={m} />
                  ))}
                </nav>
                <Link href="/mobiles" className="block text-center mt-3 text-xs text-indigo-600 font-medium hover:underline">
                  View All Mobiles →
                </Link>
              </section>
            )}

          </aside>

        </div>
      </main>

    </div>
  );
}
