// app/compare/[...slugs]/page.js
import { notFound } from 'next/navigation';
import { getMobileBySlug } from '@/lib/db'; // Example path

const BASE_URL = 'https://www.devicedecode.com';

/**
 * Cache comparison pages for 24 hours.
 * This prevents re-rendering on every visit for the same comparison.
 */
export const revalidate = 86400; // 24 hours in seconds

// It's not feasible to use generateStaticParams for comparisons due to
// the near-infinite number of combinations. ISR is the perfect strategy here.

export async function generateMetadata({ params }) {
  // params.slugs will be an array, e.g., ['iphone-15', 'vs', 'galaxy-s24']
  const mobileSlugs = params.slugs.filter(slug => slug !== 'vs');
  const mobiles = await Promise.all(mobileSlugs.map(slug => getMobileBySlug(slug)));
  const title = mobiles.map(m => m ? `${m.brand} ${m.model}` : '').join(' vs ') + ' Comparison';

  return {
    title,
    description: `Compare specifications between ${mobiles.map(m => m.model).join(' and ')}.`,
    alternates: {
      canonical: `${BASE_URL}/compare/${params.slugs.join('/')}`,
    },
  };
}

export default async function ComparePage({ params }) {
  const mobileSlugs = params.slugs.filter(slug => slug !== 'vs');
  const mobiles = await Promise.all(mobileSlugs.map(slug => getMobileBySlug(slug)));

  if (mobiles.some(m => !m)) {
    notFound();
  }

  // ... Your existing component JSX to render the comparison table
  return (
    <div>
      <h1>{mobiles.map(m => m.model).join(' vs ')}</h1>
      {/* Rest of your comparison content */}
    </div>
  );
}