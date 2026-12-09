// src/app/layout.js
import './globals.css';
import './rich-content.css';
import { Inter } from 'next/font/google';
import Script from 'next/script';
import ClientLocation from '../components/ClientLocation';
import ClientLayout from './ClientLayout';
import GoogleAdSense from '@/components/GoogleAdSense';
import DeferredAnalytics from '@/components/DeferredAnalytics';

const inter = Inter({
  subsets: ['latin'],
  display: 'swap',
  preload: true,
  fallback: ['system-ui', 'arial']
});

export async function generateMetadata() {
  const baseUrl = 'https://www.devicedecode.com';
  const year = new Date().getFullYear();

  return {
    title: {
      default: 'DeviceDecode - Mobile Phone Specifications & Comparisons',
      template: '%s | DeviceDecode'
    },
    description: `Compare phones, read reviews, and check all smartphone specs. Your complete guide to mobile devices in ${year}.`,
    keywords: ['mobile phones', 'smartphone specs', 'phone comparison', 'device reviews', 'mobile specifications'],
    authors: [{ name: 'DeviceDecode Team' }],
    creator: 'DeviceDecode',
    publisher: 'DeviceDecode',
    metadataBase: new URL(baseUrl),
    alternates: { canonical: baseUrl },
    verification: { 
      google: 'tw62ng7LmZEtaF1wpefKvqWZcIeegyyj_koVgyZd8HM',
      other: {
        "p:domain_verify": "8ac87b676124e3b875d0fdd34808a855",
        "google-adsense-account": "ca-pub-3717550404391077"
      }
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      }
    },
    openGraph: { 
      title: `DeviceDecode - Mobile Specs & Reviews ${year}`, 
      description: 'Compare phones, read reviews, and check all smartphone specifications',
      url: baseUrl, 
      siteName: 'DeviceDecode',
      type: 'website',
      locale: 'en_US',
      images: [{
        url: `${baseUrl}/android-chrome-512x512.png`,
        width: 512,
        height: 512,
        alt: 'DeviceDecode - Mobile Phone Specifications',
      }]
    },
    twitter: { 
      card: 'summary',
      title: 'DeviceDecode - Mobile Specifications',
      description: 'Compare phones and check smartphone specs',
      creator: '@devicedecode',
      images: [`${baseUrl}/android-chrome-512x512.png`]
    },
    category: 'technology',
    manifest: '/site.webmanifest',
  };
}

function generateStructuredData() {
  const baseUrl = 'https://www.devicedecode.com';

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${baseUrl}/#website`,
        "url": baseUrl,
        "name": "DeviceDecode",
        "description": "Compare mobile phones, read reviews, and check smartphone specifications",
        "publisher": { "@id": `${baseUrl}/#organization` },
        "potentialAction": {
          "@type": "SearchAction",
          "target": {
            "@type": "EntryPoint",
            "urlTemplate": `${baseUrl}/mobiles?search={search_term_string}`
          },
          "query-input": "required name=search_term_string"
        },
        "inLanguage": "en-US"
      },
      {
        "@type": "Organization",
        "@id": `${baseUrl}/#organization`,
        "name": "DeviceDecode",
        "url": baseUrl,
        "logo": {
          "@type": "ImageObject",
          "url": `${baseUrl}/logo.png`,
          "width": 512,
          "height": 512
        },
        "sameAs": [
          "https://twitter.com/devicedecode",
          "https://facebook.com/devicedecode"
        ]
      }
    ]
  };
}

export default function RootLayout({ children }) {
  const structuredData = generateStructuredData();
  const isProduction = process.env.NODE_ENV === 'production';

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=5" />
        <meta name="theme-color" content="#2563eb" />
        <meta name="p:domain_verify" content="8ac87b676124e3b875d0fdd34808a855" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />

        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://pagead2.googlesyndication.com" />
        <link rel="dns-prefetch" href="https://googleads.g.doubleclick.net" />
        <link rel="alternate" type="application/rss+xml" title="DeviceDecode RSS Feed" href="/rss" />
        <link rel="manifest" href="/site.webmanifest" />
        <link rel="apple-touch-icon" href="/android-chrome-192x192.png" />
        <link rel="icon" href="/android-chrome-192x192.png" />

        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
        />
      </head>

      <body className={`${inter.className} antialiased`} suppressHydrationWarning>

        {isProduction && <GoogleAdSense pId="ca-pub-3717550404391077" />}

        {isProduction && (
          <>
            <DeferredAnalytics />

            {/* GA4 SCRIPT - lazyOnload to not block FCP/LCP */}
            <Script
              src="https://www.googletagmanager.com/gtag/js?id=G-HKTDPX81D0"
              strategy="lazyOnload"
            />

            <Script id="gtag-init" strategy="lazyOnload">
              {`
                window.dataLayer = window.dataLayer || [];
                function gtag(){dataLayer.push(arguments);}
                gtag('js', new Date());
                gtag('config', 'G-HKTDPX81D0', {
                  send_page_view: true
                });
              `}
            </Script>

            {/* MICROSOFT CLARITY SCRIPT - lazyOnload to reduce TBT */}
            <Script
              id="clarity-script"
              strategy="lazyOnload"
              dangerouslySetInnerHTML={{
                __html: `
                  (function(c,l,a,r,i,t,y){
                    c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
                    t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
                    y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
                  })(window, document, "clarity", "script", "t31l9wzcsw");
                `
              }}
            />
          </>
        )}

        <ClientLocation />
        <ClientLayout>{children}</ClientLayout>

        <style dangerouslySetInnerHTML={{ __html: `
          .adsbygoogle.loading,
          [data-ad-zone="loading"] .adsbygoogle,
          [data-ad-zone="error"] .adsbygoogle { display: none !important; }
          .adsbygoogle { min-height: 90px; }
          [data-ad-zone="verified"] { width: 100%; max-width: 100%; overflow: hidden; }

          @media (min-width: 768px) {
            .sidebar-open-adjust {
              margin-left: 16rem !important;
              width: calc(100% - 16rem) !important;
            }
            .footer-open-adjust {
              margin-left: 16rem !important;
            }
          }
        ` }} />

      </body>
    </html>
  );
}
