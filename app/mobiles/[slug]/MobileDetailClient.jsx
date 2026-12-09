'use client';

import Link from "next/link";
import React, { useState, useEffect, memo, Suspense } from 'react';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import {
  Loader2, ChevronRight, Share2, Calendar, Shield, Info,
  CheckCircle, Zap, DollarSign, Cpu, Battery,
  Smartphone, Layers, Sparkles, Tag, Flame, Monitor, MemoryStick
} from 'lucide-react';
import { useAuth } from '@/components/client/AuthContext';
import { LoginDialog } from '@/components/client/AuthComponents';
import FavoriteButton from '@/components/FavoriteButton';
import toast from 'react-hot-toast';
import CommentSection from "@/components/CommentSection";
import { getRamStorageVariants } from '@/lib/mobileVariants.mjs';

// Lazy load heavy components
const AdUnit = dynamic(() => import('@/components/AdUnit'), {
  loading: () => <div className="h-[100px] bg-gray-50 rounded-xl animate-pulse" />,
  ssr: false
});

const ReviewSection = dynamic(() => import('./ReviewSection'), {
  loading: () => <div className="h-32 bg-gray-50 rounded-xl animate-pulse" />,
  ssr: true
});

// Quick Specs Card Component
const QuickSpecCard = memo(({ icon: Icon, label, value, color = "blue" }) => {
  if (!value) return null;
  const colors = {
    blue: "bg-blue-50 text-blue-600 border-blue-100",
    purple: "bg-purple-50 text-purple-600 border-purple-100",
    green: "bg-green-50 text-green-600 border-green-100",
    orange: "bg-orange-50 text-orange-600 border-orange-100"
  };
  return (
    <div className={`flex items-center gap-2 px-3 py-2 rounded-xl border ${colors[color]} bg-opacity-50`}>
      <Icon className="w-4 h-4 flex-shrink-0" />
      <div className="min-w-0">
        <p className="text-[10px] font-medium text-gray-500 uppercase">{label}</p>
        <p className="text-xs font-bold truncate">{value}</p>
      </div>
    </div>
  );
});
QuickSpecCard.displayName = 'QuickSpecCard';

// Sidebar Mini Card - uses API route for images
const MobileMiniCard = memo(({ mobile, badge }) => (
  <Link
    href={`/mobiles/${mobile.slug}`}
    className="group flex items-center gap-3 p-2 rounded-xl hover:bg-gray-50 transition-colors"
  >
    <div className="relative w-12 h-12 bg-white rounded-lg overflow-hidden flex-shrink-0 border border-gray-100">
      <Image
        src={`/api/mobile-image/${mobile.slug}`}
        alt={`${mobile.brand} ${mobile.model}`}
        fill
        sizes="48px"
        className="object-contain p-1 group-hover:scale-110 transition-transform"
      />
    </div>
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-1.5">
        <span className="text-[10px] font-bold text-blue-600 uppercase">{mobile.brand}</span>
        {badge && (
          <span className="text-[9px] font-bold bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded-full">
            {badge}
          </span>
        )}
      </div>
      <h4 className="text-xs font-semibold text-gray-900 truncate group-hover:text-blue-600">
        {mobile.model}
      </h4>
    </div>
  </Link>
));
MobileMiniCard.displayName = 'MobileMiniCard';

