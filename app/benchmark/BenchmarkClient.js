'use client';

import { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Search, Trophy, Smartphone, Filter, X, ChevronDown, ChevronUp,
  Cpu, Zap, Award, RotateCcw, Monitor, Wrench, MemoryStick,
  TrendingUp, Sparkles, ArrowRight, Layers
} from 'lucide-react';
import AdUnit from '@/components/AdUnit';

const TIER_OPTIONS = [
  { value: '', label: 'All Tiers' },
  { value: 'ultra-flagship', label: 'Ultra Flagship', color: 'bg-purple-100 text-purple-800' },
  { value: 'flagship', label: 'Flagship', color: 'bg-green-100 text-green-800' },
  { value: 'upper-mid', label: 'Upper Mid', color: 'bg-blue-100 text-blue-800' },
  { value: 'mid', label: 'Mid Range', color: 'bg-yellow-100 text-yellow-800' },
  { value: 'budget', label: 'Budget', color: 'bg-gray-100 text-gray-800' }
];

// Scoring Weights for overall calculation (removed battery, camera, charger)
const SCORE_WEIGHTS = [
  { category: 'Chipset', weight: 29, icon: Cpu, color: 'bg-blue-500' },
  { category: 'CPU', weight: 11, icon: Cpu, color: 'bg-indigo-500' },
  { category: 'GPU', weight: 14, icon: Zap, color: 'bg-purple-500' },
  { category: 'Display', weight: 17, icon: Monitor, color: 'bg-green-500' },
  { category: 'Build', weight: 14, icon: Wrench, color: 'bg-gray-500' },
  { category: 'RAM', weight: 15, icon: MemoryStick, color: 'bg-cyan-500' }
];


const SCORE_RANGES = [
  { label: 'All Scores', value: '' },
  { label: '100+ Ultra Flagship', value: '100-150' },
  { label: '85-99 Flagship', value: '85-99' },
  { label: '70-84 Upper-Mid', value: '70-84' },
  { label: '50-69 Mid Range', value: '50-69' },
  { label: 'Below 50 Budget', value: '0-49' }
];

// Score Badge Component
function ScoreBadge({ score, size = 'sm', showLabel = false, label = '' }) {
  const getColor = (s) => {
    if (s >= 100) return 'bg-gradient-to-r from-purple-600 to-pink-500 text-white'; // Ultra-flagship
    if (s >= 85) return 'bg-green-500 text-white'; // Flagship
    if (s >= 70) return 'bg-blue-500 text-white'; // Upper-mid
    if (s >= 50) return 'bg-yellow-500 text-white'; // Mid
    if (s >= 30) return 'bg-orange-500 text-white'; // Budget
    return 'bg-red-500 text-white'; // Entry
  };

  const sizeClass = size === 'lg' ? 'px-3 py-1.5 text-sm font-bold' : 'px-1.5 py-0.5 text-xs font-semibold';

  return (
    <div className="flex flex-col items-center">
      {showLabel && <span className="text-[10px] text-gray-500 mb-0.5">{label}</span>}
      <span className={`rounded ${sizeClass} ${getColor(score || 0)}`}>
        {score ? Math.round(score) : '-'}
      </span>
    </div>
  );
}

