'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Loader2, Plus, X, History, Trash2, Smartphone, TrendingUp } from 'lucide-react';

const SearchComponent = ({ onSelect, currentSlugs = [] }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [trending, setTrending] = useState([]);
  
  const searchRef = useRef(null);
  const searchTimeout = useRef(null);
  const inputRef = useRef(null);
  const cacheRef = useRef(new Map()); // In-memory cache for search results

  // 1. Initialize cache from localStorage on mount + load trending
  useEffect(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('compare_search_history');
        if (stored) {
          const parsed = JSON.parse(stored).slice(0, 5); // Keep top 5
          setHistory(parsed);
        }
        
        // Load search cache from localStorage
        const searchCache = localStorage.getItem('compare_search_cache_v2');
        if (searchCache) {
          const cached = JSON.parse(searchCache);
          Object.entries(cached).forEach(([key, val]) => {
            cacheRef.current.set(key, val);
          });
        }
      } catch (e) { console.error('Cache init error', e); }
    }
    fetch('/ClientApi/openapi/mobile-trends')
      .then(res => res.json())
      .then(data => {
        if (data?.success && data?.data?.trendingPhones) {
          setTrending(data.data.trendingPhones.slice(0, 6));
        }
      })
      .catch(() => {});
    if (inputRef.current) inputRef.current.focus();
  }, []);

  // 2. Add to History with useCallback - minimal data only (no large images)
  const addToHistory = useCallback((model) => {
    const newItem = {
      slug: model.slug,
      displayName: model.displayName
    };

    // Remove duplicates and add to top
    const newHistory = [newItem, ...history.filter(h => h.slug !== model.slug)].slice(0, 5);
    setHistory(newHistory);
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('compare_search_history', JSON.stringify(newHistory));
      } catch (e) { console.error('History save error', e); }
    }
  }, [history]);

  // 3. Clear History with useCallback
  const clearHistory = useCallback((e) => {
    if (e) e.stopPropagation();
    setHistory([]);
    if (typeof window !== 'undefined') {
      try {
        localStorage.removeItem('compare_search_history');
      } catch (e) { console.error('History clear error', e); }
    }
  }, []);

  // 3. Handle Click Outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setTimeout(() => {
            setSearchResults([]);
            setShowHistory(false);
        }, 200); 
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      if (searchTimeout.current) clearTimeout(searchTimeout.current);
    };
  }, []);

  const filterSelected = useCallback((groups) => groups
    .map(group => ({
      brand: group.brand,
      models: group.models.filter(model => !currentSlugs.includes(model.slug))
    }))
    .filter(group => group.models.length > 0), [currentSlugs]);

  // 4. Search API Logic with Caching
  const performSearch = useCallback(async (term) => {
    if (!term.trim()) {
      setSearchResults([]);
      setLoading(false);
      return;
    }

    const cacheKey = term.toLowerCase().trim();
    
    // Check in-memory cache first (instant retrieval)
    if (cacheRef.current.has(cacheKey)) {
      const cached = filterSelected(cacheRef.current.get(cacheKey));
      setSearchResults(cached);
      setShowHistory(false);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      
      // Fetch with 5-second timeout for fast failure
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 5000);
      
      const response = await fetch('/ClientApi/openapi/comparesearch/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: term }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);
      if (!response.ok) throw new Error('Search failed');
      const data = await response.json();
      
      if (!data.success) {
         setSearchResults([]);
         return;
      }

      // Store minimal, unfiltered fields (selection filter is applied at display time)
      const minimalResults = (data.results || []).map(group => ({
        brand: group.brand,
        models: group.models.map(model => ({
          slug: model.slug,
          displayName: model.displayName,
          ramStorage: model.ramStorage
        }))
      }));
      const transformedResults = filterSelected(minimalResults);

      // Don't cache empty responses
      if (minimalResults.length === 0) {
        setSearchResults([]);
        return;
      }

      // Save to in-memory cache
      cacheRef.current.set(cacheKey, minimalResults);
      
      // Save to localStorage with quota-safe fallback
      if (typeof window !== 'undefined') {
        try {
          const cacheObj = Object.fromEntries(
            Array.from(cacheRef.current.entries())
              .slice(-25) // Keep latest 25 searches to avoid quota
          );
          localStorage.setItem('compare_search_cache_v2', JSON.stringify(cacheObj));
        } catch {
          // If quota exceeded, shrink further and retry once
          try {
            const fallbackObj = Object.fromEntries(
              Array.from(cacheRef.current.entries())
                .slice(-10)
            );
            localStorage.setItem('compare_search_cache_v2', JSON.stringify(fallbackObj));
          } catch {
            // Skip caching if still over quota
            console.warn('Cache save skipped (quota exceeded)');
          }
        }
      }

      setSearchResults(transformedResults);
      setShowHistory(false); // Hide history when showing results
    } catch (err) {
      console.error('Search error:', err);
      setSearchResults([]);
    } finally {
      setLoading(false);
    }
  }, [filterSelected]);

  // 5. Debounce Handler - 60ms for fast response
  const handleSearch = (term) => {
    setSearchTerm(term);
    
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    
    if (term.trim().length < 2) {
        setSearchResults([]);
        setLoading(false);
        setShowHistory(true); // Show history if input cleared
        return;
    }
    
    setLoading(true);
    setShowHistory(false);

    // 60ms Debounce for snappy feel
    searchTimeout.current = setTimeout(() => {
      performSearch(term);
    }, 60);
  };

  // 6. Handle Selection with useCallback
  const handleSelect = useCallback((model) => {
    addToHistory(model);
    onSelect(model);
    setSearchTerm('');
    setSearchResults([]);
    setShowHistory(false);
    if (inputRef.current) inputRef.current.focus();
  }, [addToHistory, onSelect]);

  // 7. Clear Search with useCallback
  const handleClearSearch = useCallback(() => {
    setSearchTerm('');
    setSearchResults([]);
    setShowHistory(true);
    if (inputRef.current) inputRef.current.focus();
  }, []);

  return (
    <section ref={searchRef} className="relative w-full" role="search" aria-label="Mobile device search tool">
      {/* Sticky Input */}
      <div className="sticky top-0 bg-white z-20 pb-3">
        <div className="relative">
          <div className="absolute left-3 top-1/2 transform -translate-y-1/2 pointer-events-none" aria-hidden="true">
            <Smartphone className="w-5 h-5 text-gray-400" />
          </div>
          
          <input
            ref={inputRef}
            type="text"
            placeholder="Search brand or model ... "
            className="w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg text-base focus:outline-none focus:ring-2 focus:ring-blue-500 shadow-sm"
            value={searchTerm}
            onChange={(e) => handleSearch(e.target.value)}
            onFocus={() => {
              if (!searchTerm && (history.length > 0 || trending.length > 0)) setShowHistory(true);
            }}
            autoComplete="off"
            aria-label="Search for mobile phone brand or model name"
            aria-autocomplete="list"
            aria-controls="search-results-list"
          />

          {loading ? (
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2" aria-hidden="true">
              <Loader2 className="w-5 h-5 animate-spin text-blue-500" />
            </div>
          ) : searchTerm ? (
            <button 
              onClick={handleClearSearch}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
              aria-label="Clear search term"
            >
              <X className="w-5 h-5" />
            </button>
          ) : null}
        </div>
      </div>

      {/* HISTORY + TRENDING DROPDOWN */}
      {showHistory && !searchTerm && (history.length > 0 || trending.length > 0) && (
         <article className="bg-white rounded-lg border border-gray-200 mt-1 absolute w-full z-30 shadow-xl overflow-hidden" role="region" aria-label="Recent and trending phones">
            {history.length > 0 && (
              <>
                <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-b border-gray-100">
                    <h3 className="text-xs font-bold text-gray-500 uppercase flex items-center gap-1">
                        <History className="w-3 h-3" aria-hidden="true" /> Recent Searches
                    </h3>
                    <button 
                      onClick={clearHistory} 
                      className="text-xs text-red-500 hover:text-red-700 flex items-center gap-1"
                      aria-label="Clear all recent searches"
                    >
                        <Trash2 className="w-3 h-3" aria-hidden="true" /> Clear
                    </button>
                </div>
                {history.map((item, idx) => (
                    <article
                        key={`hist-${item.slug}-${idx}`}
                        className="px-4 py-3 hover:bg-gray-50 cursor-pointer flex items-center gap-3 border-b border-gray-50 last:border-0"
                        onClick={() => handleSelect(item)}
                        role="option"
                        aria-selected={false}
                    >
                        <div className="relative w-8 h-8 flex-shrink-0 bg-white rounded border border-gray-100 overflow-hidden flex items-center justify-center" aria-hidden="true">
                            <Smartphone className="w-4 h-4 text-gray-300" />
                        </div>
                        <span className="text-sm text-gray-700">{item.displayName}</span>
                    </article>
                ))}
              </>
            )}

            {trending.length > 0 && (
              <>
                <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-b border-gray-100">
                  <h3 className="text-xs font-bold text-gray-500 uppercase flex items-center gap-1">
                    <TrendingUp className="w-3 h-3" aria-hidden="true" /> Trending
                  </h3>
                </div>
                {trending.map((item, idx) => {
                  const displayName = item.displayName || `${item.brand || ''} ${item.model || ''}`.trim();
                  return (
                    <article
                      key={`trend-${item.slug}-${idx}`}
                      className="px-4 py-3 hover:bg-gray-50 cursor-pointer flex items-center gap-3 border-b border-gray-50 last:border-0"
                      onClick={() => handleSelect({
                        slug: item.slug,
                        displayName,
                        ramStorage: item.ramStorage
                      })}
                      role="option"
                      aria-selected={false}
                    >
                      <div className="relative w-8 h-8 flex-shrink-0 bg-white rounded border border-gray-100 overflow-hidden flex items-center justify-center" aria-hidden="true">
                        <Smartphone className="w-4 h-4 text-gray-300" />
                      </div>
                      <span className="text-sm text-gray-700">{displayName}</span>
                    </article>
                  );
                })}
              </>
            )}
         </article>
      )}

      {/* RESULTS DROPDOWN */}
      {(searchResults.length > 0 || (searchTerm && loading)) && (
        <article 
          className="bg-white rounded-lg border border-gray-200 max-h-[60vh] overflow-y-auto mt-1 absolute w-full z-30 shadow-2xl scrollbar-thin scrollbar-thumb-gray-300" 
          id="search-results-list"
          role="listbox"
          aria-label="Search results"
          aria-live="polite"
        >
            
            {/* Loading Indicator */}
            {searchTerm && loading && searchResults.length === 0 && (
                <div className="p-6 flex items-center justify-center text-gray-500 animate-pulse" role="status" aria-live="assertive">
                    Searching devices...
                </div>
            )}

            {/* Render Results */}
            {searchResults.map((brandGroup, brandIndex) => (
                <section key={`brand-${brandGroup.brand}-${brandIndex}`} className={brandIndex > 0 ? 'border-t border-gray-100' : ''}>
                    <h4 className="px-4 py-2 bg-gray-50 font-bold text-xs uppercase tracking-wider text-gray-500 sticky top-0 z-10">
                        {brandGroup.brand}
                    </h4>
                    
                    {brandGroup.models.map((model, modelIndex) => (
                        <article
                            key={`${brandGroup.brand}-${model.slug}-${modelIndex}`}
                            className="px-4 py-3 hover:bg-blue-50 cursor-pointer flex items-center gap-3 transition-colors border-b border-gray-50 last:border-b-0"
                            onClick={() => handleSelect(model)}
                            role="option"
                            aria-selected={false}
                        >
                            {/* Thumbnail Icon - images removed to reduce payload */}
                            <div className="relative w-10 h-10 flex-shrink-0 bg-white rounded-md border border-gray-100 overflow-hidden flex items-center justify-center" aria-hidden="true">
                                <Smartphone className="w-5 h-5 text-gray-300" />
                            </div>

                            <div className="flex-1 min-w-0">
                                <h5 className="text-sm font-medium text-gray-900 truncate">
                                    {model.displayName}
                                </h5>
                                {model.ramStorage && model.ramStorage.length > 0 && (
                                    <dl className="text-xs text-gray-500 mt-0.5 truncate">
                                        <dt className="hidden">Specifications</dt>
                                        <dd>
                                            {model.ramStorage[0].ram}GB RAM / {model.ramStorage[0].storage}GB
                                        </dd>
                                    </dl>
                                )}
                            </div>

                            <button 
                              className="p-1 rounded-full text-blue-600 hover:bg-blue-100"
                              aria-label={`Add ${model.displayName} to comparison`}
                            >
                                <Plus className="w-5 h-5" aria-hidden="true" />
                            </button>
                        </article>
                    ))}
                </section>
            ))}
        </article>
      )}

      {/* No Results */}
      {searchTerm && !loading && searchResults.length === 0 && searchTerm.length >= 2 && (
        <article className="bg-white rounded-lg border border-gray-200 p-8 text-center mt-2 absolute w-full z-30 shadow-xl" role="status">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-gray-100 mb-3" aria-hidden="true">
             <Smartphone className="w-6 h-6 text-gray-400" />
          </div>
          <h4 className="text-gray-900 font-medium">No devices found</h4>
          <p className="text-sm text-gray-500 mt-1">
            Try searching for the exact model name.
          </p>
        </article>
      )}
    </section>
  );
};

export default SearchComponent;