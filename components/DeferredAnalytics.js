'use client';

import { useEffect, useState } from 'react';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/next';
import GAListener from '@/components/GAListener';

export default function DeferredAnalytics() {
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    let timeoutId;
    let idleId;

    const enable = () => setEnabled(true);

    if (document.readyState === 'complete') {
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(enable, { timeout: 5000 });
      } else {
        timeoutId = window.setTimeout(enable, 2500);
      }
    } else {
      const onLoad = () => {
        window.removeEventListener('load', onLoad);
        if (typeof window.requestIdleCallback === 'function') {
          idleId = window.requestIdleCallback(enable, { timeout: 5000 });
        } else {
          timeoutId = window.setTimeout(enable, 2500);
        }
      };
      window.addEventListener('load', onLoad);

      return () => {
        window.removeEventListener('load', onLoad);
        if (timeoutId) window.clearTimeout(timeoutId);
        if (idleId && typeof window.cancelIdleCallback === 'function') {
          window.cancelIdleCallback(idleId);
        }
      };
    }

    return () => {
      if (timeoutId) window.clearTimeout(timeoutId);
      if (idleId && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
    };
  }, []);

  if (!enabled) return null;

  return (
    <>
      <SpeedInsights />
      <Analytics />
      <GAListener />
    </>
  );
}
