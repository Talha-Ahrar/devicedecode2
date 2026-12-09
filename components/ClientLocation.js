'use client';
import { useEffect } from 'react';
import { getVisitorCountry } from '@/lib/visitorCountry';

export default function ClientLocation() {
  useEffect(() => {
    let timeoutId;
    let idleId;

    const runWhenIdle = () => {
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(() => {
          getVisitorCountry();
        }, { timeout: 5000 });
      } else {
        timeoutId = window.setTimeout(getVisitorCountry, 2000);
      }
    };

    if (document.readyState === 'complete') {
      runWhenIdle();
    } else {
      const onLoad = () => {
        window.removeEventListener('load', onLoad);
        runWhenIdle();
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

  return null;
}
