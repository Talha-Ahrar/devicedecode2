import BenchmarkClient from './BenchmarkClient';
import { getBenchmarkPageData } from '@/lib/benchmarkPageData';

// ISR: the page is generated once and refreshed at most once per hour,
// so visitors and crawlers are served from the CDN instead of the database.
export const revalidate = 3600;

export default async function BenchmarkPage() {
  let data = { benchmarks: [], filters: {}, lastUpdated: null };
  try {
    data = await getBenchmarkPageData();
  } catch (error) {
    console.error('Benchmark page data error:', error);
  }

  return (
    <BenchmarkClient
      initialBenchmarks={data.benchmarks}
      initialFilters={data.filters}
      lastUpdated={data.lastUpdated}
    />
  );
}
