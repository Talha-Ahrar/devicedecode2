'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ChevronLeft, ChevronRight } from 'lucide-react';

// CRITICAL: Single global cache with timestamp to prevent stale data
let globalSlideCache = null;
let cacheTimestamp = 0;
const CACHE_DURATION = 3600000; // 1 hour

const ImageSlider = () => {
  const [slides, setSlides] = useState(globalSlideCache || []);
  const [loading, setLoading] = useState(!globalSlideCache);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  
  const intervalRef = useRef(null);
  const hasFetchedRef = useRef(false);
  const SLIDE_DURATION = 5000;

  // Default Fallback Slides - optimized with descriptive keywords
  const defaultSlides = useMemo(() => [
    {
      title: 'Mobile Phone Specifications & Expert Reviews',
      description: 'Compare detailed smartphone specifications, prices, and features to find your next device.',
      link: '/mobiles',
      imageBase64Mobile: '/images/mobile info and review.webp', 
      imageBase64Desktop: '/images/mobile info and review.webp',
    },
    {
      title: 'Latest Smartphone News & Tech Updates',
      description: 'Stay updated with the newest mobile releases, rumors, and expert tech analysis.',
      link: '/news',
      imageBase64Mobile: '/images/ariclesandnews.webp',
      imageBase64Desktop: '/images/ariclesandnews.webp',
    },
  ], []);

  // Mobile Detection
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    const debouncedCheck = debounce(checkMobile, 200);
    window.addEventListener('resize', debouncedCheck, { passive: true });
    return () => window.removeEventListener('resize', debouncedCheck);
  }, []);

  // API Fetch Logic
  useEffect(() => {
    const now = Date.now();
    
    if (globalSlideCache && (now - cacheTimestamp) < CACHE_DURATION) {
      setSlides(globalSlideCache);
      setLoading(false);
      return;
    }

    if (hasFetchedRef.current) return;
    hasFetchedRef.current = true;
    
    const fetchPromotions = async () => {
      try {
        let country = null;
        const storedCountry = typeof window !== 'undefined' ? localStorage.getItem('visitorCountry') : null;
        if (storedCountry) {
          try {
            const parsed = JSON.parse(storedCountry);
            country = parsed.code || parsed;
          } catch { 
            country = storedCountry; 
          }
        }

        const headers = country ? { 'x-user-country': country } : {};
        
        const response = await fetch('/ClientApi/openapi/headerslider', {
          method: 'GET',
          headers,
          cache: 'force-cache',
          next: { revalidate: 3600 }
        });
        
        if (!response.ok) throw new Error('Failed to fetch');

        const data = await response.json();
        let finalSlides = defaultSlides;

        if (data.success && data.promotions?.length > 0) {
          finalSlides = data.promotions.map(promo => ({
            ...promo,
            imageBase64Mobile: promo.imageBase64Mobile || promo.imageBase64Desktop || '/images/mobile info and review.webp',
            imageBase64Desktop: promo.imageBase64Desktop || promo.imageBase64Mobile || '/images/mobile info and review.webp',
          }));
        } 
        
        globalSlideCache = finalSlides;
        cacheTimestamp = Date.now();
        setSlides(finalSlides);

      } catch (error) {
        console.error('Slider fetch error:', error);
        setSlides(defaultSlides);
        globalSlideCache = defaultSlides;
        cacheTimestamp = Date.now();
      } finally {
        setLoading(false);
      }
    };

    fetchPromotions();
  }, [defaultSlides]); 

  // Auto Play
  useEffect(() => {
    if (!isPaused && slides.length > 1) {
      intervalRef.current = setInterval(() => {
        setCurrentIndex((prev) => (prev + 1) % slides.length);
      }, SLIDE_DURATION);
    }
    return () => clearInterval(intervalRef.current);
  }, [isPaused, slides.length]);

  const goToSlide = (index) => {
    setCurrentIndex(index);
    setIsPaused(true);
    const timeout = setTimeout(() => setIsPaused(false), 4000);
    return () => clearTimeout(timeout);
  };

  const nextSlide = () => goToSlide((currentIndex + 1) % slides.length);
  const prevSlide = () => goToSlide((currentIndex - 1 + slides.length) % slides.length);

  const getImageSrc = (slide) => {
    if (!slide) return '/images/mobile info and review.webp';
    return isMobile 
      ? (slide.imageBase64Mobile || slide.imageBase64Desktop) 
      : (slide.imageBase64Desktop || slide.imageBase64Mobile);
  };

  // Performance Skeleton
  if (loading && slides.length === 0) return (
    <div className="w-full bg-slate-900 py-12 px-4 h-[450px] md:h-[400px] rounded-xl">
        <div className="max-w-7xl mx-auto grid md:grid-cols-2 gap-6">
            <div className="space-y-4 pt-8">
                <div className="h-8 bg-white/10 rounded w-3/4"></div>
                <div className="h-4 bg-white/10 rounded w-1/2"></div>
            </div>
            <div className="h-[240px] bg-white/5 rounded-lg"></div>
        </div>
    </div>
  );

  if (!slides || slides.length === 0) return null; 

  return (
    <div className="relative w-full bg-gradient-to-br py-4 from-slate-900 via-blue-950 to-indigo-950 overflow-hidden rounded-xl">
      <div className="absolute top-0 right-0 -mr-20 -mt-20 w-80 h-80 rounded-full bg-blue-500/10 blur-3xl pointer-events-none"></div>

      <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-6 py-2 relative z-10">
        <div className="grid md:grid-cols-2 gap-4 md:gap-8 items-center">

          {/* TEXT SECTION */}
          <div className="order-2 md:order-1 space-y-5">
            <div className="flex gap-1.5 mb-2">
              {slides.map((_, index) => (
                <button
                  key={index}
                  onClick={() => goToSlide(index)}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    index === currentIndex ? 'w-8 bg-blue-400' : 'w-2 bg-white/20 hover:bg-white/50'
                  }`}
                  aria-label={`Show smartphone slide ${index + 1}`}
                />
              ))}
            </div>

            <div className="space-y-3">
              {/* SEO FIX: Use H2 for internal section titles */}
              <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-white leading-tight min-h-[4rem]">
                {slides[currentIndex]?.title}
              </h2>
              <p className="text-sm md:text-base text-blue-100/90 leading-relaxed max-w-lg min-h-[3rem]">
                {slides[currentIndex]?.description}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              {slides[currentIndex]?.link && (
                <Link href={slides[currentIndex].link}>
                  <button className="px-5 py-2 bg-white text-blue-900 font-bold rounded-full shadow-sm hover:bg-blue-50 transition text-sm">
                    View Specifications
                  </button>
                </Link>
              )}
              <Link href="/mobiles">
                <button className="px-5 py-2 bg-blue-600/80 backdrop-blur text-white font-semibold rounded-full shadow-sm hover:bg-blue-600 transition text-sm">
                  Compare All Mobiles
                </button>
              </Link>
            </div>
          </div>

          {/* IMAGE SECTION */}
          <div className="order-1 md:order-2 relative group">
            <div
              className="relative overflow-hidden bg-black/10 rounded-lg shadow-2xl border border-white/5"
              style={{ height: "240px", maxHeight: "280px" }}
            >
              {slides.map((slide, index) => (
                <div
                  key={index}
                  className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                    index === currentIndex ? "opacity-100 z-10" : "opacity-0 z-0"
                  }`}
                >
                  <Image
                    src={getImageSrc(slide)}
                    alt={`${slide.title || 'Mobile Phone Specs'} - DeviceDecode`}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 40vw"
                    priority={index === 0} 
                    loading={index === 0 ? "eager" : "lazy"}
                    className="object-cover"
                    unoptimized={getImageSrc(slide).startsWith('data:image')}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent"></div>
                </div>
              ))}

              {slides.length > 1 && (
                <>
                  <button
                    onClick={prevSlide}
                    aria-label="Previous smartphone slide"
                    className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-black/30 backdrop-blur-sm hover:bg-black/50 text-white rounded-full transition z-20 md:opacity-0 md:group-hover:opacity-100"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    onClick={nextSlide}
                    aria-label="Next smartphone slide"
                    className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center bg-black/30 backdrop-blur-sm hover:bg-black/50 text-white rounded-full transition z-20 md:opacity-0 md:group-hover:opacity-100"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};

function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}

export default ImageSlider;