// Specs Table Component
const SpecsTable = memo(({ data, title }) => {
  if (!data || !Object.values(data).length) return null;
  const validSpecs = Array.isArray(data) ? data : Object.values(data);
  const safeSpecs = validSpecs.filter(item => item && item.description);
  if (safeSpecs.length === 0) return null;

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden mb-3">
      <div className="bg-gradient-to-r from-gray-50 to-white px-4 py-3 border-b border-gray-100">
        <h3 className="font-bold text-gray-800 text-sm capitalize flex items-center gap-2">
          <div className="w-1 h-4 bg-blue-600 rounded-full" />
          {title}
        </h3>
      </div>
      <dl className="divide-y divide-gray-50">
        {safeSpecs.map((item, index) => (
          <div
            key={index}
            className="grid grid-cols-1 sm:grid-cols-3 px-4 py-3 hover:bg-gray-50/50 transition-colors text-xs"
          >
            <dt className="font-medium text-gray-600">{item.title}</dt>
            <dd className="mt-1 sm:mt-0 sm:col-span-2 text-gray-900 font-medium flex items-center justify-between gap-2">
              <span>{item.description}</span>
              {item.link && (
                <a
                  href={item.link}
                  target="_blank"
                  rel="nofollow noopener"
                  className="text-blue-600 hover:text-blue-800"
                  aria-label="More info"
                >
                  <Info className="w-3.5 h-3.5" />
                </a>
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
});
SpecsTable.displayName = 'SpecsTable';

// Main Component
export default function MobileDetailClient({ slug, initialMobileData = null }) {
  const [mobile, setMobile] = useState(initialMobileData);
  const [trends, setTrends] = useState({ recentlyReleased: [], upcomingPhones: [], topComparisons: [] });
  const [loading, setLoading] = useState(!initialMobileData);
  const [visitorCountry, setVisitorCountry] = useState('United States');
  const [loginDialogOpen, setLoginDialogOpen] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [mobileRes, trendRes] = await Promise.all([
          !initialMobileData ? fetch(`/ClientApi/openapi/mobiles/${slug}`) : Promise.resolve(null),
          fetch('/ClientApi/openapi/mobile-trends')
        ]);

        if (mobileRes) {
          const mData = await mobileRes.json();
          if (mData.success) setMobile(mData.data);
        }
        const tData = await trendRes.json();
        if (tData.success) setTrends(tData.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [slug, initialMobileData]);

  useEffect(() => {
    const fetchCountry = async () => {
      try {
        const res = await fetch('/api/country');
        const data = await res.json();
        setVisitorCountry(data.country && data.country !== 'Unknown' ? data.country : 'United States');
      } catch {
        setVisitorCountry('United States');
      }
    };
    fetchCountry();
  }, []);

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${mobile.brand} ${mobile.model} Specs & Features`,
          text: mobile.metaDescription,
          url: window.location.href
        });
      } else {
        await navigator.clipboard.writeText(window.location.href);
        toast.success('Link copied!');
      }
    } catch (e) {
      console.error(e);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="animate-spin w-10 h-10 text-blue-600" />
      </div>
    );
  }

  if (!mobile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Smartphone className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-gray-900">Device Not Found</h1>
          <Link href="/mobiles" className="text-blue-600 font-medium mt-2 inline-block hover:underline">
            Browse all phones
          </Link>
        </div>
      </div>
    );
  }

  const isComingSoon = !mobile.releaseDate || mobile.releaseDate === 'Coming Soon';
  const ramStorageVariants = getRamStorageVariants(mobile.ramStorage);
  const ramOptions = [...new Set(ramStorageVariants.map(({ ram }) => ram))];

  return (
    <div className="bg-gray-50 min-h-screen">
      {/* Hero Section */}
      <header className="bg-white border-b border-gray-200">
        <div className="container mx-auto px-4 py-6 max-w-7xl">
          {/* Breadcrumb */}
          <nav className="text-xs text-gray-500 mb-4 flex items-center gap-1 font-medium" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-blue-600 transition-colors">Home</Link>
            <ChevronRight size={12} />
            <Link href="/mobiles" className="hover:text-blue-600 transition-colors">Mobiles</Link>
            <ChevronRight size={12} />
            <Link href={`/brand/${mobile.brand.toLowerCase()}`} className="hover:text-blue-600 transition-colors">
              {mobile.brand}
            </Link>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Product Image */}
            <div className="lg:col-span-4 flex justify-center">
              <div className="relative w-full max-w-[300px] aspect-[4/5] bg-gradient-to-br from-gray-50 to-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm">
                {mobile.headerImage && (
                  <Image
                    src={mobile.headerImage}
                    alt={`${mobile.brand} ${mobile.model} official image`}
                    fill
                    priority
                    className="object-contain p-6 hover:scale-105 transition-transform duration-500"
                    sizes="(max-width: 768px) 100vw, 300px"
                    quality={90}
                  />
                )}
                {/* Action Buttons */}
                <div className="absolute top-4 right-4 flex flex-col gap-2">
                  <FavoriteButton
                    initialIsFavorite={mobile.isFavorite}
                    mobileSlug={mobile.slug}
                    isAuthenticated={!!user}
                  />
                  <button
                    onClick={handleShare}
                    className="p-2.5 bg-white rounded-full shadow-md text-gray-500 hover:text-blue-600 transition-colors"
                    aria-label="Share this phone"
                  >
                    <Share2 className="w-5 h-5" />
                  </button>
                </div>

                {/* Status Badge */}
                {isComingSoon && (
                  <div className="absolute top-4 left-4 px-3 py-1.5 bg-amber-500 text-white text-xs font-bold rounded-full shadow-lg">
                    Coming Soon
                  </div>
                )}
              </div>
            </div>

            {/* Product Info */}
            <div className="lg:col-span-8 space-y-4">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-gray-900 tracking-tight leading-tight">
                {mobile.brand} {mobile.model}
                <span className="block text-lg sm:text-xl font-medium text-gray-500 mt-1">
                  Full Specifications
                </span>
              </h1>

              {/* Status & Views */}
              <div className="flex flex-wrap items-center gap-2">
                {!isComingSoon ? (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-50 text-green-700 rounded-full text-xs font-semibold border border-green-100">
                    <CheckCircle className="w-3.5 h-3.5" />
                    Released: {mobile.releaseDate}
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-amber-50 text-amber-700 rounded-full text-xs font-semibold border border-amber-100">
                    <Calendar className="w-3.5 h-3.5" />
                    Expected: {mobile.expectedReleaseDate || 'TBA'}
                  </div>
                )}
              </div>

              {/* Quick Specs Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <QuickSpecCard icon={Monitor} label="Display" value={mobile.displaySize} color="blue" />
                <QuickSpecCard icon={Cpu} label="Chipset" value={mobile.chipset?.split(' ')[0]} color="purple" />
                <QuickSpecCard
                  icon={MemoryStick}
                  label="RAM Options"
                  value={ramOptions.length ? ramOptions.map((ram) => `${ram}GB`).join(', ') : null}
                  color="green"
                />
                <QuickSpecCard icon={Battery} label="Battery" value={mobile.battery} color="orange" />
              </div>

              {ramStorageVariants.length > 0 && (
                <section
                  className="rounded-2xl border border-green-100 bg-green-50 p-4"
                  aria-labelledby="ram-storage-variants"
                >
                  <h2 id="ram-storage-variants" className="mb-3 text-xs font-bold uppercase text-green-900">
                    Available RAM &amp; Storage Variants
                  </h2>
                  <ul className="flex flex-wrap gap-2">
                    {ramStorageVariants.map((variant) => (
                      <li
                        key={`${variant.ram}-${variant.storage}`}
                        className="rounded-lg border border-green-100 bg-white px-3 py-2 text-xs font-semibold text-gray-700"
                      >
                        {variant.label}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Pricing */}
              {mobile.prices?.length > 0 && (
                <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-2xl p-4 border border-blue-100">
                  <h2 className="text-xs font-bold text-blue-900 uppercase mb-3 flex items-center gap-2">
                    <DollarSign size={14} />
                    Price in {visitorCountry}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {mobile.prices.slice(0, 3).map((p, i) => (
                      <div
                        key={i}
                        className="flex justify-between items-center bg-white p-3 rounded-xl shadow-sm hover:shadow-md transition-shadow"
                      >
                        <span className="text-xs font-medium text-gray-500">{p.description}</span>
                        <span className="text-lg font-black text-blue-700">${p.price}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-6 max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

          {/* Left Column - Main Content */}
          <main className="lg:col-span-8 space-y-4">
            {/* Description */}
            {mobile.metaDescription && (
              <article className="bg-white p-4 rounded-xl border border-gray-200">
                <p className="text-sm text-gray-700 leading-relaxed">{mobile.metaDescription}</p>
              </article>
            )}

            {/* Specifications */}
            <section id="specifications" aria-label="Full Specifications">
              <h2 className="text-lg font-black text-gray-900 mb-3 flex items-center gap-2">
                <Zap className="w-5 h-5 text-yellow-500" />
                Full Specifications
              </h2>
              {mobile.sections && Object.entries(mobile.sections).map(([key, value], index) => (
                <React.Fragment key={index}>
                  <SpecsTable title={key} data={value} />
                  {/* One in-content ad after readers have reached the specs. */}
                  {index === 2 && index < Object.keys(mobile.sections).length - 1 && (
                    <div className="my-4">
                      <AdUnit slot="2939320228" format="auto" minHeight="90px" />
                    </div>
                  )}
                </React.Fragment>
              ))}
            </section>

            {/* Reviews Section */}
            {!isComingSoon && (
              <section id="reviews" className="bg-white rounded-xl border border-gray-200 p-4" aria-label="User Reviews">
                <h2 className="text-base font-black text-gray-900 mb-3 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-600" />
                  User Reviews
                </h2>
                <Suspense fallback={<div className="h-32 bg-gray-50 rounded-xl animate-pulse" />}>
                  <ReviewSection mobileSlug={mobile.slug} user={user} expectedReleaseDate={mobile.expectedReleaseDate} />
                </Suspense>
              </section>
            )}

            {/* Comments */}
            <section id="comments" className="bg-white rounded-xl border border-gray-200 p-4" aria-label="Comments">
              <h2 className="text-base font-black text-gray-900 mb-3 flex items-center gap-2">
                <Flame className="w-4 h-4 text-orange-500" />
                Comments
              </h2>
              <Suspense fallback={<div className="h-40 bg-gray-50 rounded-xl animate-pulse" />}>
                <CommentSection slug={mobile.slug} contentType="mobile" user={user} />
              </Suspense>
            </section>

            {/* Tags */}
            {mobile.tags?.length > 0 && (
              <section className="bg-white rounded-xl border border-gray-200 p-4" aria-label="Related Topics">
                <h2 className="text-xs font-black text-gray-900 mb-3 flex items-center gap-2 uppercase">
                  <Tag className="w-3.5 h-3.5 text-blue-500" />
                  Related Topics
                </h2>
                <div className="flex flex-wrap gap-2">
                  {mobile.tags.map((tag, idx) => (
                    <Link
                      key={idx}
                      href={`/mobiles?search=${encodeURIComponent(tag)}`}
                      className="px-3 py-1.5 bg-gray-100 hover:bg-blue-600 hover:text-white text-gray-600 text-xs font-semibold rounded-full transition-colors"
                    >
                      {tag}
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* SEO Content Block */}
            <section className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-100">
              <h2 className="text-base font-bold text-gray-900 mb-2">
                About {mobile.brand} {mobile.model}
              </h2>
              <p className="text-sm text-gray-600 leading-relaxed">
                The {mobile.brand} {mobile.model} {isComingSoon ? 'is expected to launch' : 'was released'} in {visitorCountry}
                {mobile.releaseDate && !isComingSoon ? ` on ${mobile.releaseDate}` : ''}.
                {ramStorageVariants.length > 0 && ` Available RAM and storage variants: ${ramStorageVariants.map(({ ram, storage }) => `${ram}GB RAM / ${storage}GB storage`).join(', ')}.`}
                {mobile.displaySize && ` The phone sports a ${mobile.displaySize} display`}
                {mobile.chipset && ` powered by ${mobile.chipset}`}.
                Check the full specifications above for detailed technical information.
              </p>
            </section>
          </main>

          {/* Right Column - Sidebar */}
          <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-20 lg:self-start">
            {/* Compare Widget */}
            <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-xl p-4 text-white overflow-hidden relative">
              <div className="relative z-10">
                <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
                  <Layers size={16} />
                  Compare Phones
                </h3>
                {trends.topComparisons?.slice(0, 2).map((comp, i) => {
                  // Helper to format slug to readable name
                  const formatSlug = (slug) => slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

                  // Try to get device names from slugs array first (most reliable)
                  let parts = [];
                  if (comp.slugs && Array.isArray(comp.slugs) && comp.slugs.length >= 2) {
                    parts = comp.slugs.map(formatSlug);
                  } else if (comp.seoTitle) {
                    parts = comp.seoTitle.split(/\s+vs\s+/i).map(p => p.trim()).filter(p => p);
                  }

                  if (parts.length < 2) return null;

                  return (
                    <Link
                      key={i}
                      href={`/compare/${comp.comparisonKey}`}
                      className="block p-2 mb-2 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium transition-colors"
                    >
                      {parts[0]} <span className="text-purple-200">vs</span> {parts[1]}
                    </Link>
                  );
                })}
                <Link
                  href={`/compare/${mobile.slug}`}
                  className="block w-full text-center bg-white text-indigo-700 font-bold py-2.5 rounded-lg mt-2 hover:bg-indigo-50 transition-colors text-sm"
                >
                  Compare {mobile.model}
                </Link>
              </div>
              <div className="absolute -bottom-8 -right-8 w-32 h-32 bg-white/10 rounded-full blur-2xl" />
            </div>

            {/* Hot Comparisons */}
            {trends.topComparisons?.length > 0 && (
              <section className="bg-white rounded-xl p-4 border border-gray-200">
                <h3 className="text-xs font-bold text-gray-900 mb-3 flex items-center gap-2 uppercase">
                  <Layers className="w-3.5 h-3.5 text-indigo-600" />
                  Popular Comparisons
                </h3>
                <nav aria-label="Popular phone comparisons">
                  <ul className="space-y-1">
                    {trends.topComparisons.slice(0, 5).map((comp, i) => {
                      // Helper to format slug to readable name
                      const formatSlug = (slug) => slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

                      // Try to get device names from slugs array first (most reliable)
                      let parts = [];
                      if (comp.slugs && Array.isArray(comp.slugs) && comp.slugs.length >= 2) {
                        parts = comp.slugs.map(formatSlug);
                      } else if (comp.seoTitle) {
                        parts = comp.seoTitle.split(/\s+vs\s+/i).map(p => p.trim()).filter(p => p);
                      }

                      if (parts.length < 2) return null;

                      return (
                        <li key={i}>
                          <Link
                            href={`/compare/${comp.comparisonKey}`}
                            className="flex items-center justify-between p-2 bg-gray-50 hover:bg-indigo-50 rounded-lg text-xs transition-colors group"
                          >
                            <span className="truncate font-medium">
                              {parts[0]} <span className="text-indigo-600 font-bold">vs</span> {parts[1]}
                            </span>
                            <ChevronRight size={14} className="text-gray-400 group-hover:text-indigo-600 flex-shrink-0" />
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                </nav>
              </section>
            )}

            {/* Recently Released */}
            {trends.recentlyReleased?.length > 0 && (
              <section className="bg-white rounded-xl p-4 border border-gray-200">
                <h3 className="text-xs font-bold text-gray-900 mb-3 flex items-center gap-2 uppercase">
                  <Sparkles className="w-3.5 h-3.5 text-blue-500" />
                  Recently Released
                </h3>
                <div className="space-y-1">
                  {trends.recentlyReleased.slice(0, 5).map((m) => (
                    <MobileMiniCard key={m.slug} mobile={m} />
                  ))}
                </div>
                <Link href="/mobiles?sort=latest" className="block text-center mt-3 text-xs font-bold text-blue-600 hover:underline">
                  View all new releases
                </Link>
              </section>
            )}

            {/* Upcoming Phones */}
            {trends.upcomingPhones?.length > 0 && (
              <section className="bg-white rounded-xl p-4 border border-gray-200">
                <h3 className="text-xs font-bold text-gray-900 mb-3 flex items-center gap-2 uppercase">
                  <Calendar className="w-3.5 h-3.5 text-orange-500" />
                  Upcoming Phones
                </h3>
                <div className="space-y-1">
                  {trends.upcomingPhones.slice(0, 5).map((m) => (
                    <MobileMiniCard key={m.slug} mobile={m} badge="Soon" />
                  ))}
                </div>
              </section>
            )}

            {/* Trust Badge */}
            <div className="bg-green-50 rounded-xl p-4 border border-green-200">
              <h3 className="font-bold text-gray-900 mb-1 flex items-center gap-2 text-xs">
                <Shield size={14} className="text-green-600" />
                Verified Specifications
              </h3>
              <p className="text-xs text-gray-600 leading-relaxed">
                All specifications are sourced from official {mobile.brand} announcements and verified sources.
              </p>
            </div>
          </aside>
        </div>
      </div>

      <LoginDialog isOpen={loginDialogOpen} onClose={() => setLoginDialogOpen(false)} />
    </div>
  );
}
