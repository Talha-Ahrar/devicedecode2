import Image from 'next/image';
import Link from 'next/link';
import { getHomePageData } from '@/lib/getHomePageData';
import HeroSlider from '@/components/HeroSlider';
import NewsCard from '@/components/NewsCard';
import AdUnit from '@/components/AdUnit';
import {
  Calendar, FileText,
  ArrowRight, Flame, Layers, Clock, Watch, Sparkles, ChevronRight
} from 'lucide-react';

// SEO Metadata - This WORKS in App Router (unlike Head component)
export const metadata = {
  title: 'DeviceDecode | Mobile Specs, Smartphone Comparisons & Tech Articles',
  description: 'Compare mobile phone specifications with accuracy. Read the latest technology articles, mobile releases, and detailed comparisons on DeviceDecode.',
  keywords: ['mobile specs', 'smartphone comparison', 'tech articles', 'latest mobiles', 'devicedecode'],
  alternates: {
    canonical: 'https://www.devicedecode.com',
  },
  openGraph: {
    title: 'DeviceDecode | Mobile Specs & Comparisons',
    description: 'Compare smartphones, read technology articles, and check detailed specifications.',
    url: 'https://www.devicedecode.com',
    siteName: 'DeviceDecode',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: 'https://www.devicedecode.com/android-chrome-512x512.png',
        width: 512,
        height: 512,
        alt: 'DeviceDecode logo',
      },
    ],
  },
  twitter: {
    card: 'summary',
    title: 'DeviceDecode | Mobile Specifications',
    description: 'Compare phones and check smartphone specs',
    images: ['https://www.devicedecode.com/android-chrome-512x512.png'],
  },
};

// Helper to get image URL from API routes (avoids base64 in SSR payload)
const getMobileImageUrl = (slug) => `/api/mobile-image/${slug}`;
const getArticleImageUrl = (slug) => `/api/article-image/${slug}`;
const getGadgetImageUrl = (slug) => `/api/gadget-image/${slug}`;

// Section Title Component
function SectionTitle({ title, subtitle, link, icon: Icon, color = "text-indigo-600" }) {
  return (
    <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-100">
      <div className="flex items-center gap-2">
        <div className={`p-1.5 bg-indigo-50 rounded ${color}`}>
          <Icon size={16} strokeWidth={2.5} />
        </div>
        <div>
          <h2 className="text-base font-bold text-gray-900">{title}</h2>
          <p className="text-[10px] text-gray-400">{subtitle}</p>
        </div>
      </div>
      {link && (
        <Link href={link} className="group flex items-center gap-1 text-xs font-medium text-indigo-600 hover:text-indigo-800">
          View All <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
        </Link>
      )}
    </div>
  );
}

// Blog Card Component - uses API routes for images
function BlogCard({ item, type }) {
  // Get image URL from API route based on content type
  const getImageUrl = () => {
    if (type === 'articles') return getArticleImageUrl(item.slug);
    if (type === 'gadgets') return getGadgetImageUrl(item.slug);
    return `/api/${type}-image/${item.slug}`;
  };

  return (
    <article className="group">
      <Link href={`/${type}/${item.slug}`}>
        <div className="relative aspect-video overflow-hidden bg-gray-100 mb-2 rounded">
          <Image
            src={getImageUrl()}
            alt={`${item.title} - DeviceDecode`}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover group-hover:scale-102 transition-transform duration-300"
          />
          <span className="absolute top-2 left-2 bg-indigo-600 text-white text-[9px] font-semibold px-1.5 py-0.5 rounded">
            {type}
          </span>
        </div>
        <h3 className="text-sm font-semibold text-gray-900 group-hover:text-indigo-600 line-clamp-2 mb-1">
          {item.title}
        </h3>
      </Link>
      <p className="text-gray-500 text-xs line-clamp-2 mb-1.5">
        {item.metaDescription || `Read more about ${item.title}`}
      </p>
      <div className="flex items-center gap-2 text-[10px] text-gray-400">
        <span className="flex items-center gap-1"><Clock size={10} /> {new Date(item.createdAt).toLocaleDateString()}</span>
      </div>
    </article>
  );
}

