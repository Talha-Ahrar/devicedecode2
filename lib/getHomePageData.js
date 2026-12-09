// lib/getHomePageData.js - Server-side data fetching for SSR
import { connectDB } from '@/lib/mongodb';
import { unstable_cache } from 'next/cache';

// Projections for optimized queries - REMOVED headerImage to reduce payload (base64 images are huge!)
const mobileProject = {
  _id: 0,
  brand: 1,
  model: 1,
  slug: 1,
  releaseDate: 1
};

const contentProject = {
  _id: 0,
  title: 1,
  slug: 1,
  metaDescription: 1,
  createdAt: 1
};

const comparisonProject = {
  _id: 0,
  comparisonKey: 1,
  seoTitle: 1,
  slugs: 1,
  count: 1
};

async function fetchHomePageCoreData() {
  const db = await connectDB();
  const todayString = new Date().toISOString().split('T')[0];

  const [
    recentlyReleased,
    upcomingPhones,
    trendingPhones,
    topComparisons,
    articles,
    news,
    gadgets
  ] = await Promise.all([
      // Recently Released
      db.collection('mobiles')
        .find(
          { isActive: true, releaseDate: { $ne: 'Coming Soon', $exists: true } },
          { projection: mobileProject }
        )
        .sort({ releaseDate: -1 })
        .limit(8)
        .toArray(),

      // Upcoming Phones
      db.collection('mobiles')
        .find(
          {
            isActive: true,
            $or: [
              { releaseDate: 'Coming Soon' },
              { expectedReleaseDate: { $gt: todayString } }
            ]
          },
          { projection: mobileProject }
        )
        .sort({ expectedReleaseDate: 1 })
        .limit(6)
        .toArray(),

      // Trending Phones
      db.collection('mobiles')
        .find(
          { isActive: true, 'views.default': { $exists: true } },
          { projection: mobileProject }
        )
        .sort({ 'views.default': -1 })
        .limit(6)
        .toArray(),

      // Top Comparisons
      db.collection('comparisons')
        .find(
          { count: { $gt: 0 } },
          { projection: comparisonProject }
        )
        .sort({ count: -1 })
        .limit(6)
        .toArray(),

      // Articles
      db.collection('articles')
        .find(
          { isActive: true },
          { projection: contentProject }
        )
        .sort({ createdAt: -1 })
        .limit(4)
        .toArray(),

      // News
      db.collection('news')
        .find(
          { isActive: true },
          { projection: contentProject }
        )
        .sort({ createdAt: -1 })
        .limit(4)
        .toArray(),

      // Gadgets
      db.collection('gadgets')
        .find(
          { isActive: true },
          { projection: contentProject }
        )
        .sort({ createdAt: -1 })
        .limit(4)
        .toArray()
  ]);

  return {
    recentlyReleased,
    upcomingPhones,
    trendingPhones,
    topComparisons,
    articles,
    news,
    gadgets
  };
}

// Cache the data fetching with Next.js cache (revalidate every hour)
const getHomePageCoreData = unstable_cache(
  fetchHomePageCoreData,
  // Versioned key prevents a previously cached null response from hiding all
  // homepage sections after a temporary database outage.
  ['homepage-data-v2'],
  { revalidate: 3600, tags: ['homepage'] }
);

// Promotions are now fetched client-side by HeroSlider component
// This avoids ~800KB+ of base64 images in SSR payload
export async function getHomePageData() {
  try {
    return await getHomePageCoreData();
  } catch (error) {
    // The rejected call is not stored by unstable_cache, so the next request
    // retries instead of displaying an empty homepage for an hour.
    console.error('Failed to fetch homepage data:', error);
    return null;
  }
}
