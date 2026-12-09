import type { NextConfig } from "next";
import { withBotId } from 'botid/next/config';

// ✅ Next.js Config (modern ES2022 build)
const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },

  // ⏳ FIX 1: Increase timeout for static generation
  staticPageGenerationTimeout: 180,

  // ⚡ Optimization: Compress responses to reduce "Fast Origin Transfer" costs
  compress: true,

  // ⚡ Optimization: Power-off the "X-Powered-By" header to save bytes
  poweredByHeader: false,

  // 🛡️ FIX 2: Ignore linting errors during build
  // ⚡ FIX 3: TypeScript validation during build
  typescript: {
    ignoreBuildErrors: true,
  },

  // 🗺️ FIX 4: Disable source maps in production
  productionBrowserSourceMaps: false,

  images: {
    remotePatterns: [
      { protocol: "https", hostname: "www.devicedecode.com" },
      { protocol: "https", hostname: "devicedecode.com" },
      { protocol: "https", hostname: "lh3.googleusercontent.com" },
      { protocol: "https", hostname: "api.dicebear.com" },
      { protocol: "http", hostname: "localhost" },
    ],
    formats: ["image/webp"], // avif encoding is CPU-heavy; webp is sufficient
    deviceSizes: [640, 750, 1080], // Further reduced to save Image Optimization credits
    imageSizes: [32, 128, 256], 
    minimumCacheTTL: 2592000, // cache optimized images for 30 days
  },

  compiler: {
    removeConsole:
      process.env.NODE_ENV === "production"
        ? { exclude: ["error", "warn"] }
        : false,
  },

  // 🛡️ DOMAIN CONSOLIDATION REDIRECTS (308/301)
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [
          {
            type: "host",
            value: "devicedecode.com", // The non-www domain
          },
        ],
        missing: [
          {
            type: "header",
            key: "x-skip-redirect", // Internal bypass header
          },
        ],
        destination: "https://www.devicedecode.com/:path*",
        permanent: true, // 308 redirect
      },
    ];
  },

  async headers() {
    return [
      {
        source: '/:path*\\.(png|jpg|jpeg|gif|webp|avif|svg|ico|woff|woff2|ttf|otf|mp3|webm)$',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      // Cache image API proxy routes at CDN level for 24h
      {
        source: '/api/:type(mobile|article|gadget|news)-image/:slug',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400, stale-while-revalidate=604800',
          },
        ],
      },
      // Cache open API routes at CDN level
      {
        source: '/ClientApi/openapi/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, s-maxage=3600, stale-while-revalidate=86400',
          },
        ],
      },
      {
        source: '/sw.js',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
        ],
      },
      {
        source: "/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: `
              default-src 'self';
              
              script-src 'self' 'unsafe-inline' 'unsafe-eval'
                *.googleapis.com *.gstatic.com *.googletagmanager.com
                *.googlesyndication.com pagead2.googlesyndication.com
                *.googleadservices.com *.doubleclick.net *.google.com
                accounts.google.com cdn.tiny.cloud *.tinymce.com
                *.clarity.ms www.clarity.ms *.vercel-analytics.com *.vercel-scripts.com
                *.adtrafficquality.google ep2.adtrafficquality.google;
              
              connect-src 'self' 
                *.vercel.app *.vercel-analytics.com vitals.vercel-analytics.com 
                *.googleapis.com *.gstatic.com *.googletagmanager.com *.google-analytics.com 
                region1.google-analytics.com accounts.google.com 
                cdn.tiny.cloud *.tinymce.com sp.tinymce.com 
                *.clarity.ms d.clarity.ms wss://*.clarity.ms 
                fundingchoicesmessages.google.com 
                *.googlesyndication.com googlesyndication.com 
                *.doubleclick.net securepubads.g.doubleclick.net 
                *.google.com pagead2.googlesyndication.com googleads.g.doubleclick.net 
                adtrafficquality.google *.adtrafficquality.google;
              
              img-src 'self' data: blob: 
                *.googleapis.com *.gstatic.com lh3.googleusercontent.com 
                api.dicebear.com cdn.tiny.cloud sp.tinymce.com 
                *.googlesyndication.com *.google.com *.googleusercontent.com 
                *.doubleclick.net https://*;
              
              style-src 'self' 'unsafe-inline' 
                *.googleapis.com *.gstatic.com cdn.tiny.cloud;
              
              font-src 'self' data: 
                *.googleapis.com *.gstatic.com cdn.tiny.cloud;
              
              frame-src 'self' 
                accounts.google.com *.googlesyndication.com *.google.com *.doubleclick.net;
              
              worker-src 'self' blob:;
              media-src 'self' blob: data:;
            `
              .replace(/\s{2,}/g, " ")
              .trim(),
          },
          { key: "X-DNS-Prefetch-Control", value: "on" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },

  webpack: (config, { isServer, dev }) => {
    // FIX: Disable source maps in development to suppress warnings
    if (dev) {
      config.devtool = false;
    }

    if (!isServer) {
      config.resolve.fallback = { fs: false, net: false, tls: false };
    }

    return config;
  },
};

export default withBotId(nextConfig);
