import Link from 'next/link';

export const metadata = {
  title: '404 - Page Not Found | DeviceDecode',
  description: 'The page you are looking for could not be found.',
  robots: {
    index: false,
    follow: true,
  },
};

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900 px-4">
      <div className="text-center max-w-md">
        <h1 className="text-9xl font-bold text-blue-600 dark:text-blue-400">404</h1>
        <h2 className="text-2xl font-semibold text-gray-800 dark:text-white mt-4">
          Page Not Found
        </h2>
        <p className="text-gray-600 dark:text-gray-400 mt-2 mb-8">
          Sorry, the page you are looking for doesn&apos;t exist or has been moved.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center px-6 py-3 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
            </svg>
            Go Home
          </Link>
          <Link
            href="/mobiles"
            className="inline-flex items-center justify-center px-6 py-3 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 font-medium rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            Browse Mobiles
          </Link>
        </div>

        <div className="mt-10 pt-8 border-t border-gray-200 dark:border-gray-700">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            Looking for something specific?
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Link href="/news" className="text-sm text-blue-600 dark:text-blue-400 hover:underline">
              Latest News
            </Link>
            <span className="text-gray-300 dark:text-gray-600">•</span>
            <Link href="/articles" className="text-sm text-blue-600 dark:text-blue-400 hover:underline">
              Articles
            </Link>
            <span className="text-gray-300 dark:text-gray-600">•</span>
            <Link href="/gadgets" className="text-sm text-blue-600 dark:text-blue-400 hover:underline">
              Gadgets
            </Link>
            <span className="text-gray-300 dark:text-gray-600">•</span>
            <Link href="/compare/mobiles" className="text-sm text-blue-600 dark:text-blue-400 hover:underline">
              Compare
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
