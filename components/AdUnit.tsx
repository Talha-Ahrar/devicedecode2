'use client';

import { memo, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

declare global {
  interface Window {
    adsbygoogle?: { push: (ad: Record<string, never>) => unknown };
  }
}

type AdUnitProps = {
  slot: string;
  format?: 'auto' | 'fluid' | 'rectangle';
  responsive?: boolean;
  style?: React.CSSProperties;
  publisherId?: string;
  minHeight?: string;
};

const AdUnit = memo(function AdUnit({
  slot,
  format = 'auto',
  responsive = true,
  style = {},
  publisherId = 'ca-pub-3717550404391077',
  minHeight = '280px',
}: AdUnitProps) {
  const adRef = useRef<HTMLModElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const adRequestedRef = useRef(false);
  const pathname = usePathname();
  const [isUnfilled, setIsUnfilled] = useState(false);
  const isProduction = process.env.NODE_ENV === 'production';

  useEffect(() => {
    if (!isProduction || !containerRef.current) return;

    let retryId: number | undefined;
    let isNearViewport = false;
    let attempts = 0;

    const loadAd = () => {
      retryId = undefined;
      if (!isNearViewport || adRequestedRef.current) return;

      try {
        if (window.adsbygoogle) {
          window.adsbygoogle.push({});
          adRequestedRef.current = true;
          return;
        }

        // Stop retrying when the script is blocked rather than running timers indefinitely.
        if (++attempts < 50) retryId = window.setTimeout(loadAd, 300);
      } catch (err) {
        console.error('AdSense push error:', err);
      }
    };

    const onScriptLoad = (event: Event) => {
      if (event.target instanceof HTMLScriptElement && event.target.id === 'adsense-script') {
        if (retryId) window.clearTimeout(retryId);
        loadAd();
      }
    };
    document.addEventListener('load', onScriptLoad, true);

    const viewportObserver = new IntersectionObserver(
      ([entry]) => {
        isNearViewport = entry.isIntersecting;
        if (!isNearViewport && retryId) {
          window.clearTimeout(retryId);
          retryId = undefined;
        } else if (isNearViewport && !retryId) {
          loadAd();
        }
      },
      { rootMargin: '200px' }
    );

    // AdSense reports unsuccessful inventory with data-ad-status="unfilled".
    // Collapse it so visitors do not see a large empty advertising space.
    const statusObserver = new MutationObserver(() => {
      if (adRef.current?.getAttribute('data-ad-status') === 'unfilled') {
        setIsUnfilled(true);
      }
    });

    viewportObserver.observe(containerRef.current);
    if (adRef.current) {
      statusObserver.observe(adRef.current, {
        attributes: true,
        attributeFilter: ['data-ad-status'],
      });
    }

    return () => {
      viewportObserver.disconnect();
      statusObserver.disconnect();
      document.removeEventListener('load', onScriptLoad, true);
      if (retryId) window.clearTimeout(retryId);
    };
  }, [slot, pathname, isProduction]);

  if (!isProduction) {
    return (
      <div
        className="my-3 sm:my-5 w-full flex flex-col justify-center items-center bg-gray-100 border border-dashed border-gray-300 rounded-lg text-gray-400 p-3"
        style={{ minHeight }}
      >
        <span className="font-bold text-xs uppercase mb-1">Ad Unit (Dev Mode)</span>
        <span className="text-[10px] font-mono">Slot: {slot}</span>
      </div>
    );
  }

  if (isUnfilled) return null;

  return (
    <div
      ref={containerRef}
      className="ad-container my-3 sm:my-5 w-full flex flex-col justify-center items-center rounded-lg overflow-hidden"
      style={{ minHeight }}
      aria-label="Advertisement"
    >
      <span className="mb-1 text-[9px] font-medium uppercase tracking-[0.16em] text-gray-400">
        Advertisement
      </span>
      <ins
        ref={adRef}
        className="adsbygoogle"
        style={{
          display: 'block',
          width: '100%',
          minHeight,
          ...style,
        }}
        data-ad-client={publisherId}
        data-ad-slot={slot}
        data-ad-format={format}
        data-full-width-responsive={responsive ? 'true' : 'false'}
      />
    </div>
  );
});

export default AdUnit;
