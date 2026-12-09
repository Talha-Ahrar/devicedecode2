'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, X } from 'lucide-react';

export default function ArticleSearchForm({ initialSearch = '' }) {
  const [query, setQuery] = useState(initialSearch);
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleSubmit = (e) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());

    if (query.trim()) {
      params.set('search', query.trim());
    } else {
      params.delete('search');
    }
    params.delete('page'); // Reset to page 1 on new search

    const qs = params.toString();
    router.push(`/articles${qs ? `?${qs}` : ''}`);
  };

  const handleClear = () => {
    setQuery('');
    const params = new URLSearchParams(searchParams.toString());
    params.delete('search');
    params.delete('page');
    const qs = params.toString();
    router.push(`/articles${qs ? `?${qs}` : ''}`);
  };

  return (
    <form onSubmit={handleSubmit} className="flex w-full md:w-72">
      <div className="relative flex-grow">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search articles..."
          className="w-full px-4 py-2 bg-white/10 border border-indigo-400/30 rounded-l text-white placeholder-indigo-200 text-sm focus:outline-none focus:border-white/50 transition-colors"
        />
        {query && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-indigo-200 hover:text-white"
          >
            <X size={14} />
          </button>
        )}
      </div>
      <button
        type="submit"
        className="px-4 py-2 bg-white text-indigo-700 font-semibold text-sm rounded-r hover:bg-indigo-50 transition-colors flex items-center gap-1"
      >
        <Search size={14} />
      </button>
    </form>
  );
}