// Mobile Thumbnail Component - uses API route for images
function MobileThumbnail({ mobile, badge = null }) {
  return (
    <Link href={`/mobiles/${mobile.slug}`} className="group flex items-center gap-3 py-2.5 border-b border-gray-50 last:border-0">
      <div className="relative w-14 h-14 bg-white flex-shrink-0 rounded-lg overflow-hidden border border-gray-100 shadow-sm">
        <Image
          src={getMobileImageUrl(mobile.slug)}
          alt={`${mobile.brand} ${mobile.model}`}
          fill
          sizes="56px"
          className="object-contain group-hover:scale-105 transition-transform"
        />
      </div>
      <div className="overflow-hidden flex-1 min-w-0">
        <div className="flex items-center gap-1.5 mb-0.5">
          <span className="text-[10px] font-semibold text-indigo-600">{mobile.brand}</span>
          {badge && <span className="text-[9px] bg-orange-100 text-orange-600 px-1.5 py-0.5 rounded">{badge}</span>}
        </div>
        <p className="text-sm font-medium text-gray-900 group-hover:text-indigo-600 truncate">{mobile.model}</p>
      </div>
    </Link>
  );
}

// Mobile Grid Item Component - uses API route for images
function MobileGridItem({ mobile }) {
  return (
    <Link href={`/mobiles/${mobile.slug}`} className="group text-center">
      <div className="relative aspect-square bg-white mb-2 rounded-lg overflow-hidden border border-gray-100 shadow-sm">
        <Image
          src={getMobileImageUrl(mobile.slug)}
          alt={`${mobile.brand} ${mobile.model} specifications`}
          fill
          sizes="(max-width: 768px) 50vw, 25vw"
          className="object-contain group-hover:scale-105 transition-transform"
        />
      </div>
      <p className="text-[10px] font-semibold text-indigo-600">{mobile.brand}</p>
      <p className="text-sm font-medium text-gray-900 group-hover:text-indigo-600 truncate">{mobile.model}</p>
    </Link>
  );
}

// Comparison Item Component
function ComparisonItem({ comp }) {
  const title = comp.seoTitle || comp.comparisonKey.replace(/-/g, ' ');
  const cleanTitle = title
    .replace(/\s+comparison\s+\d{4}/gi, '')
    .replace(/\s+-\s+which\s+is\s+better\?.*$/gi, '')
    .replace(/\s+\|\s+devicedecode$/gi, '')
    .trim();

  const devices = cleanTitle.split(/\s+vs\s+/i).map(d => d.trim()).filter(d => d);

  return (
    <Link
      href={`/compare/${comp.comparisonKey}`}
      className="flex items-center justify-between p-2.5 bg-gray-50 hover:bg-indigo-600 hover:text-white transition-colors group rounded"
    >
      <span className="text-xs font-medium flex items-center gap-1.5 flex-wrap">
        {devices.length >= 2 ? devices.map((device, idx) => (
          <span key={idx}>
            <span className="capitalize">{device}</span>
            {idx < devices.length - 1 && (
              <span className="mx-1 text-[10px] px-1 py-0.5 bg-indigo-200 text-indigo-800 group-hover:bg-white group-hover:text-indigo-600 rounded">VS</span>
            )}
          </span>
        )) : comp.comparisonKey.replace(/-vs-/g, ' vs ').replace(/-/g, ' ')}
      </span>
      <ChevronRight size={14} className="flex-shrink-0 group-hover:translate-x-0.5 transition-transform" />
    </Link>
  );
}

