'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { TrendingUp, ChevronDown, ChevronUp, Eye, Star, Smartphone, ArrowRight } from 'lucide-react';

const PopularComparisons = ({ initialComparisons = [], showTitle = true }) => {
  const [comparisons, setComparisons] = useState(initialComparisons);
  const [showAll, setShowAll] = useState(false);
  const [loading, setLoading] = useState(!initialComparisons.length);

  // Updated Brand Mapping for better SEO naming
  const generateSEODeviceName = useCallback((slug) => {
    const brandMapping = {
      'apple': 'Apple', 'samsung': 'Samsung', 'huawei': 'Huawei',
      'xiaomi': 'Xiaomi', 'oppo': 'OPPO', 'vivo': 'Vivo',
      'oneplus': 'OnePlus', 'google': 'Google', 'motorola': 'Motorola',
      'realme': 'Realme', 'nothing': 'Nothing', 'infinix': 'Infinix', 
      'tecno': 'Tecno', 'sony': 'Sony', 'nokia': 'Nokia'
    };

    return slug.split('-').map(word => {
      const lower = word.toLowerCase();
      if (brandMapping[lower]) return brandMapping[lower];
      // Force uppercase for specific technical terms
      if (['pro', 'max', 'plus', 'ultra', '5g', '4g', 'fe', 'se'].includes(lower)) {
        return word.toUpperCase();
      }
      return word.charAt(0).toUpperCase() + word.slice(1);
    }).join(' ');
  }, []);

  const processedComparisons = useMemo(() => {
    if (!Array.isArray(comparisons)) return [];
    
    return comparisons.map((comparison, index) => {
      const validSlugs = comparison.slugs?.filter(slug => slug && slug !== 'mobiles' && slug.length > 2) || [];
      
      if (validSlugs.length < 2 || comparison.comparisonKey?.includes('-vs-mobiles')) {
        return null;
      }

      const deviceNames = validSlugs.map(generateSEODeviceName);
      const displayTitle = deviceNames.join(' vs ');
      
      return {
        ...comparison,
        validSlugs,
        deviceNames,
        displayTitle,
        comparisonUrl: `/compare/${validSlugs.join('-vs-')}`,
        // Added SEO Title for the anchor tag 'title' attribute
        seoTitle: `${displayTitle} Size and Specifications Comparison`,
        isTrending: comparison.count > 10,
        rank: index + 1
      };
    }).filter(Boolean);
  }, [comparisons, generateSEODeviceName]);

  const trendingComparisons = useMemo(() => {
    const now = new Date();
    return processedComparisons
      .filter(comp => {
        const updatedAt = new Date(comp.updatedAt || Date.now());
        const daysDiff = (now - updatedAt) / (1000 * 60 * 60 * 24);
        return daysDiff <= 14 && comp.count >= 5; 
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 6); 
  }, [processedComparisons]);

  const displayComparisons = useMemo(() => {
    const trendingIds = new Set(trendingComparisons.map(t => t._id));
    const list = processedComparisons.filter(c => !trendingIds.has(c._id));
    return showAll ? list : list.slice(0, 12);
  }, [processedComparisons, trendingComparisons, showAll]);

  const fetchComparisons = useCallback(async () => {
    try {
      setLoading(true);
      const response = await fetch('/ClientApi/openapi/comparisons?limit=40&top=40');
      const data = await response.json();
      
      if (data.success) {
        setComparisons(data.data);
      }
    } catch (error) {
      console.error('Error fetching comparisons:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!initialComparisons.length) {
      fetchComparisons();
    }
  }, [fetchComparisons, initialComparisons.length]);

  const trackClick = (comparison) => {
    if (comparison.validSlugs.length >= 2) {
      fetch('/ClientApi/openapi/comparisons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slugs: comparison.validSlugs }),
      }).catch(err => console.error('Analytics error:', err));
    }
  };

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        {[...Array(4)].map((_, i) => (
          <div key={i} className="h-32 bg-gray-100 rounded-xl animate-pulse"></div>
        ))}
      </div>
    );
  }

  return (
    <section className="space-y-8 mt-8">
      {/* 1. Trending Section */}
      {trendingComparisons.length > 0 && (
        <div className="bg-gradient-to-br from-indigo-50 via-purple-50 to-white rounded-2xl p-6 border border-purple-100 shadow-sm">
          <div className="flex items-center gap-3 mb-5">
            <div className="bg-white p-2 rounded-full shadow-sm">
              <TrendingUp className="w-5 h-5 text-purple-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900">Trending Phone Comparisons</h3>
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {trendingComparisons.map((comparison) => (
              <Link 
                key={`trending-${comparison._id}`}
                href={comparison.comparisonUrl}
                title={comparison.seoTitle}
                onClick={() => trackClick(comparison)}
                className="group relative bg-white p-4 rounded-xl border border-purple-100 shadow-sm hover:shadow-md transition-all duration-300 flex items-start gap-4"
              >
                <div className="flex-shrink-0 flex items-center justify-center w-10 h-10 rounded-full bg-purple-50 text-purple-600 font-bold text-xs group-hover:bg-purple-600 group-hover:text-white transition-colors mt-1">
                  VS
                </div>
                
                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  {comparison.deviceNames.map((name, idx) => (
                    <React.Fragment key={idx}>
                      <h4 className="text-sm font-semibold text-gray-900 truncate group-hover:text-purple-700 transition-colors">
                        {name}
                      </h4>
                      {idx < comparison.deviceNames.length - 1 && (
                        <div className="text-[10px] text-gray-400 font-medium uppercase tracking-wider my-0.5 ml-1">
                          vs
                        </div>
                      )}
                    </React.Fragment>
                  ))}
                </div>

                <div className="absolute top-2 right-2 flex items-center text-xs text-gray-400">
                  <Eye className="w-3 h-3 mr-1" /> {comparison.count}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* 2. Main Popular Comparisons */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {showTitle && (
          <div className="p-6 border-b border-gray-100 bg-gray-50/50">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                <Star className="w-5 h-5 text-yellow-500 fill-yellow-500" />
                Popular Phone Size Comparisons
              </h2>
              <span className="text-xs font-medium px-3 py-1 bg-gray-100 text-gray-600 rounded-full">
                {processedComparisons.length} Comparisons
              </span>
            </div>
          </div>
        )}

        <div className="p-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {displayComparisons.map((comparison, index) => (
              <Link
                key={`popular-${comparison._id}-${index}`}
                href={comparison.comparisonUrl}
                title={`Compare ${comparison.displayTitle} size and dimensions`}
                onClick={() => trackClick(comparison)}
                className="group block p-4 rounded-xl border border-gray-100 hover:border-blue-200 hover:bg-blue-50/30 transition-all duration-200 relative overflow-hidden"
              >
                <div className="absolute top-0 right-0 bg-gray-100 text-gray-500 text-[10px] font-bold px-2 py-1 rounded-bl-lg group-hover:bg-blue-100 group-hover:text-blue-600 transition-colors">
                  #{comparison.rank}
                </div>

                <div className="flex flex-col h-full justify-between gap-3">
                    <div className="space-y-1">
                      {comparison.deviceNames.map((name, idx) => (
                        <div key={idx}>
                          <div className="flex items-center gap-2 text-gray-800 font-medium text-sm">
                            <Smartphone className="w-4 h-4 text-gray-400 flex-shrink-0" />
                            <span className="truncate">{name}</span>
                          </div>
                          {idx < comparison.deviceNames.length - 1 && (
                            <div className="flex items-center gap-2 text-gray-400 text-xs pl-6 py-0.5">
                              <span>vs</span>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center text-xs font-semibold text-blue-600 opacity-0 group-hover:opacity-100 transition-opacity transform translate-y-2 group-hover:translate-y-0 mt-2">
                      Compare Size & Specs <ArrowRight className="w-3 h-3 ml-1" />
                    </div>
                </div>
              </Link>
            ))}
          </div>

          {processedComparisons.length > 12 && (
            <div className="mt-8 text-center border-t border-gray-100 pt-6">
              <button
                onClick={() => setShowAll(!showAll)}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-white border border-gray-200 text-gray-700 rounded-full hover:bg-gray-50 hover:border-gray-300 transition-all text-sm font-medium shadow-sm"
              >
                {showAll ? (
                  <>Show Fewer Comparisons <ChevronUp className="w-4 h-4" /></>
                ) : (
                  <>View All Phone Comparisons <ChevronDown className="w-4 h-4" /></>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default PopularComparisons;