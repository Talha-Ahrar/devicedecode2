'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';

// ArticleCard Component
const ArticleCard = ({ article, featured = false }) => {
  const formatDate = (dateString) => {
    const options = { year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('en-US', options);
  };

  const getImageUrl = () => {
    if (article.headerImage && article.headerImage.startsWith('data:image')) {
      return article.headerImage;
    }
    if (article.headerImage && !article.headerImage.startsWith('data:image')) {
      return article.headerImage;
    }
    return '/images/placeholder-article.jpg';
  };

  const truncateText = (text, maxLength) => {
    if (!text) return '';
    const plainText = text.replace(/<[^>]*>/g, '');
    if (plainText.length <= maxLength) return plainText;
    return plainText.substr(0, maxLength) + '...';
  };

  const getArticleLink = () => {
    if (article.slug) return `/articles/${article.slug}`;
    const createSlug = (title) => {
      return title.toLowerCase().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-').trim();
    };
    return `/articles/${createSlug(article.title || 'article')}`;
  };

  const getCategoryName = () => {
    if (article.categoryName && article.categoryName !== "Uncategorized") return article.categoryName;
    if (article.category && article.category.name) return article.category.name;
    return "Article";
  };

  if (featured) {
    return (
      <article className="bg-white rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow">
        <Link href={getArticleLink()} className="block">
          <div className="relative h-80 overflow-hidden">
            <img
              src={getImageUrl()}
              alt={article.title}
              className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
              loading="lazy"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent"></div>
            <span className="absolute top-4 left-4 bg-purple-600 text-white text-xs font-semibold px-3 py-1 rounded">
              {getCategoryName()}
            </span>
            <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
              <h2 className="text-2xl font-bold mb-2 line-clamp-2">{article.title}</h2>
              <p className="text-sm opacity-90 line-clamp-2">{truncateText(article.metaDescription || article.content, 120)}</p>
              <div className="flex items-center gap-4 mt-3 text-xs opacity-80">
                <span>{formatDate(article.createdAt)}</span>
                {article.views !== undefined && <span>{article.views} views</span>}
              </div>
            </div>
          </div>
        </Link>
      </article>
    );
  }

  return (
    <article className="bg-white rounded-lg overflow-hidden shadow-sm hover:shadow-md transition-shadow">
      <Link href={getArticleLink()} className="block">
        <div className="relative h-48 overflow-hidden">
          <img
            src={getImageUrl()}
            alt={article.title}
            className="w-full h-full object-cover hover:scale-105 transition-transform duration-700"
            loading="lazy"
          />
          <span className="absolute top-3 right-3 bg-purple-600 text-white text-xs font-semibold px-2 py-1 rounded">
            {getCategoryName()}
          </span>
        </div>
        <div className="p-4">
          <h3 className="text-lg font-bold text-gray-900 mb-2 line-clamp-2 hover:text-purple-600 transition-colors">
            {article.title}
          </h3>
          <p className="text-sm text-gray-600 mb-3 line-clamp-2">
            {truncateText(article.metaDescription || article.content, 100)}
          </p>
          <div className="flex items-center gap-3 text-xs text-gray-500">
            <span>{formatDate(article.createdAt)}</span>
            {article.views !== undefined && <span>• {article.views} views</span>}
          </div>
        </div>
      </Link>
    </article>
  );
};

// Ad Space Component
const AdSpace = ({ size = 'medium', className = '' }) => {
  const heights = {
    small: 'h-24',
    medium: 'h-64',
    large: 'h-96'
  };

  return (
    <div className={`bg-gray-100 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center ${heights[size]} ${className}`}>
      <div className="text-center text-gray-400">
        <div className="text-sm font-semibold mb-1">Advertisement</div>
        <div className="text-xs">Your ad here</div>
      </div>
    </div>
  );
};

// Main Component
export default function ArticleListPage() {
  const [state, setState] = useState({
    articles: [],
    categories: [],
    loading: true,
    error: null,
    page: 1,
    totalPages: 1,
    total: 0,
    searchQuery: '',
    searchInput: '',
    categorySlug: '',
    sortBy: 'createdAt',
    sortOrder: 'desc'
  });

  const limit = 12;

  const buildQueryParams = useCallback(() => {
    const params = new URLSearchParams();
    if (state.page > 1) params.set('page', state.page.toString());
    if (limit !== 12) params.set('limit', limit.toString());
    if (state.searchQuery) params.set('search', state.searchQuery);
    if (state.categorySlug) params.set('category', state.categorySlug);
    if (state.sortBy !== 'createdAt') params.set('sortBy', state.sortBy);
    if (state.sortOrder !== 'desc') params.set('sortOrder', state.sortOrder);
    return params.toString();
  }, [state.page, state.searchQuery, state.categorySlug, state.sortBy, state.sortOrder]);

  const fetchArticles = useCallback(async () => {
    try {
      setState(prev => ({ ...prev, loading: true, error: null }));
      const queryParams = buildQueryParams();
      const url = `/ClientApi/openapi/articles${queryParams ? `?${queryParams}` : ''}`;
      const response = await fetch(url);
      
      if (!response.ok) throw new Error('Failed to fetch articles');
      
      const data = await response.json();
      const articlesWithKeys = (data.articles || []).map((article, index) => ({
        ...article,
        _reactKey: `${article._id || 'unknown'}-${index}`,
        _id: article._id || `temp-${index}-${Date.now()}`
      }));
      
      setState(prev => ({
        ...prev,
        articles: articlesWithKeys,
        categories: data.categories || [],
        totalPages: data.totalPages || 1,
        total: data.total || 0,
        loading: false
      }));
    } catch (err) {
      setState(prev => ({
        ...prev,
        error: 'Failed to load articles',
        loading: false
      }));
    }
  }, [buildQueryParams]);

  useEffect(() => {
    fetchArticles();
  }, [fetchArticles]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setState(prev => ({ ...prev, searchQuery: prev.searchInput, page: 1 }));
  };

  const handleClearSearch = () => {
    setState(prev => ({ ...prev, searchInput: '', searchQuery: '', page: 1 }));
  };

  const handleCategoryChange = (e) => {
    const categoryId = e.target.value;
    if (categoryId) {
      const selected = state.categories.find(c => c.id === categoryId);
      if (selected) {
        setState(prev => ({ ...prev, categorySlug: selected.slug, page: 1 }));
      }
    } else {
      setState(prev => ({ ...prev, categorySlug: '', page: 1 }));
    }
  };

  const handleSortChange = (e) => {
    const [field, order] = e.target.value.split('-');
    setState(prev => ({ ...prev, sortBy: field, sortOrder: order, page: 1 }));
  };

  const handlePageChange = (newPage) => {
    setState(prev => ({ ...prev, page: newPage }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const featuredArticles = useMemo(() => state.articles.slice(0, 2), [state.articles]);
  const regularArticles = useMemo(() => state.articles.slice(2), [state.articles]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b">
        <div className="container mx-auto px-4 py-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-1">
            {state.searchQuery ? `Search: "${state.searchQuery}"` : 'Latest Articles'}
          </h1>
          <p className="text-gray-600">Expert device reviews and tech guides</p>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-12 gap-6">
          {/* Main Content */}
          <main className="col-span-12 lg:col-span-8">
            {/* Search & Filters */}
            <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
              <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-3">
                <div className="md:col-span-2">
                  <input
                    type="text"
                    placeholder="Search articles..."
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                    value={state.searchInput}
                    onChange={(e) => setState(prev => ({ ...prev, searchInput: e.target.value }))}
                  />
                </div>
                <select
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  value={state.categories.find(c => c.slug === state.categorySlug)?.id || ""}
                  onChange={handleCategoryChange}
                >
                  <option value="">All Categories</option>
                  {state.categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>{cat.name}</option>
                  ))}
                </select>
                <div className="flex gap-2">
                  <button type="submit" className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors">
                    Search
                  </button>
                  {state.searchQuery && (
                    <button type="button" onClick={handleClearSearch} className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors">
                      Clear
                    </button>
                  )}
                </div>
              </form>
            </div>

            {/* Featured Articles */}
            {!state.loading && featuredArticles.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                {featuredArticles.map((article) => (
                  <ArticleCard key={article._reactKey} article={article} featured={true} />
                ))}
              </div>
            )}

            {/* Ad Space 1 */}
            <AdSpace size="small" className="mb-6" />

            {/* Regular Articles */}
            {state.loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {[...Array(8)].map((_, i) => (
                  <div key={i} className="bg-white rounded-lg overflow-hidden animate-pulse">
                    <div className="h-48 bg-gray-200"></div>
                    <div className="p-4 space-y-3">
                      <div className="h-4 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-3 bg-gray-200 rounded w-full"></div>
                      <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : state.error ? (
              <div className="bg-red-50 border border-red-200 text-red-800 px-6 py-4 rounded-lg">
                {state.error}
              </div>
            ) : regularArticles.length === 0 ? (
              <div className="bg-yellow-50 border border-yellow-200 text-yellow-800 px-6 py-8 rounded-lg text-center">
                <p className="text-lg font-semibold">No articles found</p>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                  {regularArticles.slice(0, 4).map((article) => (
                    <ArticleCard key={article._reactKey} article={article} />
                  ))}
                </div>

                {/* Ad Space 2 */}
                {regularArticles.length > 4 && <AdSpace size="small" className="mb-6" />}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {regularArticles.slice(4).map((article) => (
                    <ArticleCard key={article._reactKey} article={article} />
                  ))}
                </div>
              </>
            )}

            {/* Pagination */}
            {state.totalPages > 1 && (
              <nav className="mt-8 flex justify-center gap-2">
                <button
                  onClick={() => state.page > 1 && handlePageChange(state.page - 1)}
                  disabled={state.page <= 1}
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Previous
                </button>
                <span className="px-4 py-2 text-sm font-medium">
                  Page {state.page} of {state.totalPages}
                </span>
                <button
                  onClick={() => state.page < state.totalPages && handlePageChange(state.page + 1)}
                  disabled={state.page >= state.totalPages}
                  className="px-4 py-2 text-sm font-medium rounded-lg bg-white border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Next
                </button>
              </nav>
            )}
          </main>

          {/* Sidebar */}
          <aside className="col-span-12 lg:col-span-4">
            {/* Sort Options */}
            <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
              <h3 className="font-bold text-gray-900 mb-3">Sort By</h3>
              <select
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                value={`${state.sortBy}-${state.sortOrder}`}
                onChange={handleSortChange}
              >
                <option value="createdAt-desc">Latest First</option>
                <option value="createdAt-asc">Oldest First</option>
                <option value="views-desc">Most Popular</option>
                <option value="title-asc">Title (A-Z)</option>
                <option value="title-desc">Title (Z-A)</option>
              </select>
            </div>

            {/* Ad Space - Sidebar */}
            <AdSpace size="large" className="mb-6" />

            {/* Categories Widget */}
            {state.categories.length > 0 && (
              <div className="bg-white rounded-lg shadow-sm p-4 mb-6">
                <h3 className="font-bold text-gray-900 mb-3">Categories</h3>
                <div className="space-y-2">
                  {state.categories.slice(0, 8).map((cat) => (
                    <button
                      key={cat.id}
                      onClick={() => {
                        setState(prev => ({ ...prev, categorySlug: cat.slug, page: 1 }));
                      }}
                      className={`block w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                        state.categorySlug === cat.slug
                          ? 'bg-purple-600 text-white'
                          : 'hover:bg-gray-100 text-gray-700'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Ad Space - Sidebar Bottom */}
            <AdSpace size="medium" />
          </aside>
        </div>
      </div>
    </div>
  );
}