// Main Page Component - Server Component (async)
export default async function HomePage() {
  const data = await getHomePageData();

  return (
    <div className="bg-gray-50 min-h-screen">

      {/* Hero Section with Admin-Controlled Slider */}
      <section className="bg-gradient-to-br from-indigo-700 via-indigo-800 to-indigo-950 text-white pt-4 pb-12">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex flex-col lg:flex-row gap-6 items-center">

            {/* Slider - Admin Controlled Ads (images loaded client-side) */}
            <div className="lg:w-2/3 w-full">
              <HeroSlider />
            </div>

            {/* H1 + CTA */}
            <div className="lg:w-1/3 w-full space-y-4">
              <h1 className="text-2xl md:text-3xl font-black tracking-tight leading-tight uppercase">
                Mobile Specs, Smartphone Comparisons & Tech Articles
              </h1>
              <p className="text-indigo-200 text-sm">
                Compare mobile devices with precision data and read our latest technology articles.
              </p>
              <Link
                href="/compare/mobiles"
                className="w-full py-2.5 bg-white text-indigo-700 font-bold text-center text-xs uppercase tracking-wide flex items-center justify-center gap-2 hover:bg-indigo-50 transition-colors rounded"
              >
                <Layers size={14} /> Comparison Engine
              </Link>
            </div>

          </div>
        </div>
      </section>

      {/* Main Content */}
      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-6">

          {/* Main Column */}
          <div className="lg:w-2/3 space-y-6">

            {/* Latest Releases */}
            {data?.recentlyReleased?.length > 0 && (
              <section className="bg-white p-4 md:p-5 rounded-lg shadow-sm">
                <SectionTitle title="Latest Mobiles" subtitle="Recently Released" link="/mobiles" icon={Sparkles} color="text-orange-500" />
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {data.recentlyReleased.map((mobile) => (
                    <MobileGridItem key={mobile.slug} mobile={mobile} />
                  ))}
                </div>
              </section>
            )}

            {/* Popular Comparisons */}
            {data?.topComparisons?.length > 0 && (
              <section className="bg-white p-4 md:p-5 rounded-lg shadow-sm">
                <SectionTitle title="Trending Comparisons" subtitle="Popular Phone Battles" link="/compare/mobiles" icon={Layers} />
                <div className="space-y-2">
                  {data.topComparisons.map((comp) => (
                    <ComparisonItem key={comp.comparisonKey} comp={comp} />
                  ))}
                </div>
              </section>
            )}

            {/* Ad Unit */}
            <AdUnit slot="2939320228" minHeight="100px" />

            {/* Articles */}
            {data?.articles?.length > 0 && (
              <section className="bg-white p-4 md:p-5 rounded-lg shadow-sm">
                <SectionTitle title="Articles" subtitle="Latest Articles" link="/articles" icon={FileText} />
                <div className="grid md:grid-cols-2 gap-4">
                  {data.articles.map((item) => <BlogCard key={item.slug} item={item} type="articles" />)}
                </div>
              </section>
            )}

            {/* Recent News */}
            {data?.news?.length > 0 && (
              <section className="bg-white p-4 md:p-5 rounded-lg shadow-sm">
                <SectionTitle title="Recent News" subtitle="Latest Updates" link="/news" icon={Flame} color="text-red-500" />
                <div className="grid md:grid-cols-2 gap-4">
                  {data.news.map((item) => <NewsCard key={item.slug} news={item} />)}
                </div>
              </section>
            )}

            {/* Gadgets */}
            {data?.gadgets?.length > 0 && (
              <section className="bg-white p-4 md:p-5 rounded-lg shadow-sm">
                <SectionTitle title="Gadgets" subtitle="Tech Accessories" link="/gadgets" icon={Watch} color="text-purple-600" />
                <div className="grid md:grid-cols-2 gap-4">
                  {data.gadgets.map((item) => <BlogCard key={item.slug} item={item} type="gadgets" />)}
                </div>
              </section>
            )}
          </div>

          {/* Sidebar */}
          <aside className="lg:w-1/3 space-y-6">

            {/* Upcoming */}
            {data?.upcomingPhones?.length > 0 && (
              <section className="bg-white p-4 rounded-lg shadow-sm">
                <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
                  <Calendar className="text-orange-500" size={16} /> Upcoming Mobiles
                </h3>
                {data.upcomingPhones.map((m) => (
                  <MobileThumbnail key={m.slug} mobile={m} badge="Rumor" />
                ))}
              </section>
            )}

            {/* Trending */}
            {data?.trendingPhones?.length > 0 && (
              <section className="bg-white p-4 rounded-lg shadow-sm">
                <h3 className="text-sm font-bold mb-3 flex items-center gap-2">
                  <Flame className="text-red-500" size={16} /> Most Viewed
                </h3>
                {data.trendingPhones.map((m) => (
                  <MobileThumbnail key={m.slug} mobile={m} />
                ))}
              </section>
            )}

          </aside>

        </div>
      </main>

    </div>
  );
}
