// app/cookie-policy/page.js
import Link from 'next/link';
import { Cookie, Shield, Lock, Settings } from 'lucide-react';

// SEO Metadata
export const metadata = {
  title: 'Cookie Policy - Device Decode | How We Use Cookies',
  description: 'Learn how Device Decode uses cookies and similar technologies to improve user experience, analyze traffic, and serve personalized content. Manage your cookie preferences.',
  keywords: 'cookie policy, cookies, tracking, privacy, device decode cookies, browser cookies, cookie consent, cookie preferences',
  robots: 'index, follow',
  openGraph: {
    title: 'Cookie Policy - Device Decode',
    description: 'Our cookie policy explains how and why we use cookies on Device Decode.',
    url: 'https://www.devicedecode.com/cookie-policy',
    siteName: 'Device Decode',
    type: 'website',
    images: [
      {
        url: 'https://www.devicedecode.com/og-cookie.png',
        width: 1200,
        height: 630,
        alt: 'Device Decode Cookie Policy',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Cookie Policy - Device Decode',
    description: 'Learn how we use cookies on Device Decode.',
    images: ['https://www.devicedecode.com/og-cookie.png'],
  },
  alternates: {
    canonical: 'https://www.devicedecode.com/cookie-policy',
  },
};

// JSON-LD Structured Data
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": "https://www.devicedecode.com/cookie-policy#webpage",
      "url": "https://www.devicedecode.com/cookie-policy",
      "name": "Cookie Policy - Device Decode",
      "description": "Learn how Device Decode uses cookies to enhance your browsing experience while keeping your data secure.",
      "isPartOf": { "@id": "https://www.devicedecode.com#website" }
    },
    {
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.devicedecode.com" },
        { "@type": "ListItem", "position": 2, "name": "Cookie Policy", "item": "https://www.devicedecode.com/cookie-policy" }
      ]
    },
    {
      "@type": "FAQPage",
      "mainEntity": [
        {
          "@type": "Question",
          "name": "What are cookies?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "Cookies are small text files stored on your device when you visit a website. They help recognize your browser and store certain information such as login details, preferences, and analytics data."
          }
        },
        {
          "@type": "Question",
          "name": "How can I manage cookies?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "You can manage or delete cookies anytime through your browser settings. Please note that disabling cookies may affect some site functionality."
          }
        },
        {
          "@type": "Question",
          "name": "What types of cookies does Device Decode use?",
          "acceptedAnswer": {
            "@type": "Answer",
            "text": "We use essential cookies for site functionality, analytics cookies to understand visitor behavior, advertising cookies for relevant ads, and preference cookies to remember your settings."
          }
        }
      ]
    }
  ]
};

export default function CookiePolicyPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <div className="bg-gray-50 min-h-screen">
        {/* Hero Section */}
        <section className="relative h-96 bg-gradient-to-r from-indigo-900 to-blue-900">
          <div className="absolute inset-0">
            <div className="h-full flex items-center justify-center px-4">
              <div className="text-center max-w-4xl">
                <h1 className="text-4xl md:text-5xl font-bold text-white mb-6">
                  Cookie Policy
                </h1>
                <p className="text-xl text-white/90 mb-8">
                  Transparency in Data Collection and Browser Cookies
                </p>
                <div className="flex items-center justify-center space-x-4">
                  <Cookie className="w-12 h-12 text-yellow-400" />
                  <span className="text-white text-lg">Understanding Your Privacy</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Main Content */}
        <section className="py-16 bg-white">
          <div className="max-w-4xl mx-auto px-4 text-gray-700 leading-relaxed space-y-8">
            <h2 className="text-3xl font-bold text-gray-900 text-center mb-8">
              How We Use Cookies
            </h2>

            <p className="text-lg">
              Device Decode uses cookies and similar technologies to provide a better browsing experience, analyze traffic, and serve personalized content and ads. Cookies help us remember your preferences and improve our site performance.
            </p>

            <div className="bg-blue-50 border-l-4 border-blue-600 p-5 rounded-lg">
              <h3 className="text-xl font-semibold text-blue-900 mb-2 flex items-center gap-2">
                <Shield className="w-5 h-5 text-blue-600" /> What Are Cookies?
              </h3>
              <p>
                Cookies are small text files stored on your device when you visit a website. They help recognize your browser and store certain information such as login details, preferences, and analytics data.
              </p>
            </div>

            <div className="bg-green-50 border-l-4 border-green-600 p-5 rounded-lg">
              <h3 className="text-xl font-semibold text-green-900 mb-2 flex items-center gap-2">
                <Lock className="w-5 h-5 text-green-600" /> Types of Cookies We Use
              </h3>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>Essential Cookies:</strong> Required for site functionality (e.g., login or security).</li>
                <li><strong>Analytics Cookies:</strong> Help us understand how visitors use our website.</li>
                <li><strong>Advertising Cookies:</strong> Used by Google AdSense to show relevant ads.</li>
                <li><strong>Preference Cookies:</strong> Store user settings like language or theme mode.</li>
              </ul>
            </div>

            <div className="bg-yellow-50 border-l-4 border-yellow-600 p-5 rounded-lg">
              <h3 className="text-xl font-semibold text-yellow-900 mb-2 flex items-center gap-2">
                <Settings className="w-5 h-5 text-yellow-600" /> Managing Your Cookies
              </h3>
              <p>
                You can manage or delete cookies anytime through your browser settings. Please note that disabling cookies may affect some site functionality.
              </p>
            </div>

            <div className="bg-gray-50 border-l-4 border-gray-400 p-5 rounded-lg">
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Third-Party Cookies</h3>
              <p className="mb-3">
                We use third-party services that may set their own cookies:
              </p>
              <ul className="list-disc pl-6 space-y-2">
                <li><strong>Google Analytics:</strong> To understand site traffic and user behavior</li>
                <li><strong>Google AdSense:</strong> To display relevant advertisements</li>
                <li><strong>Social Media:</strong> Share buttons from Facebook, Twitter, and others</li>
              </ul>
            </div>

            <p className="text-lg">
              For more details on data handling, refer to our <Link href="/privacy-policy" className="text-blue-600 hover:underline">Privacy Policy</Link>.
            </p>
          </div>
        </section>

        {/* Contact CTA */}
        <section className="py-16 bg-indigo-900">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <h2 className="text-3xl font-bold text-white mb-6">Questions About Cookies?</h2>
            <p className="text-xl text-indigo-100 mb-8">
              If you have questions about how we use cookies or data, feel free to reach out.
            </p>
            <Link href="/contact-us">
              <span className="px-8 py-3 bg-white text-indigo-900 rounded-full font-medium hover:bg-indigo-50 transition-colors duration-300 inline-block cursor-pointer">
                Contact Us
              </span>
            </Link>
          </div>
        </section>

        {/* Related Links */}
        <section className="py-8 bg-gray-100">
          <div className="max-w-4xl mx-auto px-4">
            <h3 className="text-lg font-semibold mb-4">Related Legal Pages</h3>
            <ul className="flex flex-wrap gap-4">
              <li>
                <Link href="/privacy-policy" className="text-blue-600 hover:text-blue-800 hover:underline">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms-conditions" className="text-blue-600 hover:text-blue-800 hover:underline">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link href="/data-disclaimer" className="text-blue-600 hover:text-blue-800 hover:underline">
                  Data Disclaimer
                </Link>
              </li>
            </ul>
          </div>
        </section>
      </div>
    </>
  );
}