// Searchable Select Component
function SearchableSelect({ options, value, onChange, placeholder }) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const ref = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredOptions = options.filter(opt =>
    opt.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between gap-1 px-2 py-1.5 border border-gray-200 rounded-lg text-xs bg-white hover:border-gray-300"
      >
        <span className={`truncate ${value ? 'text-gray-900' : 'text-gray-400'}`}>
          {value || placeholder}
        </span>
        <ChevronDown className={`w-3 h-3 text-gray-400 flex-shrink-0 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute z-50 mt-1 w-full min-w-[200px] bg-white border border-gray-200 rounded-lg shadow-lg">
          <div className="p-1.5 border-b">
            <input
              type="text"
              placeholder="Search..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-2 py-1.5 border border-gray-200 rounded text-xs"
              autoFocus
            />
          </div>
          <div className="max-h-48 overflow-y-auto">
            <button
              type="button"
              onClick={() => { onChange(''); setIsOpen(false); setSearchTerm(''); }}
              className={`w-full text-left px-2 py-1.5 text-xs hover:bg-gray-50 ${!value ? 'bg-blue-50 text-blue-700' : ''}`}
            >
              {placeholder}
            </button>
            {filteredOptions.slice(0, 50).map(opt => (
              <button
                key={opt}
                type="button"
                onClick={() => { onChange(opt); setIsOpen(false); setSearchTerm(''); }}
                className={`w-full text-left px-2 py-1.5 text-xs hover:bg-gray-50 truncate ${value === opt ? 'bg-blue-50 text-blue-700' : ''}`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Mobile Card Component
function MobileCard({ benchmark, rank, onClick }) {
  const [expanded, setExpanded] = useState(false);
  const scores = benchmark.scores || {};
  const specs = benchmark.extractedSpecs || {};
  const ramVariant = specs.maxRam ? `${specs.maxRam}GB` : (benchmark.mobile?.ramStorage?.[benchmark.mobile?.ramStorage?.length - 1]?.ram ? `${benchmark.mobile.ramStorage[benchmark.mobile.ramStorage.length - 1].ram}GB` : '-');

  const getRankStyle = () => {
    if (rank === 1) return 'bg-gradient-to-r from-yellow-400 to-amber-500 text-white';
    if (rank === 2) return 'bg-gradient-to-r from-gray-300 to-gray-400 text-white';
    if (rank === 3) return 'bg-gradient-to-r from-amber-600 to-orange-600 text-white';
    return 'bg-gray-100 text-gray-600';
  };

  const getOverallColor = (s) => {
    if (s >= 100) return 'from-purple-600 to-pink-600'; // Ultra-flagship
    if (s >= 85) return 'from-green-500 to-emerald-500'; // Flagship
    if (s >= 70) return 'from-blue-500 to-cyan-500'; // Upper-mid
    if (s >= 50) return 'from-yellow-500 to-orange-500'; // Mid
    return 'from-red-500 to-pink-500'; // Budget
  };

  return (
    <div className={`bg-white rounded-xl shadow-sm border overflow-hidden ${rank <= 3 ? 'border-amber-200' : 'border-gray-100'}`}>
      {/* Main Row */}
      <div
        className="p-3 flex items-center gap-3 cursor-pointer hover:bg-gray-50"
        onClick={() => setExpanded(!expanded)}
      >
        {/* Rank */}
        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-sm flex-shrink-0 ${getRankStyle()}`}>
          {rank === 1 ? <Trophy className="w-4 h-4" /> : rank}
        </div>

        {/* Device Info */}
        <div className="flex-1 min-w-0">
          <div className="font-semibold text-gray-900 text-sm truncate">
            {benchmark.mobile?.brand} {benchmark.mobile?.model}
          </div>
          <div className="text-xs text-gray-500 truncate">
            {specs.chipset || 'Unknown Chipset'}
          </div>
        </div>

        {/* Overall Score */}
        <div className="flex items-center gap-2">
          <div className={`px-3 py-1.5 rounded-lg font-bold text-white text-sm bg-gradient-to-r ${getOverallColor(scores.overall)}`}>
            {scores.overall ? Math.round(scores.overall) : '-'}
          </div>
          {expanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
        </div>
      </div>

      {/* Expanded Details */}
      {expanded && (
        <div className="px-3 pb-3 border-t border-gray-100">
          {/* Specs Row */}
          <div className="grid grid-cols-3 gap-2 py-2 text-xs border-b border-gray-50">
            <div>
              <span className="text-gray-400">CPU:</span>
              <div className="text-gray-700 truncate">{specs.cpu || '-'}</div>
            </div>
            <div>
              <span className="text-gray-400">GPU:</span>
              <div className="text-gray-700 truncate">{specs.gpu || '-'}</div>
            </div>
            <div>
              <span className="text-gray-400">RAM:</span>
              <div className="text-gray-700 font-medium">{ramVariant}</div>
            </div>
          </div>

          {/* Scores Grid */}
          <div className="grid grid-cols-4 gap-2 pt-2">
            <div className="text-center">
              <div className="text-[10px] text-gray-400 mb-1">Chipset</div>
              <ScoreBadge score={scores.chipset} />
            </div>
            <div className="text-center">
              <div className="text-[10px] text-gray-400 mb-1">CPU</div>
              <ScoreBadge score={scores.cpu} />
            </div>
            <div className="text-center">
              <div className="text-[10px] text-gray-400 mb-1">GPU</div>
              <ScoreBadge score={scores.gpu} />
            </div>
            <div className="text-center">
              <div className="text-[10px] text-gray-400 mb-1">Display</div>
              <ScoreBadge score={scores.display} />
            </div>
            <div className="text-center">
              <div className="text-[10px] text-gray-400 mb-1">Build</div>
              <ScoreBadge score={scores.build} />
            </div>
            <div className="text-center">
              <div className="text-[10px] text-gray-400 mb-1">RAM</div>
              <ScoreBadge score={scores.ram} />
            </div>
            <div className="text-center col-span-2 flex items-center justify-center">
              <button
                onClick={(e) => { e.stopPropagation(); onClick(); }}
                className="text-xs text-blue-600 hover:text-blue-800 font-medium"
              >
                View Details →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function BenchmarkClient({ initialBenchmarks = [], initialFilters = {}, lastUpdated = null }) {
  const router = useRouter();
  const hasInitialData = initialBenchmarks.length > 0;
  const [allBenchmarks, setAllBenchmarks] = useState(initialBenchmarks);
  const [loading, setLoading] = useState(!hasInitialData);
  const [filters, setFilters] = useState(initialFilters);
  const [showFilters, setShowFilters] = useState(false);
  const [visibleCount, setVisibleCount] = useState(100);

  // Filter states
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState('android');
  const [selectedChipset, setSelectedChipset] = useState('');
  const [selectedCpu, setSelectedCpu] = useState('');
  const [selectedGpu, setSelectedGpu] = useState('');
  const [selectedScoreRange, setSelectedScoreRange] = useState('');

  // Sidebar data
  const [trendingPhones, setTrendingPhones] = useState([]);
  const [newReleases, setNewReleases] = useState([]);
  const [popularComparisons, setPopularComparisons] = useState([]);

  const lastUpdatedLabel = lastUpdated
    ? new Date(lastUpdated).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' })
    : null;

  // Rankings arrive pre-rendered; only the small cached trends feed (and a
  // fallback when the server could not load rankings) is fetched in the browser.
  useEffect(() => {
    const fetchData = async () => {
      try {
        const requests = [fetch('/ClientApi/openapi/mobile-trends')];
        if (!hasInitialData) {
          requests.push(
            fetch('/ClientApi/openapi/benchmarks?action=filters'),
            fetch('/ClientApi/openapi/benchmarks?limit=10000')
          );
        }
        const [trendsRes, filterRes, benchmarkRes] = await Promise.all(requests);

        const trendsData = await trendsRes.json();
        if (trendsData.success && trendsData.data) {
          setTrendingPhones(trendsData.data.trendingPhones || []);
          setNewReleases(trendsData.data.recentlyReleased || []);
          setPopularComparisons(trendsData.data.topComparisons || []);
        }

        if (filterRes && benchmarkRes) {
          const filterData = await filterRes.json();
          const benchmarkData = await benchmarkRes.json();
          if (filterData.success) setFilters(filterData.data);
          if (benchmarkData.success) setAllBenchmarks(benchmarkData.data.benchmarks || []);
        }
      } catch (error) {
        console.error('Error:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [hasInitialData]);

  // Platform-filtered and sorted benchmarks (base ranking)
  const platformBenchmarks = useMemo(() => {
    let filtered = [...allBenchmarks];
    if (activeTab === 'android') {
      filtered = filtered.filter(b => b.deviceType === 'android' || b.deviceType === 'tablet');
    } else {
      filtered = filtered.filter(b => ['iphone', 'ipad', 'apple', 'ios'].includes(b.deviceType));
    }
    filtered.sort((a, b) => (b.scores?.overall || 0) - (a.scores?.overall || 0));
    return filtered;
  }, [allBenchmarks, activeTab]);

  // Map of benchmark ID to its original rank within the platform
  const originalRankMap = useMemo(() => {
    const map = new Map();
    platformBenchmarks.forEach((b, i) => map.set(b._id, i + 1));
    return map;
  }, [platformBenchmarks]);

  // Filter benchmarks (search + filters), keeping original rank
  const filteredBenchmarks = useMemo(() => {
    let filtered = [...platformBenchmarks];

    // Search
    if (search.trim()) {
      const terms = search.toLowerCase().trim().split(/\s+/);
      filtered = filtered.filter(b => {
        const text = [
          b.mobile?.brand, b.mobile?.model, b.mobileSlug,
          b.extractedSpecs?.chipset, b.extractedSpecs?.cpu, b.extractedSpecs?.gpu
        ].join(' ').toLowerCase();
        return terms.every(t => text.includes(t));
      });
    }

    // Filters
    if (selectedChipset) {
      filtered = filtered.filter(b => b.extractedSpecs?.chipset?.toLowerCase().includes(selectedChipset.toLowerCase()));
    }
    if (selectedCpu) {
      filtered = filtered.filter(b => b.extractedSpecs?.cpu?.toLowerCase().includes(selectedCpu.toLowerCase()));
    }
    if (selectedGpu) {
      filtered = filtered.filter(b => b.extractedSpecs?.gpu?.toLowerCase().includes(selectedGpu.toLowerCase()));
    }
    if (selectedScoreRange) {
      const [min, max] = selectedScoreRange.split('-').map(Number);
      filtered = filtered.filter(b => {
        const score = b.scores?.overall || 0;
        return score >= min && score <= max;
      });
    }

    return filtered;
  }, [platformBenchmarks, search, selectedChipset, selectedCpu, selectedGpu, selectedScoreRange]);

  const resetFilters = () => {
    setSearch('');
    setSelectedChipset('');
    setSelectedCpu('');
    setSelectedGpu('');
    setSelectedScoreRange('');
  };

  useEffect(() => {
    setVisibleCount(100);
  }, [activeTab, search, selectedChipset, selectedCpu, selectedGpu, selectedScoreRange]);

  const visibleBenchmarks = useMemo(
    () => filteredBenchmarks.slice(0, visibleCount),
    [filteredBenchmarks, visibleCount]
  );

  const activeFiltersCount = [selectedChipset, selectedCpu, selectedGpu, selectedScoreRange].filter(Boolean).length;

  const handleRowClick = (slug) => router.push(`/mobiles/${slug}`);

  // Enhanced JSON-LD for AI/SGE Search
  const currentYear = new Date().getFullYear();
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    'headline': `Mobile Benchmark Rankings ${currentYear} - Best Performing Smartphones`,
    'description': `Compare smartphone benchmark scores. Find the best ${activeTab === 'android' ? 'Android' : 'iPhone'} devices ranked by CPU, GPU, camera, battery, and overall performance. Top performers include devices with Snapdragon 8 Gen 3, Apple A18 Pro, and MediaTek Dimensity chipsets.`,
    'author': {
      '@type': 'Organization',
      'name': 'DeviceDecode',
      'url': 'https://www.devicedecode.com'
    },
    'publisher': {
      '@type': 'Organization',
      'name': 'DeviceDecode',
      'logo': {
        '@type': 'ImageObject',
        'url': 'https://www.devicedecode.com/3.png'
      }
    },
    'dateModified': lastUpdated || undefined,
    'about': [
      { '@type': 'Thing', 'name': 'Smartphone Benchmark' },
      { '@type': 'Thing', 'name': 'Mobile Performance' },
      { '@type': 'Thing', 'name': 'CPU Comparison' },
      { '@type': 'Thing', 'name': 'GPU Benchmark' }
    ],
    'mainEntity': {
      '@type': 'ItemList',
      'name': `Top ${activeTab === 'android' ? 'Android' : 'iPhone'} Phones by Benchmark Score`,
      'numberOfItems': filteredBenchmarks.length,
      'itemListOrder': 'https://schema.org/ItemListOrderDescending',
      'itemListElement': filteredBenchmarks.slice(0, 20).map((b) => ({
        '@type': 'ListItem',
        'position': originalRankMap.get(b._id) || 0,
        'item': {
          '@type': 'Product',
          'name': `${b.mobile?.brand} ${b.mobile?.model}`,
          'url': `https://www.devicedecode.com/mobiles/${b.mobileSlug}`,
          'brand': { '@type': 'Brand', 'name': b.mobile?.brand },
          'aggregateRating': {
            '@type': 'AggregateRating',
            'ratingValue': Math.min(5, (b.scores?.overall || 0) / 20).toFixed(1),
            'bestRating': 5,
            'worstRating': 1,
            'reviewCount': 1
          }
        }
      }))
    }
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <header className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 text-white py-8">
          <div className="max-w-7xl mx-auto px-4 text-center">
            <h1 className="text-xl md:text-3xl font-bold flex items-center justify-center gap-2">
              <Award className="w-6 h-6 md:w-8 md:h-8" />
              Smartphone Benchmark Ranking {new Date().getFullYear()}
            </h1>
            <p className="text-blue-100 text-xs md:text-base mt-2 benchmark-intro max-w-3xl mx-auto">
              Phone benchmark comparison of {allBenchmarks.length || 'over 1000'} smartphones. Chipset, CPU, GPU, display, RAM and build scores in one mobile benchmark ranking, from Snapdragon and Dimensity to Apple A-series.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 mt-4 text-xs md:text-sm">
              {lastUpdatedLabel && (
                <span className="inline-flex items-center gap-1.5 bg-white/15 border border-white/25 rounded-full px-3 py-1">
                  <RotateCcw className="w-3.5 h-3.5" />
                  Last updated: <time dateTime={lastUpdated}>{lastUpdatedLabel}</time>
                </span>
              )}
              <Link href="/compare/mobiles" className="inline-flex items-center gap-1.5 bg-white text-indigo-700 font-semibold rounded-full px-3 py-1 hover:bg-indigo-50">
                Compare phones <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </header>

        {/* SEO intro: crawlable text targeting benchmark comparison / ranking queries */}
        <section className="max-w-5xl mx-auto px-4 py-4 text-sm text-gray-600 score-explanation">
          <p className="text-center mb-4">
            Looking for a <strong>smartphone benchmark ranking</strong> or a <strong>phone benchmark comparison</strong>? DeviceDecode scores every phone on
            <strong> chipset</strong>, <strong>CPU</strong>, <strong>GPU</strong>, <strong>display</strong>, <strong>RAM</strong> and <strong>build quality</strong>, then combines them into one weighted score
            that complements AnTuTu and Geekbench results. 100+ is ultra-flagship, 85-99 flagship, 70-84 upper-mid, 50-69 mid-range, below 50 budget.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-left">
            <div className="bg-white border rounded-lg p-3">
              <h2 className="font-semibold text-gray-900 text-sm mb-1">Mobile benchmark ranking</h2>
              <p className="text-xs">Sorted list of the fastest Android phones, tablets and iPhones by overall score. Use the platform tabs to switch.</p>
            </div>
            <div className="bg-white border rounded-lg p-3">
              <h2 className="font-semibold text-gray-900 text-sm mb-1">CPU benchmark mobile</h2>
              <p className="text-xs">Filter by chipset, CPU or GPU, for example Snapdragon 8 Elite, Dimensity 9500 or Apple A18 Pro, and see every phone that uses it.</p>
            </div>
            <div className="bg-white border rounded-lg p-3">
              <h2 className="font-semibold text-gray-900 text-sm mb-1">Smartphone benchmark comparison</h2>
              <p className="text-xs">Open any phone for its full score breakdown, or use the <Link href="/compare/mobiles" className="text-blue-600 underline">phone comparison tool</Link> for side-by-side results.</p>
            </div>
          </div>
        </section>

        <main className="max-w-7xl mx-auto px-3 md:px-4 py-4">
          {/* Platform Tabs */}
          <div className="flex justify-center gap-2 mb-4">
            <button
              onClick={() => setActiveTab('android')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg font-medium text-sm transition ${
                activeTab === 'android'
                  ? 'bg-green-500 text-white shadow-lg shadow-green-200'
                  : 'bg-white text-gray-600 border hover:bg-gray-50'
              }`}
            >
              <Smartphone className="w-4 h-4" />
              Android
            </button>
            <button
              onClick={() => setActiveTab('apple')}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-lg font-medium text-sm transition ${
                activeTab === 'apple'
                  ? 'bg-gray-800 text-white shadow-lg'
                  : 'bg-white text-gray-600 border hover:bg-gray-50'
              }`}
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"/>
              </svg>
              Apple
            </button>
          </div>

          {/* Search & Filters */}
          <div className="bg-white rounded-xl shadow-sm p-3 mb-4">
            <div className="flex gap-2">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search device, chipset, CPU..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-9 pr-3 py-2 border rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button
                onClick={() => setShowFilters(!showFilters)}
                className={`flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium ${
                  showFilters || activeFiltersCount ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700'
                }`}
              >
                <Filter className="w-4 h-4" />
                <span className="hidden sm:inline">Filters</span>
                {activeFiltersCount > 0 && (
                  <span className="bg-white text-blue-600 px-1.5 rounded-full text-xs font-bold">{activeFiltersCount}</span>
                )}
              </button>
            </div>

            {showFilters && (
              <div className="grid grid-cols-2 md:grid-cols-5 gap-2 mt-3 pt-3 border-t">
                <div>
                  <label className="text-[10px] text-gray-500 font-medium">Chipset</label>
                  <SearchableSelect
                    options={filters.chipsets || []}
                    value={selectedChipset}
                    onChange={setSelectedChipset}
                    placeholder="All"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-gray-500 font-medium">CPU</label>
                  <SearchableSelect
                    options={filters.cpus || []}
                    value={selectedCpu}
                    onChange={setSelectedCpu}
                    placeholder="All"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-gray-500 font-medium">GPU</label>
                  <SearchableSelect
                    options={filters.gpus || []}
                    value={selectedGpu}
                    onChange={setSelectedGpu}
                    placeholder="All"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-gray-500 font-medium">Score</label>
                  <select
                    value={selectedScoreRange}
                    onChange={(e) => setSelectedScoreRange(e.target.value)}
                    className="w-full px-2 py-1.5 border rounded-lg text-xs"
                  >
                    {SCORE_RANGES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                  </select>
                </div>
                <div className="flex items-end">
                  <button
                    onClick={resetFilters}
                    className="w-full flex items-center justify-center gap-1 px-2 py-1.5 bg-gray-100 rounded-lg text-xs font-medium hover:bg-gray-200"
                  >
                    <RotateCcw className="w-3 h-3" /> Reset
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Scoring Weights Info */}
          <div className="bg-white rounded-xl shadow-sm p-3 mb-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-gray-700 flex items-center gap-1.5">
                <Award className="w-4 h-4 text-blue-500" />
                Score Weights
              </h3>
              <span className="text-[10px] text-gray-400">Total = 100%</span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SCORE_WEIGHTS.map(({ category, weight, icon: Icon, color }) => (
                <div key={category} className="flex items-center gap-1 px-2 py-1 bg-gray-50 rounded-lg">
                  <div className={`w-4 h-4 rounded flex items-center justify-center ${color}`}>
                    <Icon className="w-2.5 h-2.5 text-white" />
                  </div>
                  <span className="text-[10px] text-gray-600">{category}</span>
                  <span className="text-[10px] font-bold text-gray-800">{weight}%</span>
                </div>
              ))}
            </div>
          </div>

          {/* Results Count */}
          <div className="flex justify-between items-center mb-3 text-sm text-gray-500">
            <span><strong className="text-gray-700">{filteredBenchmarks.length}</strong> devices</span>
            {activeFiltersCount > 0 && (
              <button onClick={resetFilters} className="text-blue-600 text-xs flex items-center gap-1">
                <X className="w-3 h-3" /> Clear
              </button>
            )}
          </div>

          {/* Loading */}
          {loading && (
            <div className="text-center py-12">
              <div className="animate-spin w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full mx-auto mb-2"></div>
              <p className="text-gray-500 text-sm">Loading...</p>
            </div>
          )}

          {/* Desktop Table */}
          {!loading && filteredBenchmarks.length > 0 && (
            <div className="hidden lg:block bg-white rounded-xl shadow-sm overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="px-2 py-3 text-center text-gray-600 w-12">#</th>
                      <th className="px-3 py-3 text-left text-gray-600">Device</th>
                      <th className="px-2 py-3 text-left text-gray-600">Chipset</th>
                      <th className="px-2 py-3 text-center text-gray-600 w-16">
                        <div className="flex flex-col items-center">
                          <MemoryStick className="w-3 h-3 mb-0.5 text-cyan-500" />
                          <span className="text-[10px]">RAM</span>
                        </div>
                      </th>
                      <th className="px-2 py-3 text-center text-gray-600 w-12">
                        <div className="flex flex-col items-center">
                          <Cpu className="w-3 h-3 mb-0.5 text-blue-500" />
                          <span className="text-[10px]">Chip</span>
                        </div>
                      </th>
                      <th className="px-2 py-3 text-center text-gray-600 w-12">
                        <div className="flex flex-col items-center">
                          <Cpu className="w-3 h-3 mb-0.5 text-indigo-500" />
                          <span className="text-[10px]">CPU</span>
                        </div>
                      </th>
                      <th className="px-2 py-3 text-center text-gray-600 w-12">
                        <div className="flex flex-col items-center">
                          <Zap className="w-3 h-3 mb-0.5 text-purple-500" />
                          <span className="text-[10px]">GPU</span>
                        </div>
                      </th>
                      <th className="px-2 py-3 text-center text-gray-600 w-12">
                        <div className="flex flex-col items-center">
                          <Monitor className="w-3 h-3 mb-0.5 text-green-500" />
                          <span className="text-[10px]">Display</span>
                        </div>
                      </th>
                      <th className="px-2 py-3 text-center text-gray-600 w-12">
                        <div className="flex flex-col items-center">
                          <Wrench className="w-3 h-3 mb-0.5 text-gray-500" />
                          <span className="text-[10px]">Build</span>
                        </div>
                      </th>
                      <th className="px-2 py-3 text-center text-gray-600 w-12">
                        <div className="flex flex-col items-center">
                          <MemoryStick className="w-3 h-3 mb-0.5 text-cyan-500" />
                          <span className="text-[10px]">RAM</span>
                        </div>
                      </th>
                      <th className="px-3 py-3 text-center text-gray-600 w-20">
                        <div className="flex flex-col items-center">
                          <Award className="w-3 h-3 mb-0.5" />
                          <span className="text-[10px]">Total</span>
                        </div>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visibleBenchmarks.map((b) => {
                      const rank = originalRankMap.get(b._id) || 0;
                      const scores = b.scores || {};
                      const specs = b.extractedSpecs || {};
                      const ramVariant = specs.maxRam ? `${specs.maxRam}GB` : (b.mobile?.ramStorage?.[b.mobile?.ramStorage?.length - 1]?.ram ? `${b.mobile.ramStorage[b.mobile.ramStorage.length - 1].ram}GB` : '-');

                      const getRankBg = () => {
                        if (rank === 1) return 'bg-gradient-to-r from-yellow-50 to-amber-50';
                        if (rank === 2) return 'bg-gradient-to-r from-gray-50 to-slate-50';
                        if (rank === 3) return 'bg-gradient-to-r from-orange-50 to-amber-50';
                        return '';
                      };

                      return (
                        <tr
                          key={b._id}
                          onClick={() => handleRowClick(b.mobileSlug)}
                          className={`border-b hover:bg-blue-50/50 cursor-pointer transition ${getRankBg()}`}
                        >
                          <td className="px-2 py-2 text-center">
                            {rank <= 3 ? (
                              <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-xs mx-auto ${
                                rank === 1 ? 'bg-gradient-to-br from-yellow-400 to-amber-500 text-white' :
                                rank === 2 ? 'bg-gradient-to-br from-gray-300 to-gray-400 text-white' :
                                'bg-gradient-to-br from-amber-500 to-orange-500 text-white'
                              }`}>
                                {rank === 1 ? <Trophy className="w-3.5 h-3.5" /> : rank}
                              </div>
                            ) : (
                              <span className="text-gray-500 text-xs">{rank}</span>
                            )}
                          </td>
                          <td className="px-3 py-2">
                            <div className="font-semibold text-gray-900 text-sm">{b.mobile?.brand} {b.mobile?.model}</div>
                            <div className="text-xs text-gray-500 truncate max-w-[180px]">{specs.cpu || '-'}</div>
                          </td>
                          <td className="px-2 py-2 text-xs text-gray-600 max-w-[120px] truncate" title={specs.chipset}>
                            {specs.chipset || '-'}
                          </td>
                          <td className="px-2 py-2 text-center">
                            <span className="text-xs font-medium text-cyan-700 bg-cyan-50 px-1.5 py-0.5 rounded">{ramVariant}</span>
                          </td>
                          <td className="px-2 py-2 text-center"><ScoreBadge score={scores.chipset} /></td>
                          <td className="px-2 py-2 text-center"><ScoreBadge score={scores.cpu} /></td>
                          <td className="px-2 py-2 text-center"><ScoreBadge score={scores.gpu} /></td>
                          <td className="px-2 py-2 text-center"><ScoreBadge score={scores.display} /></td>
                          <td className="px-2 py-2 text-center"><ScoreBadge score={scores.build} /></td>
                          <td className="px-2 py-2 text-center"><ScoreBadge score={scores.ram} /></td>
                          <td className="px-3 py-2 text-center">
                            <ScoreBadge score={scores.overall} size="lg" />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Mobile Cards */}
          {!loading && filteredBenchmarks.length > 0 && (
            <div className="lg:hidden space-y-2">
              {visibleBenchmarks.map((b) => (
                <MobileCard
                  key={b._id}
                  benchmark={b}
                  rank={originalRankMap.get(b._id) || 0}
                  onClick={() => handleRowClick(b.mobileSlug)}
                />
              ))}
            </div>
          )}

          {!loading && filteredBenchmarks.length > visibleCount && (
            <div className="text-center mt-4">
              <button
                onClick={() => setVisibleCount(count => count + 100)}
                className="px-5 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700"
              >
                Show more phones ({visibleCount} of {filteredBenchmarks.length})
              </button>
            </div>
          )}

          {/* Ad Unit - Below benchmark list */}
          {!loading && filteredBenchmarks.length > 0 && (
            <div className="mt-6">
              <AdUnit slot="2939320228" minHeight="100px" />
            </div>
          )}

          {/* No Results */}
          {!loading && filteredBenchmarks.length === 0 && (
            <div className="bg-white rounded-xl p-8 text-center">
              <Search className="w-10 h-10 text-gray-300 mx-auto mb-2" />
              <p className="text-gray-900 font-medium">No devices found</p>
              <p className="text-gray-500 text-sm mb-3">Try different filters</p>
              <button onClick={resetFilters} className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm">
                Reset Filters
              </button>
            </div>
          )}

          {/* Sidebar Sections - Popular Comparisons, Trending, New Releases */}
          {!loading && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mt-6">
              {/* Popular Comparisons */}
              {popularComparisons.length > 0 && (
                <section className="bg-white rounded-xl shadow-sm p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                      <div className="p-1.5 bg-indigo-100 rounded text-indigo-600">
                        <Layers size={14} />
                      </div>
                      Popular Comparisons
                    </h3>
                    <Link href="/compare/mobiles" className="text-xs text-indigo-600 hover:text-indigo-800 flex items-center gap-1">
                      More <ArrowRight size={12} />
                    </Link>
                  </div>
                  <div className="space-y-2">
                    {popularComparisons.slice(0, 5).map((comp) => {
                      // Clean up the comparison title
                      const title = comp.seoTitle || comp.comparisonKey || '';
                      const cleanTitle = title
                        .replace(/\s+comparison\s+\d{4}/gi, '')
                        .replace(/\s+-\s+which\s+is\s+better\?.*$/gi, '')
                        .replace(/\s+\|\s+devicedecode$/gi, '')
                        .replace(/-/g, ' ')
                        .trim();

                      // Split by "vs" to get the two devices
                      const devices = cleanTitle.split(/\s+vs\s+/i).map(d => d.trim()).filter(d => d);

                      return (
                        <Link
                          key={comp.comparisonKey}
                          href={`/compare/${comp.comparisonKey}`}
                          className="flex items-center justify-between p-2.5 bg-gray-50 hover:bg-indigo-50 rounded-lg transition group"
                        >
                          <div className="flex items-center gap-2 text-xs font-medium text-gray-700 group-hover:text-indigo-700 flex-1 min-w-0">
                            {devices.length >= 2 ? (
                              <span className="truncate">
                                <span className="capitalize">{devices[0]}</span>
                                <span className="mx-1.5 px-1.5 py-0.5 bg-indigo-200 text-indigo-800 rounded text-[10px] font-bold">VS</span>
                                <span className="capitalize">{devices[1]}</span>
                              </span>
                            ) : (
                              <span className="truncate capitalize">{cleanTitle}</span>
                            )}
                          </div>
                          <ArrowRight size={14} className="flex-shrink-0 text-gray-400 group-hover:text-indigo-600 group-hover:translate-x-0.5 transition-transform" />
                        </Link>
                      );
                    })}
                  </div>
                </section>
              )}

              {/* Trending Phones */}
              {trendingPhones.length > 0 && (
                <section className="bg-white rounded-xl shadow-sm p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                      <div className="p-1.5 bg-red-100 rounded text-red-500">
                        <TrendingUp size={14} />
                      </div>
                      Trending Phones
                    </h3>
                    <Link href="/mobiles" className="text-xs text-indigo-600 hover:text-indigo-800 flex items-center gap-1">
                      More <ArrowRight size={12} />
                    </Link>
                  </div>
                  <div className="space-y-2">
                    {trendingPhones.slice(0, 5).map((phone) => (
                      <Link
                        key={phone.slug}
                        href={`/mobiles/${phone.slug}`}
                        className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg transition group"
                      >
                        <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                          <Smartphone className="w-5 h-5 text-gray-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-[10px] font-semibold text-indigo-600">{phone.brand}</div>
                          <div className="text-sm font-medium text-gray-900 group-hover:text-indigo-600 truncate">{phone.model}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              {/* New Releases */}
              {newReleases.length > 0 && (
                <section className="bg-white rounded-xl shadow-sm p-4">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
                      <div className="p-1.5 bg-orange-100 rounded text-orange-500">
                        <Sparkles size={14} />
                      </div>
                      New Releases
                    </h3>
                    <Link href="/mobiles" className="text-xs text-indigo-600 hover:text-indigo-800 flex items-center gap-1">
                      More <ArrowRight size={12} />
                    </Link>
                  </div>
                  <div className="space-y-2">
                    {newReleases.slice(0, 5).map((phone) => (
                      <Link
                        key={phone.slug}
                        href={`/mobiles/${phone.slug}`}
                        className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded-lg transition group"
                      >
                        <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                          <Smartphone className="w-5 h-5 text-gray-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-[10px] font-semibold text-indigo-600">{phone.brand}</div>
                          <div className="text-sm font-medium text-gray-900 group-hover:text-indigo-600 truncate">{phone.model}</div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}

          {/* Footer */}
          {!loading && (
            <footer className="mt-8 pt-6 border-t text-center text-xs text-gray-400">
              <p className="font-medium text-gray-500">Device Decode - Mobile Benchmark Rankings</p>
              <p className="mt-1">Overall Score = Chipset(29%) + CPU(11%) + GPU(14%) + Display(17%) + Build(14%) + RAM(15%)</p>
              <div className="mt-2 flex justify-center gap-3 text-[10px]">
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-purple-500"></span> 100+ Ultra</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-green-500"></span> 85-99 Flagship</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-blue-500"></span> 70-84 Upper-Mid</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-yellow-500"></span> 50-69 Mid</span>
                <span className="flex items-center gap-1"><span className="w-2 h-2 rounded bg-gray-500"></span> &lt;50 Budget</span>
              </div>
            </footer>
          )}
        </main>
      </div>
    </>
  );
}
