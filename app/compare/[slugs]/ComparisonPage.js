'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import { Loader2, ChevronLeft, Plus, X, Star, StarHalf, Trophy, Smartphone, TrendingUp, BarChart3, Maximize2, Battery } from 'lucide-react';
import toast from 'react-hot-toast';

// --- COMPONENTS ---
import SearchComponent from './SearchComponent'; 
import PopularComparisons from './PopularComparisons';
import AdUnit from '@/components/AdUnit';

// --- CONFIGURATION ---
const MAX_DEVICES = 5;
const globalDeviceCache = new Map();

// --- STYLES ---
const ScrollStyles = () => (
  <style jsx global>{`
    .custom-scrollbar::-webkit-scrollbar { height: 6px; width: 6px; }
    .custom-scrollbar::-webkit-scrollbar-track { background: #f1f1f1; border-radius: 4px; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: #c1c1c1; border-radius: 4px; }
    .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #a8a8a8; }
    .hide-scrollbar::-webkit-scrollbar { display: none; }
    .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
    table { border-spacing: 0; }
  `}</style>
);

// --- HELPER FUNCTIONS ---
const getSpecWinner = (title, specs) => {
    if(!specs || specs.length < 2) return null;
    const vals = specs.map(s => s[title]);
    
    // Updated: Only skip if ALL values are empty/dashes
    if(vals.every(v => !v || v === '-' || v === '--')) return null;
    
    const lowerTitle = title.toLowerCase();

    // 1. BATTERY CAPACITY (Look for mAh in the string)
    if (lowerTitle.includes('type') || lowerTitle.includes('battery')) {
        const mahVals = vals.map(v => {
            const match = v?.match(/(\d+)\s*mAh/i);
            return match ? parseInt(match[1]) : 0;
        });
        const max = Math.max(...mahVals);
        if (max > 0 && new Set(mahVals.filter(n => n > 0)).size > 1) return mahVals.indexOf(max);
    }

    // 2. DIMENSIONS / THICKNESS (Lower is better)
    if (lowerTitle.includes('dimensions') || lowerTitle.includes('thickness')) {
        const thicknessVals = vals.map(v => {
            const parts = v?.split('x') || [];
            const target = parts.length >= 3 ? parts[2] : v;
            const num = parseFloat(target?.replace(/[^\d.]/g, '') || Infinity);
            return num === 0 ? Infinity : num;
        });
        const min = Math.min(...thicknessVals);
        if (min !== Infinity && new Set(thicknessVals.filter(n => n !== Infinity)).size > 1) return thicknessVals.indexOf(min);
    }

    // 3. WEIGHT (Lower is better)
    if (lowerTitle.includes('weight')) {
        const nums = vals.map(v => {
            const num = parseFloat(v?.replace(/[^\d.]/g, '') || Infinity);
            return num === 0 ? Infinity : num;
        });
        const min = Math.min(...nums);
        if (min !== Infinity && new Set(nums.filter(n => n !== Infinity)).size > 1) return nums.indexOf(min);
    }

    // 4. GENERAL NUMERIC (RAM, MP, Hz, Nits)
    if(/ram|storage|mp|hz|nits|resolution|density|ratio/i.test(lowerTitle)) {
        const nums = vals.map(v => {
            const match = v?.match(/(\d+\.?\d*)/);
            return match ? parseFloat(match[1]) : 0;
        });
        const max = Math.max(...nums);
        if(max > 0 && new Set(nums.filter(n => n > 0)).size > 1) return nums.indexOf(max);
    }
    return null;
};

const getBenchCategory = (section, title) => {
    const sec = (section || '').toLowerCase();
    const t = (title || '').trim().toLowerCase();
    if (sec === 'platform' && t === 'chipset') return 'chipset';
    if (sec === 'platform' && t === 'cpu') return 'cpu';
    if (sec === 'platform' && t === 'gpu') return 'gpu';
    if (sec === 'display' && t === 'type') return 'display';
    if (sec === 'body' && t === 'build') return 'build';
    return null;
};

