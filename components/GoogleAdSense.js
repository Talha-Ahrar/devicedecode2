'use client';

import { useEffect } from "react";
import { usePathname } from "next/navigation";

const NO_AD_PAGES = ['/login', '/admin', '/userlogin', '/userdashboard', '/404', '/500'];

export default function GoogleAdSense({ pId }) {
  const pathname = usePathname();
  const isBlocked = NO_AD_PAGES.some((page) => pathname.startsWith(page));

  useEffect(() => {
    if (isBlocked) return;
    let cancelled = false;
    let timeoutId;
    let idleId;

    const injectScript = () => {
      if (cancelled) return;
      const id = 'adsense-script';
      if (document.getElementById(id)) return;

      const script = document.createElement('script');
      script.id = id;
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${pId}`;
      document.head.appendChild(script);
    };

    const scheduleInjection = () => {
      if (typeof window.requestIdleCallback === 'function') {
        idleId = window.requestIdleCallback(injectScript, { timeout: 5000 });
      } else {
        timeoutId = window.setTimeout(injectScript, 3500);
      }
    };

    if (document.readyState === 'complete') {
      scheduleInjection();
    } else {
      const onLoad = () => {
        window.removeEventListener('load', onLoad);
        scheduleInjection();
      };
      window.addEventListener('load', onLoad);
      return () => {
        cancelled = true;
        window.removeEventListener('load', onLoad);
        if (timeoutId) window.clearTimeout(timeoutId);
        if (idleId && typeof window.cancelIdleCallback === 'function') {
          window.cancelIdleCallback(idleId);
        }
      };
    }

    return () => {
      cancelled = true;
      if (timeoutId) window.clearTimeout(timeoutId);
      if (idleId && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleId);
      }
    };
  }, [isBlocked, pId]);

  return null;
}