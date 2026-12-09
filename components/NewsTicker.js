'use client';

import { useState, useEffect, useRef, useMemo } from 'react';
import Link from 'next/link';
import { ExternalLink, Flame, Megaphone } from 'lucide-react';

let globalTickerCache = null;

const FALLBACK_TICKERS = [
  { _id: 't1', title: 'DeviceDecode: Expert Mobile Phone Specifications Explained', tickerType: 'internal', link: '/' },
  { _id: 't2', title: 'Compare Latest Smartphones - Side-by-Side Analysis', tickerType: 'internal', link: '/compare/mobiles' }
];

export default function NewsTicker() {
  const [tickers, setTickers] = useState(globalTickerCache || []);
  const [loading, setLoading] = useState(!globalTickerCache);
  const [isPaused, setIsPaused] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    if (globalTickerCache) return;

    const fetchTickers = async () => {
      try {
        const response = await fetch('/ClientApi/openapi/newsticker', {
          cache: 'force-cache',
          next: { revalidate: 3600 } 
        });
        
        const json = await response.json();
        const finalData = json.success && json.data?.length > 0 ? json.data : FALLBACK_TICKERS;
        
        globalTickerCache = finalData;
        setTickers(finalData);
      } catch (err) {
        setTickers(FALLBACK_TICKERS);
      } finally {
        setLoading(false);
      }
    };
    fetchTickers();
  }, []);

  const seamlessTickers = useMemo(() => {
    if (tickers.length === 0) return [];
    // Triple items to ensure a continuous loop for long titles
    return [...tickers, ...tickers, ...tickers];
  }, [tickers]);

  if (loading && tickers.length === 0) {
    return (
      <div className="h-[34px] bg-indigo-700 animate-pulse w-full border-b border-white/5" role="status" aria-label="Loading trending news" />
    );
  }

  if (tickers.length === 0) return null;

  return (
    <section 
      className="w-full bg-gradient-to-r from-indigo-700 via-indigo-800 to-indigo-900 text-white shadow-lg overflow-hidden h-[34px] border-b border-white/10 select-none"
      aria-label="Trending Tech News"
      aria-live="polite"
      aria-atomic="false"
    >
      <div 
        className="relative flex items-center h-full w-full max-w-[2000px] mx-auto"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div className="hidden sm:flex items-center px-3 h-full bg-indigo-950/95 z-20 absolute left-0 shadow-2xl text-[12px] font-black uppercase tracking-widest backdrop-blur-md" aria-hidden="true">
          <Flame size={12} className="mr-1 text-orange-400 animate-pulse" />
          Trending
        </div>

        <div
          ref={containerRef}
          className="flex items-center h-full whitespace-nowrap will-change-transform"
          style={{
            animation: `ticker-scroll 70s linear infinite`,
            animationPlayState: isPaused ? 'paused' : 'running',
          }}
          role="marquee"
          aria-label="News ticker"
        >
          {seamlessTickers.map((t, i) => (
            <TickerItem key={`${t._id || t.id}-${i}`} ticker={t} />
          ))}
        </div>
      </div>

      <style jsx global>{`
        @keyframes ticker-scroll {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-33.333%, 0, 0); }
        }
      `}</style>
    </section>
  );
}

const TickerItem = ({ ticker }) => {
  const getIcon = (type) => {
    if (type === 'promotional') return <Flame size={14} className="text-orange-300" aria-hidden="true" />;
    return <Megaphone size={14} className="text-yellow-200" aria-hidden="true" />;
  };

  const itemClass = "flex items-center gap-2.5 px-10 h-full border-r border-white/5 hover:bg-white/10 transition-colors text-[14px] font-semibold tracking-tight cursor-pointer";

  const safeLink = ticker.link && ticker.link.trim() !== "" ? ticker.link : "/";
  const isExternal = safeLink.startsWith('http');
  
  const tickerContent = (
    <>
      {getIcon(ticker.tickerType)} 
      <span className="inline-block whitespace-nowrap">{ticker.title}</span>
      {isExternal && <ExternalLink size={10} className="ml-1 opacity-50" aria-hidden="true" />}
    </>
  );

  if (isExternal) {
    return (
      <a 
        href={safeLink} 
        target="_blank" 
        rel="noopener" 
        className={`${itemClass} text-white`}
        title={ticker.description || ticker.title}
        aria-label={ticker.title}
      >
        {tickerContent}
      </a>
    );
  }

  return (
    <Link 
      href={safeLink} 
      className={`${itemClass} text-white`}
      title={ticker.description || ticker.title}
      aria-label={ticker.title}
    >
      {tickerContent}
    </Link>
  );
};