// Highest benchmark score wins; ties and missing scores produce no winner.
const getBenchWinner = (category, mobiles, benchScores) => {
    const values = mobiles.map(m => Number(benchScores[m.slug]?.[category]) || 0);
    const max = Math.max(...values);
    if (max <= 0 || values.filter(v => v === max).length !== 1) return null;
    return values.indexOf(max);
};

const generateCanonicalPath = (slugs) => {
  const valid = slugs.filter(s => s && s !== 'mobiles' && s.length > 2);
  if(valid.length === 0) return '/compare/mobiles';
  return `/compare/${valid.sort().join('-vs-')}`;
};

const ComparisonAdSlot = () => (
    <div className="w-full flex justify-center my-3 sm:my-4 px-2">
        <div className="w-full max-w-[728px]">
            <AdUnit slot="2939320228" minHeight="100px" />
        </div>
    </div>
);

// --- MAIN COMPONENT ---
const ComparisonPage = ({ initialMobiles = [] }) => {
  const [mobiles, setMobiles] = useState(initialMobiles);
  // The /compare/mobiles landing page has no initial devices by design. Do not
  // hide its H1 and SEO content behind a client-only loading state.
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const params = useParams();
  const router = useRouter();

  const uniqueSlugs = useMemo(() => {
    if (!params.slugs) return [];
    return [...new Set(params.slugs.toString().split(/(?:-vs-|,)+/).filter(s => s && s.length > 2 && s !== 'mobiles'))];
  }, [params.slugs]);

  useEffect(() => {
      if (initialMobiles.length > 0) {
          initialMobiles.forEach(m => globalDeviceCache.set(m.slug, m));
      }
  }, [initialMobiles]);

  const fetchMobilesData = useCallback(async (slugs) => {
    try {
      const currentSlugs = mobiles.map(m => m.slug);
      const allPresent = slugs.every(s => currentSlugs.includes(s) || globalDeviceCache.has(s));
      if (allPresent && mobiles.length === slugs.length) return;

      setLoading(true);
      if (slugs.length >= 2) {
          fetch('/ClientApi/openapi/comparisons', { 
            method: 'POST', 
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ slugs: [...slugs].sort() }) 
          }).catch(()=>{});
      }

      const cacheMiss = [];
      const finalData = [];
      slugs.forEach(s => { 
          const c = globalDeviceCache.get(s); 
          if(c) finalData.push(c); 
          else cacheMiss.push(s); 
      });

      if (cacheMiss.length > 0) {
        const results = await Promise.all(cacheMiss.map(async (slug) => {
              const [mRes, rRes] = await Promise.all([
                 fetch(`/ClientApi/openapi/mobiles/${slug}`).then(r=>r.json()),
                 fetch(`/ClientApi/openapi/reviews?mobileSlug=${slug}`).then(r=>r.json())
              ]);
              if(mRes.data) {
                 const combined = { ...mRes.data, reviews: rRes.success ? { averageRatings: rRes.averageRatings, reviews: rRes.reviews } : null };
                 globalDeviceCache.set(slug, combined);
                 return combined;
              }
              return null;
        }));
        results.filter(Boolean).forEach(m => finalData.push(m));
      }
      setMobiles(slugs.map(s => finalData.find(m => m.slug === s)).filter(Boolean));
    } catch (err) { console.error(err); toast.error('Failed to load data'); } 
    finally { setLoading(false); }
  }, [mobiles]);

  useEffect(() => {
    if (uniqueSlugs.length > 0) {
      const stateSlugs = mobiles.map(m => m.slug).sort().join('-');
      const urlSlugs = [...uniqueSlugs].sort().join('-');
      if (stateSlugs !== urlSlugs) fetchMobilesData(uniqueSlugs);
    } else { 
        if (mobiles.length > 0 && uniqueSlugs.length === 0) setMobiles([]); 
        setLoading(false); 
    }
  }, [uniqueSlugs, fetchMobilesData, mobiles]);

  const [benchScores, setBenchScores] = useState({});
  const slugKey = mobiles.map(m => m.slug).join(',');

  useEffect(() => {
    if (!slugKey) return;
    let cancelled = false;
    fetch(`/ClientApi/openapi/benchmarks/scores?slugs=${encodeURIComponent(slugKey)}`)
      .then(r => r.json())
      .then(res => { if (!cancelled && res.success) setBenchScores(res.data || {}); })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [slugKey]);

  const addToComparison = (m) => {
    if(uniqueSlugs.includes(m.slug)) return toast.error('Already added');
    if(uniqueSlugs.length >= MAX_DEVICES) return toast.error('Max limit reached');
    router.push(generateCanonicalPath([...uniqueSlugs, m.slug]));
    setShowModal(false);
  };

  const removeMobile = (slug) => router.push(generateCanonicalPath(uniqueSlugs.filter(s => s !== slug)));

  const renderStars = (r) => (
    <div className="flex">{[...Array(5)].map((_,i) => {
        if(i < Math.floor(r)) return <Star key={i} className="w-3 h-3 text-yellow-400 fill-yellow-400"/>;
        if(i === Math.floor(r) && r%1>=0.5) return <StarHalf key={i} className="w-3 h-3 text-yellow-400 fill-yellow-400"/>;
        return <Star key={i} className="w-3 h-3 text-gray-300"/>;
    })}</div>
  );

  const isScrollMode = mobiles.length > 2;
  const labelWidthClass = `sticky left-0 z-30 bg-gray-50 border-r border-b 
    ${isScrollMode ? 'min-w-[100px] w-[100px] sm:min-w-[130px] sm:w-[130px]' : 'w-[100px] sm:w-[130px]'}`;
  
  const colWidthClass = isScrollMode 
    ? 'min-w-[130px] w-[130px] sm:min-w-[190px] sm:w-[190px] shrink-0' 
    : 'flex-1 min-w-0 w-auto';

  const renderHeaderSection = () => (
    <section className="w-full bg-white border-b sticky top-[60px] z-40 shadow-sm transition-all" aria-label="Devices comparison">
        <div className={`flex items-stretch pt-3 px-0 pb-4 ${isScrollMode ? 'overflow-x-auto custom-scrollbar snap-x snap-mandatory touch-pan-x gap-0' : 'w-full justify-between gap-3 px-4'}`}>
            <div className={`shrink-0 hidden sm:block ${isScrollMode ? 'min-w-[100px] w-[100px] sm:min-w-[140px] sm:w-[140px]' : 'w-[100px] sm:w-[140px]'}`}></div>
            <div className={`flex ${isScrollMode ? '' : 'flex-1 w-full gap-4'}`}>
                {mobiles.map((m, idx) => {
                    const rating = m.reviews?.averageRatings?.overall || 0;
                    return (
                        <article key={`${m.slug}-${idx}`} 
                            className={`relative flex flex-col bg-gradient-to-b from-white to-gray-50 border-r last:border-r-0 sm:border rounded-none sm:rounded-xl p-2.5 sm:p-3 shadow-none sm:shadow-sm transition-all overflow-hidden group
                            ${colWidthClass} ${isScrollMode ? 'snap-start border-b sm:border-b-0 mx-0' : ''}`}>
                            
                            <button 
                              onClick={() => removeMobile(m.slug)} 
                              className="absolute top-2 right-2 p-1.5 bg-gray-100 rounded-full hover:bg-red-100 text-gray-400 hover:text-red-500 z-10 transition-colors opacity-0 group-hover:opacity-100"
                              aria-label={`Remove ${m.brand} ${m.model} from comparison`}
                            >
                                <X className="w-3 h-3 sm:w-4 sm:h-4"/>
                            </button>
                            
                            <div className="relative h-24 sm:h-32 mb-2.5 w-full bg-white rounded-lg border border-gray-100 flex items-center justify-center overflow-hidden">
                                <Image 
                                  src={m.headerImage} 
                                  alt="" 
                                  fill 
                                  className="object-contain p-1" 
                                  sizes="(max-width: 640px) 140px, 180px" 
                                  priority={idx<2}
                                />
                            </div>
                            
                            <div className="flex-1 flex flex-col min-h-0">
                                <h3 className="text-xs sm:text-sm font-bold text-gray-900 leading-tight line-clamp-2 min-h-[2.2em]">
                                    {m.brand} {m.model}
                                </h3>
                                
                                <div className="flex items-center justify-center gap-2 mt-1.5 mb-2">
                                    <div className="flex gap-0.5">{renderStars(rating)}</div>
                                    {rating > 0 && (
                                        <span className="text-[10px] sm:text-xs font-semibold text-gray-600 bg-gray-100 px-1.5 py-0.5 rounded-full">
                                            {rating.toFixed(1)}
                                        </span>
                                    )}
                                </div>
                                
                                {m.sections?.['BATTERY'] && (
                                    <div className="text-[10px] text-gray-500 mt-auto pt-2 border-t border-gray-200">
                                        <dl className="space-y-0.5">
                                            {m.sections['BATTERY'].slice(0, 1).map((spec, i) => (
                                                <div key={i} className="flex justify-between">
                                                    <dt className="font-medium text-gray-600">Battery:</dt>
                                                    <dd className="text-gray-700 font-semibold text-right">{spec.description?.split(' ')[0] || '-'}</dd>
                                                </div>
                                            ))}
                                        </dl>
                                    </div>
                                )}
                            </div>
                        </article>
                    );
                })}
                {mobiles.length < MAX_DEVICES && (
                    <button 
                      onClick={()=>setShowModal(true)} 
                      className={`border-2 border-dashed border-blue-300 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-blue-50/80 hover:border-blue-400 transition-all bg-blue-50/30 ml-2 sm:ml-3 my-auto
                      ${isScrollMode ? 'min-w-[100px] w-[100px] sm:min-w-[140px] sm:w-[140px] flex-shrink-0 snap-start' : 'w-[100px] sm:w-[140px] flex-shrink-0'}`}
                      aria-label="Add another device to comparison"
                    >
                        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-blue-200 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                          <Plus className="w-5 h-5 sm:w-6 sm:h-6 text-blue-700 font-bold"/>
                        </div>
                        <span className="text-xs font-bold text-blue-700 uppercase tracking-wide text-center px-1">Add Device</span>
                    </button>
                )}
            </div>
        </div>
    </section>
  );

  const renderSpecs = () => {
    if (!mobiles.length) return null;
    const sections = new Set();
    mobiles.forEach(m => m.sections && Object.keys(m.sections).forEach(k => sections.add(k)));
    const sortedSections = Array.from(sections).sort();

    return sortedSections.map((sec) => {
        const titles = new Set();
        mobiles.forEach(m => m.sections?.[sec]?.forEach(s => s.title && titles.add(s.title)));
        const sortedTitles = Array.from(titles).sort();
        const mobileSpecs = mobiles.map(m => {
            const sMap = {};
            m.sections?.[sec]?.forEach(s => { if (s.title) sMap[s.title] = s.description; });
            return sMap;
        });

        const isSizeSection = /body|display|design/i.test(sec);
        const isBatterySection = /battery/i.test(sec);

        return (
            <article key={sec} className={`bg-white rounded-xl shadow-sm border mb-4 w-full max-w-full overflow-hidden flex flex-col transition-all hover:shadow-md ${isSizeSection ? 'ring-1 ring-blue-100 md:ring-2' : ''}`}>
                <header className="bg-gradient-to-r from-gray-50 to-white px-3 py-2 border-b flex items-center gap-2.5 shrink-0">
                    <div className={`w-1.5 h-5 ${isSizeSection ? 'bg-gradient-to-b from-indigo-600 to-indigo-400' : isBatterySection ? 'bg-gradient-to-b from-green-600 to-green-400' : 'bg-gradient-to-b from-blue-600 to-blue-400'} rounded-full`}></div>
                    <h2 className="font-bold text-gray-900 text-xs sm:text-sm uppercase tracking-wider flex-1">
                        {sec}
                    </h2>
                    <span className="text-[10px] text-gray-500 font-medium">{sortedTitles.length} specs</span>
                </header>
                <div className={`w-full ${isScrollMode ? 'overflow-x-auto overflow-y-hidden custom-scrollbar touch-pan-x' : ''} pb-0`}>
                    <table className={`border-collapse text-sm text-left ${isScrollMode ? 'w-max' : 'w-full table-fixed'}`}>
                        <thead>
                            <tr>
                                <th className={`${labelWidthClass} p-2 text-gray-600 font-semibold text-[10px] sm:text-xs uppercase tracking-wider shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)] bg-gray-50`}>
                                    <span className="block">Specification</span>
                                </th>
                                {mobiles.map((m, i) => (
                                    <th key={i} className={`p-2 border-r border-gray-100 font-bold text-gray-900 bg-white text-center align-middle ${colWidthClass}`}>
                                        <div className="line-clamp-2 text-[10px] sm:text-xs px-1 text-gray-700">{m.model}</div>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {sortedTitles.map((t, tIdx) => {
                                const benchCategory = getBenchCategory(sec, t);
                                const winnerIdx = benchCategory
                                    ? getBenchWinner(benchCategory, mobiles, benchScores)
                                    : getSpecWinner(t, mobileSpecs);
                                const isEven = tIdx % 2 === 0;
                                return (
                                    <tr key={t} className={isEven ? 'bg-white hover:bg-blue-50/30' : 'bg-gray-50/40 hover:bg-blue-50/40'}>
                                        <th className={`${labelWidthClass} p-2 font-medium text-gray-700 text-[10px] sm:text-xs shadow-[2px_0_5px_-2px_rgba(0,0,0,0.08)] align-middle ${isEven ? 'bg-white' : 'bg-gray-50/60'}`}>
                                            <span className="block font-semibold">{t}</span>
                                        </th>
                                        {mobiles.map((m, mIdx) => {
                                            const description = m.sections?.[sec]?.find(s => s.title === t)?.description;
                                            const cleanDescription = (!description || description === '--' || description === '-') ? '-' : description;
                                            const isWinner = winnerIdx === mIdx && cleanDescription !== '-';
                                            
                                            return (
                                                <td 
                                                  key={mIdx} 
                                                  className={`p-2 border-r border-gray-100 text-[10px] sm:text-xs align-middle text-center ${colWidthClass} transition-colors ${isWinner ? 'bg-gradient-to-b from-green-50 to-green-50/40 font-semibold text-gray-900' : isEven ? 'bg-white' : 'bg-gray-50/40'}`}
                                                >
                                                    <div className="flex flex-col items-center justify-center w-full h-full min-h-[36px]">
                                                        {isWinner && (
                                                            <span className="text-[8px] sm:text-[9px] text-green-700 font-bold uppercase mb-0.5 flex items-center gap-0.5 px-1">
                                                              <Trophy className="w-2.5 h-2.5 flex-shrink-0" /> Best
                                                            </span>
                                                        )}
                                                        <span className={`break-words hyphens-auto whitespace-normal w-full px-1 block leading-snug ${isWinner ? 'font-semibold text-gray-900' : 'text-gray-600'}`}>
                                                            {cleanDescription}
                                                        </span>
                                                        {benchCategory && benchScores[m.slug]?.[benchCategory] > 0 && (
                                                            <span className="mt-0.5 text-[9px] sm:text-[10px] text-gray-400">
                                                                Score {Math.round(benchScores[m.slug][benchCategory])}
                                                            </span>
                                                        )}
                                                    </div>
                                                </td>
                                            );
                                        })}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </article>
        );
    });
  };

  const renderSeoSection = () => {
    if (mobiles.length < 2) return null;
    const names = mobiles.map(m => m.model).join(' vs ');
    
    return (
      <section className="mt-8 bg-gradient-to-br from-white to-blue-50 rounded-2xl p-5 sm:p-6 border border-blue-100 shadow-sm">
        <h2 className="text-lg sm:text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-blue-600"/>
            {names} Comparison Summary
        </h2>
        <p className="text-gray-700 text-sm leading-relaxed mb-6">
            Comprehensive <strong>{names} dimensions comparison</strong> covering <strong>battery capacity</strong>, <strong>physical size</strong>, and key hardware specifications. This detailed analysis helps you make an informed purchase decision by comparing mAh battery capacity, charging speeds, thickness, weight, display, and processor capabilities.
        </p>
        <dl className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            <article className="p-4 bg-white rounded-xl border border-green-200 hover:border-green-400 transition-all hover:shadow-md group cursor-default">
                <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-green-100 to-green-50 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Battery className="w-5 h-5 text-green-600"/>
                    </div>
                    <dt className="font-bold text-gray-800">Battery Capacity</dt>
                </div>
                <dd className="text-sm text-gray-600 leading-relaxed">Compare mAh ratings and fast charging technologies. Higher mAh indicates longer battery life. Check charging speeds (W rating) for actual usage performance.</dd>
            </article>
            <article className="p-4 bg-white rounded-xl border border-indigo-200 hover:border-indigo-400 transition-all hover:shadow-md group cursor-default">
                <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-100 to-indigo-50 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Maximize2 className="w-5 h-5 text-indigo-600"/>
                    </div>
                    <dt className="font-bold text-gray-800">Dimensions & Weight</dt>
                </div>
                <dd className="text-sm text-gray-600 leading-relaxed">Physical measurements in mm and weight in grams. Thinner phones offer better portability, while heavier phones often indicate better build quality.</dd>
            </article>
            <article className="p-4 bg-white rounded-xl border border-orange-200 hover:border-orange-400 transition-all hover:shadow-md group cursor-default">
                <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-orange-100 to-orange-50 flex items-center justify-center group-hover:scale-110 transition-transform">
                        <BarChart3 className="w-5 h-5 text-orange-600"/>
                    </div>
                    <dt className="font-bold text-gray-800">Display & Hardware</dt>
                </div>
                <dd className="text-sm text-gray-600 leading-relaxed">Screen size (inches), refresh rate (Hz), and pixel density (ppi). Processor speed (GHz) and RAM directly affect performance and multitasking ability.</dd>
            </article>
        </dl>
      </section>
    );
  };

  if(loading && !mobiles.length) return (
    <div className="h-[60vh] flex flex-col items-center justify-center">
        <Loader2 className="w-10 h-10 animate-spin text-blue-600 mb-4"/>
        <p className="text-gray-500 font-medium">Fetching comparison data...</p>
    </div>
  );

  return (
    <>
    <ScrollStyles />
    <main className="bg-gradient-to-br from-gray-50 via-white to-blue-50 w-full max-w-[100vw] overflow-x-hidden min-h-screen pb-12 pt-3">
       <div className="container mx-auto max-w-7xl">
           <nav className="px-4 mb-4 flex justify-between items-center" aria-label="Page navigation">
                <button 
                  onClick={()=>router.back()} 
                  className="text-sm font-medium flex items-center gap-1.5 text-gray-600 hover:text-blue-600 transition-colors hover:bg-white px-3 py-2 rounded-lg"
                  aria-label="Go back to previous page"
                >
                    <ChevronLeft className="w-4 h-4"/> Back
                </button>
                {mobiles.length > 0 && (
                    <div className="text-[11px] font-bold bg-gradient-to-r from-blue-600 to-blue-500 text-white px-3 py-1.5 rounded-full shadow-sm">
                        📱 {mobiles.length} Device{mobiles.length !== 1 ? 's' : ''} Compared
                    </div>
                )}
           </nav>

           {mobiles.length > 0 ? (
               <article className="space-y-4 w-full">
                   <header className="px-4 text-center mb-6">
                        <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 leading-tight mb-2">
                            {mobiles.length >= 2 
                              ? `${mobiles.map(m => `${m.brand} ${m.model}`).join(' vs ')} Comparison` 
                              : 'Phone Comparison'}
                        </h1>
                        <p className="text-gray-600 text-sm sm:text-base max-w-2xl mx-auto">
                            Detailed side-by-side comparison of phone size, battery capacity, and hardware specifications
                        </p>
                   </header>
                   {renderHeaderSection()}
                   <section className="w-full px-2 sm:px-4 mt-4" aria-label="Specifications">
                       {/* <ComparisonAdSlot/> */}
                       {renderSpecs()}
                       {renderSeoSection()}
                   </section>
               </article>
           ) : (
               <article className="px-4 w-full">
                   {/* Hero Section */}
                   <div className="bg-gradient-to-br from-white to-blue-50 rounded-2xl shadow-lg p-8 sm:p-12 text-center border border-blue-100 max-w-3xl mx-auto mt-8">
                       <div className="w-20 h-20 bg-gradient-to-br from-blue-100 to-blue-50 rounded-full flex items-center justify-center mx-auto mb-6 shadow-md">
                           <Smartphone className="w-10 h-10 text-blue-600"/>
                       </div>
                       <h1 className="text-3xl sm:text-4xl font-bold mb-4 text-gray-900">
                           Compare Mobile Phones Side by Side
                       </h1>
                       <p className="text-gray-600 text-base sm:text-lg mb-6 max-w-xl mx-auto leading-relaxed">
                           Compare up to five phones side by side. Review available specifications such as dimensions, display, camera, battery and hardware, then weigh the differences against your own priorities.
                       </p>
                       <button
                         onClick={()=>setShowModal(true)}
                         className="px-8 py-4 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-xl font-bold shadow-lg hover:shadow-xl hover:from-blue-700 hover:to-blue-800 transition-all flex items-center gap-2 mx-auto transform hover:scale-105"
                         aria-label="Open device selection modal"
                       >
                           <Plus className="w-5 h-5 font-bold"/> Start Comparing Phones
                       </button>
                   </div>

                   {/* SEO Content Section */}
                   <section className="max-w-5xl mx-auto mt-12 space-y-10">
                       {/* Features Grid */}
                       <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                           <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                               <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-4">
                                   <Maximize2 className="w-6 h-6 text-blue-600"/>
                               </div>
                               <h3 className="font-bold text-gray-900 mb-2">Phone Size Comparison</h3>
                               <p className="text-sm text-gray-600">Review available phone dimensions, screen size and weight to see how the selected devices differ in size.</p>
                           </div>
                           <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                               <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center mb-4">
                                   <Battery className="w-6 h-6 text-green-600"/>
                               </div>
                               <h3 className="font-bold text-gray-900 mb-2">Battery & Performance</h3>
                               <p className="text-sm text-gray-600">Compare available battery, processor and memory specifications across your selected phones.</p>
                           </div>
                           <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
                               <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center mb-4">
                                   <BarChart3 className="w-6 h-6 text-purple-600"/>
                               </div>
                               <h3 className="font-bold text-gray-900 mb-2">Specs & Camera</h3>
                               <p className="text-sm text-gray-600">Review camera, display and storage specifications side by side.</p>
                           </div>
                       </div>

                       {/* SEO Rich Content */}
                       <div className="bg-gradient-to-r from-gray-50 to-white rounded-2xl p-6 sm:p-8 border">
                           <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-4">
                               How to Compare Mobile Phones
                           </h2>
                           <div className="prose prose-sm max-w-none text-gray-600 space-y-4">
                               <p>
                                   Use this <strong>phone comparison</strong> tool to place up to five listed smartphones side by side. Start with the differences that matter to your decision, such as a phone&apos;s size, display, camera, battery or hardware specifications.
                               </p>
                               <p>
                                   Specifications can help narrow a shortlist, but no single number determines which phone is right for everyone. Check the available device details and confirm current prices, regional variants and availability with the seller or manufacturer before buying.
                               </p>
                               <h3 className="text-lg font-semibold text-gray-800 mt-6 mb-2">Details to compare</h3>
                               <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 list-none pl-0">
                                   <li className="flex items-center gap-2 text-sm">
                                       <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span>
                                       Dimensions and weight
                                   </li>
                                   <li className="flex items-center gap-2 text-sm">
                                       <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span>
                                       Display specifications
                                   </li>
                                   <li className="flex items-center gap-2 text-sm">
                                       <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span>
                                       Camera specifications
                                   </li>
                                   <li className="flex items-center gap-2 text-sm">
                                       <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span>
                                       Battery details
                                   </li>
                                   <li className="flex items-center gap-2 text-sm">
                                       <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span>
                                       Processor and memory
                                   </li>
                                   <li className="flex items-center gap-2 text-sm">
                                       <span className="w-1.5 h-1.5 bg-blue-500 rounded-full"></span>
                                       Storage options
                                   </li>
                               </ul>
                           </div>
                       </div>

                       {/* FAQ Section for SEO */}
                       <div className="bg-white rounded-2xl p-6 sm:p-8 border shadow-sm">
                           <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                               <TrendingUp className="w-5 h-5 text-blue-600"/>
                               Frequently Asked Questions
                           </h2>
                           <div className="space-y-5">
                               <details className="group border-b pb-4">
                                   <summary className="font-semibold text-gray-800 cursor-pointer hover:text-blue-600 transition-colors list-none flex justify-between items-center">
                                       How do I compare mobile phones?
                                       <span className="text-blue-500 group-open:rotate-180 transition-transform">▼</span>
                                   </summary>
                                   <p className="mt-3 text-sm text-gray-600">Select &quot;Start Comparing Phones,&quot; search the available device list, and add up to five phones. Their available specifications will appear side by side.</p>
                               </details>
                               <details className="group border-b pb-4">
                                   <summary className="font-semibold text-gray-800 cursor-pointer hover:text-blue-600 transition-colors list-none flex justify-between items-center">
                                       Can I compare phone sizes and dimensions?
                                       <span className="text-blue-500 group-open:rotate-180 transition-transform">▼</span>
                                   </summary>
                                   <p className="mt-3 text-sm text-gray-600">The comparison shows dimensions and weight when those details are available for the selected phones. Use them to understand how the listed devices differ in size.</p>
                               </details>
                               <details className="group border-b pb-4">
                                   <summary className="font-semibold text-gray-800 cursor-pointer hover:text-blue-600 transition-colors list-none flex justify-between items-center">
                                       Which phones can I compare?
                                       <span className="text-blue-500 group-open:rotate-180 transition-transform">▼</span>
                                   </summary>
                                   <p className="mt-3 text-sm text-gray-600">You can compare phones that appear in the device selector. The available models depend on the devices listed in DeviceDecode.</p>
                               </details>
                               <details className="group">
                                   <summary className="font-semibold text-gray-800 cursor-pointer hover:text-blue-600 transition-colors list-none flex justify-between items-center">
                                       Is this phone comparison tool free?
                                       <span className="text-blue-500 group-open:rotate-180 transition-transform">▼</span>
                                   </summary>
                                   <p className="mt-3 text-sm text-gray-600">Yes. You can use the phone comparison tool without creating an account, and compare up to five devices at a time.</p>
                               </details>
                           </div>
                       </div>
                   </section>
               </article>
           )}
<ComparisonAdSlot />
           <section className="mt-12 px-4 w-full" aria-label="Popular comparisons">
               <PopularComparisons/>
           </section>
           
           {showModal && (
               <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gray-900/70 backdrop-blur-sm p-4" role="dialog" aria-modal="true" aria-labelledby="modal-title">
                   <article className="bg-white w-full max-w-md rounded-2xl shadow-2xl h-[70vh] flex flex-col overflow-hidden border border-gray-200">
                       <header className="p-5 border-b bg-gradient-to-r from-gray-50 to-white flex justify-between items-center">
                           <h2 id="modal-title" className="font-bold text-lg text-gray-900">
                             {mobiles.length > 0 ? `Add Device ${mobiles.length + 1}` : 'Add Device to Compare'}
                           </h2>
                           <button 
                             onClick={()=>setShowModal(false)} 
                             className="p-2 hover:bg-gray-200 rounded-full transition text-gray-600 hover:text-gray-900"
                             aria-label="Close dialog"
                           >
                               <X className="w-5 h-5"/>
                           </button>
                       </header>
                       <div className="flex-1 overflow-y-auto p-5 custom-scrollbar bg-gray-50/30">
                           <SearchComponent onSelect={addToComparison} currentSlugs={uniqueSlugs}/>
                       </div>
                   </article>
               </div>
           )}
       </div>
    </main>
    </>
  );
};

export default ComparisonPage;
