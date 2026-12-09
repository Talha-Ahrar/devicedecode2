'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { getVisitorCountry } from '@/lib/visitorCountry';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const defaultSlides = [
  {
    title: 'Mobile Phone Specifications & Reviews',
    description: 'Compare detailed smartphone specs and features.',
    link: '/mobiles',
    imageBase64Desktop: '/images/mobile info and review.webp',
    imageBase64Mobile: '/images/mobile info and review.webp',
  },
  {
    title: 'Latest Smartphone News & Updates',
    description: 'Stay updated with the newest mobile releases.',
    link: '/news',
    imageBase64Desktop: '/images/ariclesandnews.webp',
    imageBase64Mobile: '/images/ariclesandnews.webp',
  },
];

export default function HeroSlider() {
  // Start with default slides for fast SSR, then load actual promotions with images
  const [slides, setSlides] = useState(defaultSlides);
  const [current, setCurrent] = useState(0);
  const [isMobile, setIsMobile] = useState(false);

  // Detect mobile device
  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Fetch user country first, then fetch promotions filtered by country
  useEffect(() => {
    const fetchPromotionsWithCountry = async () => {
      const readJson = async (response) => {
        if (!response.ok) return null;
        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) return null;
        const text = await response.text();
        if (!text.trim()) return null;
        try {
          return JSON.parse(text);
        } catch {
          return null;
        }
      };

      try {
        // 1. Get user's country
        const country = await getVisitorCountry();

        // 2. Fetch promotions with country header
        const res = await fetch('/ClientApi/openapi/headerslider', {
          headers: { 'x-user-country': country },
          signal: AbortSignal.timeout(6000),
        });
        const data = await readJson(res);

        if (data?.success && Array.isArray(data.promotions) && data.promotions.length > 0) {
          // Additional client-side filtering for targetCountries
          const filtered = data.promotions.filter(promo => {
            if (!promo.targetCountries || promo.targetCountries.length === 0) return true;
            if (promo.targetCountries.length >= 190) return true;
            return promo.targetCountries.includes(country);
          });

          if (filtered.length > 0) {
            setSlides(filtered);
          }
        }
      } catch (error) {
        if (error?.name !== 'AbortError' && error?.name !== 'TimeoutError') {
          console.warn('Promotions unavailable; using default slides.');
        }
        // Keep showing default slides on error
      }
    };

    fetchPromotionsWithCountry();
  }, []);

  // Auto-slide timer
  useEffect(() => {
    if (slides.length <= 1) return;
    // Reset to first slide when slides change (after country filter)
    setCurrent(0);
    const timer = setInterval(() => {
      setCurrent((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [slides]);

  const getImage = useCallback((slide) => {
    const img = isMobile
      ? (slide.imageBase64Mobile || slide.imageBase64Desktop)
      : (slide.imageBase64Desktop || slide.imageBase64Mobile);
    return img || '/images/mobile info and review.webp';
  }, [isMobile]);

  const prev = () => setCurrent((current - 1 + slides.length) % slides.length);
  const next = () => setCurrent((current + 1) % slides.length);

  return (
    <div className="relative w-full bg-gradient-to-br from-indigo-800 via-indigo-900 to-indigo-950 rounded-xl overflow-hidden">
      <div className="max-w-7xl mx-auto px-3 py-4">
        <div className="grid md:grid-cols-2 gap-4 items-center">

          {/* Text Content */}
          <div className="order-2 md:order-1 space-y-3">
            {/* Slide indicators */}
            <div className="flex gap-1.5">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrent(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  className={`h-1 rounded-full transition-all duration-300 ${
                    idx === current ? 'w-6 bg-indigo-300' : 'w-2 bg-white/20 hover:bg-white/40'
                  }`}
                />
              ))}
            </div>

            {/* Title */}
            <h2 className="text-xl md:text-2xl font-bold text-white leading-tight line-clamp-2">
              {slides[current]?.title}
            </h2>

            {/* Description */}
            <p className="text-sm text-indigo-100/80 line-clamp-2">
              {slides[current]?.description}
            </p>

            {/* CTA Buttons */}
            <div className="flex gap-2 pt-1">
              {slides[current]?.link && (
                <Link
                  href={slides[current].link}
                  className="px-4 py-1.5 bg-white text-indigo-900 font-semibold rounded-full text-xs hover:bg-indigo-50 transition-colors"
                >
                  View Details
                </Link>
              )}
              <Link
                href="/mobiles"
                className="px-4 py-1.5 bg-indigo-600/80 text-white font-semibold rounded-full text-xs hover:bg-indigo-600 transition-colors"
              >
                Browse Mobiles
              </Link>
            </div>
          </div>

          {/* Image Slider */}
          <div className="order-1 md:order-2 relative group">
            <div className="relative h-[180px] md:h-[200px] rounded-lg overflow-hidden bg-black/10">
              {slides.map((slide, idx) => (
                <div
                  key={idx}
                  className={`absolute inset-0 transition-opacity duration-500 ${
                    idx === current ? 'opacity-100' : 'opacity-0 pointer-events-none'
                  }`}
                >
                  <Image
                    src={getImage(slide)}
                    alt={slide.title || 'DeviceDecode Promotion'}
                    fill
                    sizes="(max-width: 768px) 100vw, 50vw"
                    priority={idx === 0}
                    className="object-cover"
                    unoptimized={getImage(slide).startsWith('data:')}
                  />
                </div>
              ))}

              {/* Navigation arrows */}
              {slides.length > 1 && (
                <>
                  <button
                    onClick={prev}
                    aria-label="Previous slide"
                    className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-black/40 hover:bg-black/60 text-white rounded-full opacity-0 group-hover:opacity-100 transition-all duration-200"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    onClick={next}
                    aria-label="Next slide"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-black/40 hover:bg-black/60 text-white rounded-full opacity-0 group-hover:opacity-100 transition-all duration-200"
                  >
                    <ChevronRight size={18} />
                  </button>
                </>
              )}

              {/* Company badge if promotional */}
              {slides[current]?.isPromotional && slides[current]?.companyName && (
                <div className="absolute bottom-2 right-2 px-2 py-0.5 bg-black/50 text-white/80 text-[9px] rounded-full backdrop-blur-sm">
                  Sponsored by {slides[current].companyName}
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
