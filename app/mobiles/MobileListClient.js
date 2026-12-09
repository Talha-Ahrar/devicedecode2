'use client';

import { Fragment, useState, useEffect, useRef, useCallback, memo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import useSWR from 'swr';
import {
  Loader2, Filter, X, ArrowUpDown, WifiOff, Smartphone,
  Search, Grid3X3, LayoutGrid, ChevronDown
} from 'lucide-react';
import { MobileCard } from '@/components/MobileCard';
import SearchDropdown from '@/components/SearchDropdown';

// Lazy load AdUnit for performance
const AdUnit = dynamic(() => import('@/components/AdUnit'), {
  loading: () => <div className="h-[100px] bg-gray-50 rounded-xl animate-pulse" />,
  ssr: false
});

// Optimized fetcher with retry logic
const fetcher = async (url) => {
  const timeout = url.includes('sort=favorites') ? 20000 : 10000;
  let attempts = 0;

  while (attempts < 2) {
    try {
      attempts++;
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      const response = await fetch(url, {
        signal: controller.signal,
        headers: { 'Cache-Control': 'max-age=300' }
      });

      clearTimeout(timeoutId);
      const data = await response.json();

      if (!response.ok || data.success === false) {
        throw new Error(data?.message || `HTTP Error ${response.status}`);
      }
      return data;
    } catch (error) {
      if (attempts >= 2) {
        return { success: false, data: [], pagination: { totalItems: 0 }, error: error.message };
      }
      await new Promise(r => setTimeout(r, 500));
    }
  }
};

// Filter pill component
const FilterPill = memo(({ label, value, onClear }) => (
  <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-blue-50 text-blue-700 text-xs font-semibold rounded-full">
    {label}: {value}
    <button onClick={onClear} className="ml-1 hover:text-blue-900">
      <X className="w-3 h-3" />
    </button>
  </span>
));
FilterPill.displayName = 'FilterPill';

// Select component
const FilterSelect = memo(({ label, value, onChange, options, placeholder = "All" }) => (
  <div className="space-y-1">
    <label className="text-[10px] font-bold text-gray-500 uppercase tracking-wide">{label}</label>
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all appearance-none cursor-pointer hover:border-gray-300"
    >
      <option value="">{placeholder}</option>
      {options.map(opt => (
        <option key={typeof opt === 'object' ? opt.value : opt} value={typeof opt === 'object' ? opt.value : opt}>
          {typeof opt === 'object' ? opt.label : opt}
        </option>
      ))}
    </select>
  </div>
));
FilterSelect.displayName = 'FilterSelect';

export default function MobileListClient({ initialMobiles = [], initialBrands = [], initialPagination = {}, initialPage = 1, initialParams = {} }) {
  const [mobiles, setMobiles] = useState(initialMobiles);
  const [brands] = useState(initialBrands);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(initialPage * 12 < (initialPagination?.totalItems || 0));
  const [page, setPage] = useState(initialPage);
  const [showFilters, setShowFilters] = useState(false);
  const [sortBy, setSortBy] = useState(initialParams?.sort || 'latest');
  const [totalItems, setTotalItems] = useState(initialPagination?.totalItems || 0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [gridSize, setGridSize] = useState('normal');

  const [filters, setFilters] = useState({
    search: initialParams?.search || '', ram: initialParams?.ram || '',
    storage: initialParams?.storage || '', priceRange: initialParams?.priceRange || '',
    brand: initialParams?.brand || '', year: initialParams?.year || '',
    releaseStatus: initialParams?.releaseStatus || ''
  });

  const searchParams = useSearchParams();
  const router = useRouter();
  const observer = useRef(null);
  const initialRenderRef = useRef(true);

  const ITEMS_PER_PAGE = 12;
  const currentYear = new Date().getFullYear();

  // Filter Options
  const ramOptions = ['4GB', '6GB', '8GB', '12GB', '16GB', '24GB'];
  const storageOptions = ['64GB', '128GB', '256GB', '512GB', '1TB'];
  const priceRanges = [
    { label: 'Under $200', value: '0-200' },
    { label: '$200 - $400', value: '200-400' },
    { label: '$400 - $600', value: '400-600' },
    { label: '$600 - $800', value: '600-800' },
    { label: '$800+', value: '800-9999' }
  ];
  const yearOptions = Array.from({ length: 6 }, (_, i) => currentYear + 1 - i);

  const sortOptions = [
    { label: 'Latest Release', value: 'latest' },
    { label: 'Coming Soon', value: 'coming-soon' },
    { label: 'Most Viewed', value: 'views' },
    { label: 'Most Favorited', value: 'favorites' },
    { label: 'Price: Low to High', value: 'price-asc' },
    { label: 'Price: High to Low', value: 'price-desc' },
  ];

  // Build API params
  const getApiParams = useCallback((currentPage = page) => {
    const apiParams = new URLSearchParams();
    apiParams.set('page', currentPage.toString());
    apiParams.set('limit', ITEMS_PER_PAGE.toString());
    apiParams.set('sort', sortBy);
    Object.entries(filters).forEach(([key, value]) => {
      if (value && value !== '') apiParams.set(key, value);
    });
    return apiParams.toString();
  }, [filters, sortBy, page]);

  // Fetch mobiles
  const mobilesUrl = `/ClientApi/openapi/mobileslist?${getApiParams(page)}`;

  const { mutate } = useSWR(
    initialRenderRef.current ? null : mobilesUrl,
    fetcher,
    {
      revalidateOnFocus: false,
      keepPreviousData: true,
      dedupingInterval: 30000,
      onSuccess: (data) => {
        if (data?.success) {
          if (page === 1) {
            setMobiles(data.data || []);
            setLoading(false);
          } else {
            const newMobiles = (data.data || []).filter(n => !mobiles.some(p => p._id === n._id));
            setMobiles(prev => [...prev, ...newMobiles]);
            setIsLoadingMore(false);
          }
          setTotalItems(data.pagination?.totalItems || 0);
          setHasMore((data.pagination?.currentPage * data.pagination?.itemsPerPage) < data.pagination?.totalItems);
          setError(null);
        } else {
          setError(data?.error || 'Failed to load data');
          setLoading(false);
        }
      },
      onError: () => {
        setError('Failed to fetch data. Please check connection.');
        setLoading(false);
        setIsLoadingMore(false);
      }
    }
  );

  // URL sync on mount
  useEffect(() => {
    const p = searchParams;
    const urlFilters = {
      brand: p.get('brand') || '',
      ram: p.get('ram') || '',
      storage: p.get('storage') || '',
      priceRange: p.get('priceRange') || '',
      year: p.get('year') || '',
      releaseStatus: p.get('releaseStatus') || '',
      search: p.get('search') || ''
    };

    const hasFilters = Object.values(urlFilters).some(Boolean);
    if (hasFilters) {
      setFilters(urlFilters);
      setShowFilters(true);
    }

    const sortParam = p.get('sort');
    if (sortParam) setSortBy(sortParam);

    initialRenderRef.current = false;
  }, [searchParams]);

  // Update URL
  const updateURL = (newFilters, newSort) => {
    const params = new URLSearchParams();
    Object.entries(newFilters).forEach(([key, val]) => { if (val) params.set(key, val); });
    if (newSort !== 'latest') params.set('sort', newSort);
    router.push(`?${params.toString()}`, { scroll: false });
  };

  const handleFilterChange = (name, value) => {
    const newFilters = { ...filters, [name]: value };
    setPage(1);
    setMobiles([]);
    setLoading(true);
    setFilters(newFilters);
    updateURL(newFilters, sortBy);
  };

  const handleSortChange = (value) => {
    setPage(1);
    setMobiles([]);
    setLoading(true);
    setSortBy(value);
    updateURL(filters, value);
  };

  const clearFilters = () => {
    setPage(1);
    setMobiles([]);
    setLoading(true);
    setFilters({ search: '', ram: '', storage: '', priceRange: '', brand: '', year: '', releaseStatus: '' });
    setSortBy('latest');
    router.push('/mobiles', { scroll: false });
  };

  // Infinite scroll observer
  const lastMobileRef = useCallback(node => {
    if (loading || isLoadingMore || !hasMore) return;
    if (observer.current) observer.current.disconnect();

    observer.current = new IntersectionObserver(entries => {
      if (entries[0].isIntersecting && hasMore) {
        setIsLoadingMore(true);
        setPage(prev => prev + 1);
      }
    }, { rootMargin: '100px' });

    if (node) observer.current.observe(node);
  }, [loading, isLoadingMore, hasMore]);

  const activeFiltersCount = Object.values(filters).filter(Boolean).length;

  // Grid class based on size
  const gridClass = gridSize === 'compact'
    ? 'grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2'
    : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3';

  return (
    <main className="bg-gray-50/30 min-h-screen">
      <div className="container mx-auto px-4 py-6 max-w-7xl">

        {/* Header Section */}
        <header className="mb-6">
          <h1 className="text-2xl md:text-3xl font-black text-gray-900 tracking-tight">
            Mobile Phones {currentYear}
          </h1>
          <p className="text-sm text-gray-600 mt-1">
            Compare specifications, prices and reviews
          </p>
        </header>

        {/* Search Bar - Sticky */}
        <div className="sticky top-0 z-40 -mx-4 px-4 py-3 bg-white/95 backdrop-blur-md border-b border-gray-100 mb-4">
          <SearchDropdown />
        </div>

        {/* Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-gray-500 uppercase tracking-wide">
              {loading ? 'Loading...' : `${totalItems.toLocaleString()} Devices`}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Grid Toggle */}
            <div className="hidden sm:flex items-center bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setGridSize('normal')}
                className={`p-1.5 rounded ${gridSize === 'normal' ? 'bg-white shadow-sm' : 'text-gray-500'}`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setGridSize('compact')}
                className={`p-1.5 rounded ${gridSize === 'compact' ? 'bg-white shadow-sm' : 'text-gray-500'}`}
              >
                <Grid3X3 className="w-4 h-4" />
              </button>
            </div>

            {/* Sort Dropdown */}
            <div className="relative">
              <select
                value={sortBy}
                onChange={(e) => handleSortChange(e.target.value)}
                className="pl-8 pr-4 py-2 bg-white border border-gray-200 rounded-xl text-xs font-medium focus:ring-2 focus:ring-blue-500 appearance-none cursor-pointer min-w-[140px]"
              >
                {sortOptions.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </select>
              <ArrowUpDown className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400 pointer-events-none" />
            </div>

            {/* Filter Toggle */}
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${
                showFilters || activeFiltersCount > 0
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-200'
                  : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50'
              }`}
            >
              <Filter className="h-3.5 w-3.5" />
              Filters
              {activeFiltersCount > 0 && (
                <span className="ml-1 px-1.5 py-0.5 bg-white/20 rounded-full text-[10px]">
                  {activeFiltersCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Active Filter Pills */}
        {activeFiltersCount > 0 && (
          <div className="flex flex-wrap items-center gap-2 mb-4">
            {filters.brand && <FilterPill label="Brand" value={filters.brand} onClear={() => handleFilterChange('brand', '')} />}
            {filters.ram && <FilterPill label="RAM" value={filters.ram} onClear={() => handleFilterChange('ram', '')} />}
            {filters.storage && <FilterPill label="Storage" value={filters.storage} onClear={() => handleFilterChange('storage', '')} />}
            {filters.year && <FilterPill label="Year" value={filters.year} onClear={() => handleFilterChange('year', '')} />}
            {filters.priceRange && <FilterPill label="Price" value={filters.priceRange} onClear={() => handleFilterChange('priceRange', '')} />}
            {filters.releaseStatus && <FilterPill label="Status" value={filters.releaseStatus} onClear={() => handleFilterChange('releaseStatus', '')} />}
            <button onClick={clearFilters} className="text-xs text-red-600 font-bold hover:underline">
              Clear all
            </button>
          </div>
        )}

        {/* Filters Panel */}
        <div className={`overflow-hidden transition-all duration-300 ${showFilters ? 'max-h-[500px] opacity-100 mb-6' : 'max-h-0 opacity-0'}`}>
          <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm">
            <div className="flex justify-between items-center mb-4">
              <h2 className="font-bold text-gray-900 text-sm flex items-center gap-2">
                <Search className="w-4 h-4 text-blue-600" /> Refine Results
              </h2>
              <button onClick={clearFilters} className="text-xs font-bold text-red-500 hover:text-red-700 flex items-center gap-1">
                <X className="h-3 w-3" /> Reset
              </button>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
              <FilterSelect
                label="Brand"
                value={filters.brand}
                onChange={(v) => handleFilterChange('brand', v)}
                options={brands.map(b => ({ value: b.name, label: b.name }))}
                placeholder="All Brands"
              />
              <FilterSelect
                label="RAM"
                value={filters.ram}
                onChange={(v) => handleFilterChange('ram', v)}
                options={ramOptions}
                placeholder="Any RAM"
              />
              <FilterSelect
                label="Storage"
                value={filters.storage}
                onChange={(v) => handleFilterChange('storage', v)}
                options={storageOptions}
                placeholder="Any Storage"
              />
              <FilterSelect
                label="Year"
                value={filters.year}
                onChange={(v) => handleFilterChange('year', v)}
                options={yearOptions}
                placeholder="All Years"
              />
              <FilterSelect
                label="Status"
                value={filters.releaseStatus}
                onChange={(v) => handleFilterChange('releaseStatus', v)}
                options={[
                  { value: 'released', label: 'Released' },
                  { value: 'coming-soon', label: 'Upcoming' }
                ]}
                placeholder="All"
              />
              <FilterSelect
                label="Price Range"
                value={filters.priceRange}
                onChange={(v) => handleFilterChange('priceRange', v)}
                options={priceRanges}
                placeholder="All Prices"
              />
            </div>
          </div>
        </div>

        {/* Mobile Grid */}
        <section className="min-h-[600px]" aria-label="Mobile phones list">
          {loading && page === 1 ? (
            <div className={`grid ${gridClass}`}>
              {Array.from({ length: 10 }).map((_, i) => (
                <div key={i} className="bg-white rounded-xl p-3 border border-gray-100 animate-pulse">
                  <div className="bg-gray-100 aspect-[3/4] rounded-lg mb-3" />
                  <div className="bg-gray-100 h-3 rounded w-3/4 mb-2" />
                  <div className="bg-gray-100 h-3 rounded w-1/2" />
                </div>
              ))}
            </div>
          ) : mobiles.length > 0 ? (
            <>
              <div className={`grid ${gridClass}`}>
                {mobiles.map((mobile, index) => (
                  <Fragment key={`${mobile._id}-${index}`}>
                    <div
                      ref={index === mobiles.length - 1 ? lastMobileRef : null}
                      className="transform transition-transform hover:-translate-y-1"
                    >
                      <MobileCard
                        mobile={mobile}
                        compact={gridSize === 'compact'}
                        priority={index < 4}
                      />
                    </div>

                    {index === 5 && mobiles.length >= 12 && (
                      <div className="col-span-full">
                        <AdUnit slot="2939320228" format="auto" minHeight="100px" />
                      </div>
                    )}
                  </Fragment>
                ))}
              </div>

              {isLoadingMore && (
                <div className="py-8 flex justify-center">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 bg-white rounded-2xl border border-gray-100">
              <div className="bg-gray-50 p-5 rounded-full mb-4">
                <Smartphone className="h-10 w-10 text-gray-300" />
              </div>
              <h3 className="text-lg font-bold text-gray-900">No Smartphones Found</h3>
              <p className="text-gray-500 text-sm mt-2 max-w-xs text-center">
                Try adjusting your filters or search for another brand.
              </p>
              <button
                onClick={clearFilters}
                className="mt-6 px-6 py-2.5 bg-blue-600 text-white text-sm font-bold rounded-xl hover:bg-blue-700 transition-colors"
              >
                Reset Filters
              </button>
            </div>
          )}

          {error && (
            <div className="text-center py-8 bg-red-50 rounded-2xl mt-4">
              <WifiOff className="w-8 h-8 text-red-400 mx-auto mb-3" />
              <p className="text-gray-900 font-bold text-sm">{error}</p>
              <button onClick={() => mutate()} className="mt-2 text-blue-600 font-bold text-xs hover:underline">
                Try Again
              </button>
            </div>
          )}
        </section>

        {/* SEO Content Section */}
        <section className="mt-12 pt-8 border-t border-gray-200" aria-label="About mobile phones">
          <h2 className="text-lg font-bold text-gray-900 mb-4">
            Find Your Perfect Smartphone in {currentYear}
          </h2>
          <div className="grid md:grid-cols-2 gap-6 text-sm text-gray-600 leading-relaxed">
            <div>
              <h3 className="font-semibold text-gray-800 mb-2">Latest Mobile Technology</h3>
              <p>
                Discover the newest smartphones featuring 5G connectivity, high-refresh AMOLED displays,
                and professional-grade camera systems. Filter by RAM for gaming performance or storage
                capacity for media enthusiasts.
              </p>
            </div>
            <div>
              <h3 className="font-semibold text-gray-800 mb-2">Compare & Choose</h3>
              <p>
                Browse phones from top brands like Samsung, Apple, Xiaomi, Google, and OnePlus.
                DeviceDecode provides comprehensive specifications and user reviews to help you
                make informed purchasing decisions.
              </p>
            </div>
          </div>
        </section>

      </div>
    </main>
  );
}
