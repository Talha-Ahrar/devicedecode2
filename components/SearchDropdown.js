'use client';
import { useState, useEffect, useRef, useCallback } from 'react';
import { Search, Smartphone, X, Loader2, Clock, TrendingUp } from 'lucide-react';
import { useRouter } from 'next/navigation';

const SearchDropdown = () => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [recentSearches, setRecentSearches] = useState([]);
  const [trending, setTrending] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);

  const wrapperRef = useRef(null);
  const inputRef = useRef(null);
  const debounceRef = useRef(null);
  const requestRef = useRef(null);
  const cacheRef = useRef(new Map());
  const router = useRouter();

  const getFullName = (item) => {
    const joinedName = [item?.brand, item?.model].filter(Boolean).join(' ').trim();
    return item?.fullName?.trim() || joinedName || item?.title || item?.slug?.replace(/-/g, ' ') || 'Mobile phone';
  };

  // Load recent searches & trending on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('dd_recent_search');
      if (saved) setRecentSearches(JSON.parse(saved));
    } catch { /* ignore */ }

    // Fetch trending (cached)
    fetch('/ClientApi/openapi/mobile-trends')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.data?.trendingPhones) {
          setTrending(data.data.trendingPhones.slice(0, 4));
        }
      })
      .catch(() => {});

    const handleClickOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) setIsOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      clearTimeout(debounceRef.current);
      requestRef.current?.abort();
      requestRef.current = null;
    };
  }, []);

  // Save to recent searches - only store minimal data (no large base64 images)
  const saveRecent = useCallback((item) => {
    const minimalItem = {
      slug: item.slug,
      brand: item.brand,
      model: item.model
    };
    const newRecent = [minimalItem, ...recentSearches.filter(h => h.slug !== item.slug)].slice(0, 5);
    setRecentSearches(newRecent);
    try {
      localStorage.setItem('dd_recent_search', JSON.stringify(newRecent));
    } catch (error) {
      console.error('Unable to save recent searches:', error);
    }
  }, [recentSearches]);

  const removeRecent = (e, slug) => {
    e.stopPropagation();
    const newRecent = recentSearches.filter(h => h.slug !== slug);
    setRecentSearches(newRecent);
    localStorage.setItem('dd_recent_search', JSON.stringify(newRecent));
  };

  const clearAllRecent = () => {
    setRecentSearches([]);
    localStorage.removeItem('dd_recent_search');
  };

  // Fast search with cache
  const fetchResults = useCallback(async (val) => {
    if (val.length < 2) {
      setResults([]);
      setIsLoading(false);
      return;
    }

    const cleanVal = val.toLowerCase().replace(/\s+/g, '');

    // Check cache first
    if (cacheRef.current.has(cleanVal)) {
      setResults(cacheRef.current.get(cleanVal));
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();
    requestRef.current = controller;
    let timedOut = false;
    const timeout = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 10000);
    setIsLoading(true);
    try {
      const res = await fetch(`/ClientApi/openapi/mobile-search?q=${encodeURIComponent(cleanVal)}`, {
        headers: { 'Accept': 'application/json' },
        signal: controller.signal,
      });

      const data = await res.json();
      if (!res.ok || !data.success || !Array.isArray(data.data)) {
        throw new Error(data.error || `Search request failed (${res.status})`);
      }
      if (requestRef.current !== controller || controller.signal.aborted) return;
      cacheRef.current.set(cleanVal, data.data);
      setResults(data.data);
    } catch (error) {
      if (requestRef.current === controller && (!controller.signal.aborted || timedOut)) {
        console.error('Phone search failed:', error);
        setSearchError(true);
      }
    } finally {
      clearTimeout(timeout);
      if (requestRef.current === controller) {
        requestRef.current = null;
        setIsLoading(false);
      }
    }
  }, []);

  const updateQuery = (val) => {
    clearTimeout(debounceRef.current);
    requestRef.current?.abort();
    requestRef.current = null;
    setQuery(val);
    setIsOpen(true);
    setSelectedIndex(-1);
    setResults([]);
    setSearchError(false);

    if (val.length >= 2) {
      setIsLoading(true);
      debounceRef.current = setTimeout(() => fetchResults(val), 350);
    } else {
      setResults([]);
      setIsLoading(false);
    }
  };

  const handleSelect = (item) => {
    clearTimeout(debounceRef.current);
    requestRef.current?.abort();
    requestRef.current = null;
    setIsLoading(false);
    saveRecent(item);
    setQuery('');
    setIsOpen(false);
    router.push(`/mobiles/${item.slug}`);
  };

  const handleKeyDown = (e) => {
    if (!isOpen) return;
    const list = query.length < 2 ? [...recentSearches, ...trending] : results;
    if (!list.length) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => (prev < list.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => (prev > 0 ? prev - 1 : list.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (selectedIndex >= 0 && list[selectedIndex]) handleSelect(list[selectedIndex]);
    } else if (e.key === 'Escape') {
      setIsOpen(false);
    }
  };

  const showDropdown = query.length < 2 ? (recentSearches.length > 0 || trending.length > 0) : true;

  return (
    <div ref={wrapperRef} className="relative w-full max-w-[260px]">
      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
        <input
          ref={inputRef}
          type="text"
          className="w-full pl-8 pr-7 py-1.5 bg-white border border-gray-200 rounded-lg text-[13px] leading-5 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent placeholder-gray-400"
          placeholder="Search phones..."
          value={query}
          onChange={(e) => updateQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsOpen(true)}
        />
        <div className="absolute right-2 top-1/2 -translate-y-1/2">
          {isLoading ? (
            <Loader2 className="h-4 w-4 text-indigo-500 animate-spin" />
          ) : query ? (
            <button onClick={() => { updateQuery(''); inputRef.current?.focus(); }} aria-label="Clear search">
              <X className="h-4 w-4 text-gray-400 hover:text-gray-600" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Dropdown */}
      {isOpen && showDropdown && (
        <div className="absolute left-0 mt-1 w-[min(22rem,calc(100vw-1rem))] min-w-full bg-white rounded-lg shadow-md border border-gray-100 overflow-hidden max-h-80 overflow-y-auto z-50">

          {/* Recent Searches */}
          {query.length < 2 && recentSearches.length > 0 && (
            <div>
              <div className="px-3 py-2 bg-gray-50 flex items-center justify-between">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1">
                  <Clock size={10} /> Recent
                </span>
                <button onClick={clearAllRecent} className="text-[11px] text-gray-400 hover:text-gray-600">
                  Clear
                </button>
              </div>
              {recentSearches.map((item, idx) => (
                <div
                  key={item.slug}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`px-3 py-2 flex items-center justify-between cursor-pointer ${selectedIndex === idx ? 'bg-indigo-50' : 'hover:bg-gray-50'}`}
                >
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 bg-gray-100 rounded overflow-hidden flex-shrink-0">
                      <Smartphone className="w-full h-full p-1.5 text-gray-300" />
                    </div>
                    <span className="min-w-0 break-words text-[13px] leading-snug text-gray-700">
                      {getFullName(item)}
                    </span>
                  </div>
                  <button onClick={(e) => removeRecent(e, item.slug)} className="p-1 hover:bg-gray-200 rounded">
                    <X className="h-3 w-3 text-gray-400" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Trending */}
          {query.length < 2 && trending.length > 0 && (
            <div>
              <div className="px-3 py-2 bg-gray-50">
                <span className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1">
                  <TrendingUp size={10} /> Trending
                </span>
              </div>
              {trending.map((item, idx) => (
                <div
                  key={item.slug}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(recentSearches.length + idx)}
                  className={`px-3 py-2 flex items-center gap-2 cursor-pointer ${selectedIndex === recentSearches.length + idx ? 'bg-indigo-50' : 'hover:bg-gray-50'}`}
                >
                  <div className="w-7 h-7 bg-gray-100 rounded overflow-hidden flex-shrink-0">
                    <Smartphone className="w-full h-full p-1.5 text-gray-300" />
                  </div>
                  <div>
                    <span className="min-w-0 break-words text-[13px] leading-snug text-gray-700">
                      {getFullName(item)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Search Results */}
          {query.length >= 2 && (
            <div>
              {searchError ? (
                <div className="p-4 text-center text-xs text-gray-600" role="alert">
                  <p>Search is temporarily unavailable.</p>
                  <button
                    type="button"
                    className="mt-2 text-blue-600 hover:underline"
                    onClick={() => { setSearchError(false); fetchResults(query); }}
                  >
                    Try again
                  </button>
                </div>
              ) : results.length > 0 ? results.map((item, idx) => (
                <div
                  key={item._id || item.slug}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`px-3 py-2 flex items-center gap-2 cursor-pointer ${selectedIndex === idx ? 'bg-indigo-50' : 'hover:bg-gray-50'}`}
                >
                  <div className="w-7 h-7 bg-gray-100 rounded overflow-hidden flex-shrink-0">
                    <Smartphone className="w-full h-full p-1.5 text-gray-300" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-[13px] font-medium leading-snug text-gray-900">
                      {getFullName(item)}
                    </p>
                  </div>
                </div>
              )) : !isLoading && (
                <div className="p-4 text-center">
                  <Smartphone className="h-6 w-6 mx-auto mb-1 text-gray-300" />
                  <p className="text-xs text-gray-500">No phones found</p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default SearchDropdown;
