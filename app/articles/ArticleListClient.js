/* eslint-disable react/display-name */
'use client';

import React, { useState, useEffect, useCallback, memo, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { 
  Search, X, Zap, ChevronRight, Layers, 
  Sparkles, Calendar, Clock, TrendingUp, BookOpen 
} from 'lucide-react';

// Utility: Prevents loading broken or Base64 bloat where possible
const getValidSrc = (src) => (!src || src === "" || src.includes("loading.svg") ? "/images/placeholder-article.jpg" : src);

// --- 1. MEMOIZED COMPONENTS ---

const ArticleCard = memo(({ article, featured = false }) => {
  const dateStr = article.createdAt 
    ? new Date(article.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) 
    : '';

  const articleLink = article.slug ? `/articles/${article.slug}` : `/articles/${article._id}`;

  if (featured) {
    return (
      <article className="mb-12 border border-gray-200 bg-white">
        <Link href={articleLink} className="block group">
          <div className="relative aspect-[16/9] md:aspect-[21/9] overflow-hidden bg-gray-100">
            <Image
              src={getValidSrc(article.headerImage)}
              alt={`${article.title} - Lab Analysis`}
              fill
              priority
              className="object-cover transition-transform duration-700 group-hover:scale-105"
              sizes="(max-width: 1024px) 100vw, 1200px"
            />
          </div>
          <div className="p-6 md:p-10 border-t border-gray-100">
            <div className="flex items-center gap-3 mb-4">
              <span className="bg-black text-white text-[9px] font-black px-2 py-0.5 uppercase tracking-widest">
                {article.categoryName || 'Featured Analysis'}
              </span>
              <span className="text-gray-400 text-[10px] font-bold uppercase tracking-widest">
                <Clock className="inline mr-1" size={12}/> {dateStr}
              </span>
            </div>
            <h2 className="text-2xl md:text-4xl font-black text-gray-900 leading-tight mb-4 uppercase tracking-tighter italic">
              {article.title}
            </h2>
            <p className="text-gray-600 text-sm md:text-base leading-relaxed mb-6 line-clamp-2 font-medium">
              {article.metaDescription}
            </p>
            <span className="text-blue-600 font-black text-xs uppercase tracking-widest border-b-2 border-blue-600 pb-1">
              Read Detailed Benchmarks &rarr;
            </span>
          </div>
        </Link>
      </article>
    );
  }

  return (
    <article className="border border-gray-100 bg-white flex flex-col h-full hover:border-black transition-colors">
      <Link href={articleLink} className="block relative aspect-video overflow-hidden bg-gray-50">
        <Image 
          src={getValidSrc(article.headerImage)} 
          alt={article.title} 
          fill 
          loading="lazy"
          className="object-cover transition-transform duration-500 hover:scale-110" 
        />
      </Link>
      <div className="p-5 flex flex-col flex-grow">
        <h2 className="text-lg font-black text-gray-900 mb-3 leading-tight uppercase group-hover:text-blue-600 transition-colors">
          <Link href={articleLink}>{article.title}</Link>
        </h2>
        <div className="mt-auto pt-4 border-t border-gray-50 flex justify-between items-center text-[9px] font-black text-gray-400 uppercase tracking-widest">
          <span>{dateStr}</span>
        </div>
      </div>
    </article>
  );
});

const MobileMiniCard = memo(({ mobile, badge }) => (
  <Link href={`/mobiles/${mobile.slug}`} className="group flex items-center gap-3 py-3 border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors">
    <div className="relative w-10 h-10 bg-white border border-gray-200 overflow-hidden flex-shrink-0 p-1">
      <Image src={getValidSrc(mobile.headerImage)} alt={mobile.model} fill className="object-contain" />
    </div>
    <div className="overflow-hidden">
      <div className="flex items-center gap-2 mb-0.5">
        <p className="text-[8px] font-black text-blue-700 uppercase">{mobile.brand}</p>
        {badge && <span className="text-[7px] font-black bg-orange-600 text-white px-1 uppercase">{badge}</span>}
      </div>
      <h4 className="text-[11px] font-bold text-gray-900 truncate uppercase">{mobile.model}</h4>
    </div>
  </Link>
));

// --- 2. MAIN HUB COMPONENT ---

export default function ArticleListPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const pathname = usePathname();

  const [state, setState] = useState({
    articles: [],
    categories: [],
    trends: null,
    loading: true,
    error: null,
    totalPages: 1,
    searchInput: searchParams.get('search') || '',
  });

  const currentPage = Number(searchParams.get('page')) || 1;
  const currentCategory = searchParams.get('category') || '';
  const currentSearch = searchParams.get('search') || '';

  const fetchData = useCallback(async () => {
    try {
      setState(prev => ({ ...prev, loading: true }));
      const artQuery = new URLSearchParams({ 
        page: currentPage.toString(), 
        limit: '12', 
        search: currentSearch, 
        category: currentCategory 
      });

      const [artRes, trendRes] = await Promise.all([
        fetch(`/ClientApi/openapi/articles?${artQuery.toString()}`),
        fetch('/ClientApi/openapi/mobile-trends')
      ]);

      const artData = await artRes.json();
      const trendData = await trendRes.json();

      setState(prev => ({
        ...prev,
        articles: artData.articles || [],
        categories: artData.categories || [],
        totalPages: artData.totalPages || 1,
        trends: trendData.data || null,
        loading: false
      }));
    } catch (err) {
      setState(prev => ({ ...prev, loading: false }));
    }
  }, [currentPage, currentCategory, currentSearch]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const updateUrl = (updates) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.keys(updates).forEach(key => {
      if (!updates[key]) params.delete(key);
      else params.set(key, updates[key]);
    });
    if (updates.search !== undefined) params.delete('page');
    router.push(`${pathname}?${params.toString()}`, { scroll: true });
  };

  return (
    <div className="min-h-screen bg-white pb-20">
      {/* PROFESSIONAL MINIMALIST HEADER */}
      <header className="border-b-2 border-black pt-10 pb-10 mb-10">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
          <div>
            <nav className="flex items-center text-[10px] font-black text-gray-400 mb-4 uppercase tracking-[0.2em]">
              <Link href="/" className="hover:text-black">Home</Link>
              <ChevronRight size={10} className="mx-1" />
              <span className="text-black">Lab Articles</span>
            </nav>
            <h1 className="text-3xl md:text-5xl font-black text-gray-900 tracking-tighter uppercase italic leading-none">
              Lab <span className="text-blue-600">Hardware</span> Wire
            </h1>
            <p className="mt-4 text-gray-500 font-bold uppercase text-[10px] tracking-[0.3em]">
              Verified Technical Benchmarks • Hardware Analysis • Tech Room
            </p>
          </div>
          
          <form onSubmit={(e) => { e.preventDefault(); updateUrl({ search: state.searchInput }); }} className="flex w-full md:w-80 border-2 border-black">
            <input 
              type="text"
              placeholder="SEARCH LAB..."
              className="flex-grow px-4 py-2 outline-none font-bold text-xs uppercase"
              value={state.searchInput}
              onChange={(e) => setState(prev => ({...prev, searchInput: e.target.value}))}
            />
            <button type="submit" className="bg-black text-white px-4 py-2 hover:bg-blue-600 transition-colors uppercase font-black text-[10px]">
                Search
            </button>
          </form>
        </div>
      </header>

      <div className="max-w-7xl mx-auto px-4">
        <div className="flex flex-col lg:flex-row gap-12">
          
          <main className="flex-1 min-w-0">
            {state.loading ? (
              <div className="animate-pulse space-y-10">
                <div className="h-80 bg-gray-100" />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {[1,2,3,4].map(i => <div key={i} className="h-64 bg-gray-50" />)}
                </div>
              </div>
            ) : (
              <>
                {currentPage === 1 && !currentSearch && state.articles.length > 0 && (
                  <ArticleCard article={state.articles[0]} featured={true} />
                )}

                <div className="flex items-center gap-4 mb-10">
                  <h2 className="text-sm font-black text-gray-900 uppercase tracking-[0.4em] whitespace-nowrap">
                    Technical Reports
                  </h2>
                  <div className="h-[2px] bg-gray-100 w-full" />
                </div>

                {state.articles.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10">
                    {state.articles.slice(currentPage === 1 && !currentSearch ? 1 : 0).map((art) => (
                      <ArticleCard key={art._id} article={art} />
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-24 border-2 border-dashed border-gray-100">
                    <Zap className="mx-auto text-gray-200 mb-4" size={40} />
                    <p className="font-black text-gray-400 uppercase tracking-widest text-xs">No analysis found for this query</p>
                  </div>
                )}

                {state.totalPages > 1 && (
                  <nav className="flex justify-center items-center gap-2 mt-16">
                    <button 
                      disabled={currentPage === 1}
                      onClick={() => updateUrl({ page: (currentPage - 1).toString() })}
                      className="px-5 py-3 border-2 border-black font-black text-[10px] uppercase hover:bg-black hover:text-white disabled:opacity-20 transition-all"
                    >
                      Prev
                    </button>
                    <div className="px-6 font-black text-xs uppercase tracking-widest border-y-2 border-black py-3">
                      Page {currentPage} / {state.totalPages}
                    </div>
                    <button 
                      disabled={currentPage === state.totalPages}
                      onClick={() => updateUrl({ page: (currentPage + 1).toString() })}
                      className="px-5 py-3 border-2 border-black font-black text-[10px] uppercase hover:bg-black hover:text-white disabled:opacity-20 transition-all"
                    >
                      Next
                    </button>
                  </nav>
                )}
              </>
            )}
          </main>

          <aside className="lg:w-72 space-y-12">
            {/* COMPARISON WIDGET */}
            <section className="border-2 border-black p-6">
              <h3 className="text-[10px] font-black text-gray-900 uppercase tracking-widest mb-6 flex items-center gap-2 border-b border-gray-100 pb-2">
                <Layers size={14} className="text-blue-600" /> Comparison
              </h3>
              <div className="space-y-1">
                {state.trends?.topComparisons?.slice(0, 5).map((comp, i) => (
                  <Link key={i} href={`/compare/${comp.comparisonKey}`} className="flex items-center justify-between py-2 text-[10px] font-bold uppercase group border-b border-gray-50 last:border-0 hover:text-blue-600 transition-colors">
                     <span className="truncate pr-2">{comp.seoTitle?.split('vs')[0]} <span className="text-gray-300 mx-1">V</span> {comp.seoTitle?.split('vs')[1]}</span>
                     <ChevronRight size={12} className="text-gray-300 group-hover:text-black" />
                  </Link>
                ))}
              </div>
            </section>

            {/* ARRIVALS WIDGET */}
            <section className="bg-gray-50 p-6 border border-gray-200">
              <h3 className="text-[10px] font-black text-gray-900 uppercase tracking-widest mb-4 flex items-center gap-2">
                <Sparkles size={14} className="text-orange-500" /> New Tech
              </h3>
              {state.trends?.recentlyReleased?.slice(0, 4).map((m) => (
                <MobileMiniCard key={m.slug} mobile={m} />
              ))}
            </section>

          </aside>
        </div>
      </div>
    </div>
  );
}
