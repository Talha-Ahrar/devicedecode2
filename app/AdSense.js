'use client';
import { useEffect, useState, useRef } from 'react';
import { usePathname } from 'next/navigation';

const BLOCKED_PAGES = ['/login', '/admin', '/userlogin', '/userdashboard', '/404', '/500'];

const CONTENT_RULES = {
  MIN_TEXT: 400,
  MIN_WORDS: 80,
  MIN_PARAGRAPHS: 1,
  MIN_HEADINGS: 1,
};

export default function AdSense() {
  const pathname = usePathname();
  const ref = useRef(null);
  const [canShowAds, setCanShowAds] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  // Ensure component is mounted before any DOM operations
  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    // Don't run on server or before mounting
    if (!isMounted || typeof window === 'undefined') {
      return;
    }

    if (BLOCKED_PAGES.some(p => pathname.startsWith(p))) {
      setCanShowAds(false);
      return;
    }

    const verifyContent = () => {
      try {
        const main = document.querySelector("main");
        if (!main) return false;

        const clone = main.cloneNode(true);
        clone.querySelectorAll("script, style, nav, .adsbygoogle").forEach(el => el.remove());

        const text = clone.innerText?.replace(/\s+/g, " ").trim() || '';
        const words = text.split(" ").filter(Boolean).length;
        const paragraphs = [...clone.querySelectorAll("p")].filter(p => 
          p.innerText?.trim().length > 60
        ).length;
        const headings = clone.querySelectorAll("h1,h2,h3,h4,h5,h6").length;

        return text.length >= CONTENT_RULES.MIN_TEXT &&
               words >= CONTENT_RULES.MIN_WORDS &&
               paragraphs >= CONTENT_RULES.MIN_PARAGRAPHS &&
               headings >= CONTENT_RULES.MIN_HEADINGS;
      } catch (error) {
        console.error('Error verifying content for ads:', error);
        return false;
      }
    };

    // Add longer delay to ensure content is fully rendered
    const timer = setTimeout(() => {
      setCanShowAds(verifyContent());
    }, 500);

    return () => clearTimeout(timer);
  }, [pathname, isMounted]);

  useEffect(() => {
    if (!isMounted || typeof window === 'undefined') {
      return;
    }

    if (canShowAds && ref.current) {
      try {
        const timer = setTimeout(() => {
          if (window.adsbygoogle && ref.current && !ref.current.dataset.adsbygoogleStatus) {
            (window.adsbygoogle = window.adsbygoogle || []).push({});
          }
        }, 100);
        return () => clearTimeout(timer);
      } catch (error) {
        console.error('Error initializing AdSense:', error);
      }
    }
  }, [canShowAds, isMounted]);

  // Don't render anything until mounted
  if (!isMounted || !canShowAds) return null;

  return (
    <div className="my-8 flex justify-center" data-ad-zone="verified">
      <ins
        ref={ref}
        className="adsbygoogle"
        style={{ display: 'block', width: '100%', minHeight: '90px' }}
        data-ad-client="ca-pub-3717550404391077"
        data-ad-slot="5202678644"
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  );
}