// app/data-disclaimer/page.js
import Link from 'next/link';
import { Shield, FileText, AlertTriangle, Scale } from 'lucide-react';

// SEO Metadata
export const metadata = {
  title: 'Data Disclaimer - Device Decode | Accuracy and Transparency',
  description: 'Device Decode is committed to data accuracy and transparency. Learn about our data sourcing, verification process, and the limitations of our phone specifications database.',
  keywords: 'data disclaimer, data accuracy, phone specifications accuracy, mobile specs disclaimer, device decode disclaimer, specification data sources',
  robots: 'index, follow',
  openGraph: {
    title: 'Data Disclaimer - Device Decode',
    description: 'Learn about our commitment to accuracy and transparency in phone specifications.',
    url: 'https://www.devicedecode.com/data-disclaimer',
    siteName: 'Device Decode',
    type: 'website',
    images: [
      {
        url: 'https://www.devicedecode.com/og-disclaimer.png',
        width: 1200,
        height: 630,
        alt: 'Device Decode Data Disclaimer',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Data Disclaimer - Device Decode',
    description: 'Our commitment to data accuracy and transparency.',
    images: ['https://www.devicedecode.com/og-disclaimer.png'],
  },
  alternates: {
    canonical: 'https://www.devicedecode.com/data-disclaimer',
  },
};

// JSON-LD Structured Data
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": "https://www.devicedecode.com/data-disclaimer#webpage",
      "url": "https://www.devicedecode.com/data-disclaimer",
      "name": "Data Disclaimer - Device Decode",
      "description": "Device Decode is committed to data accuracy and transparency in all phone specifications.",
      "isPartOf": { "@id": "https://www.devicedecode.com#website" }
    },
    {
      "@type": "BreadcrumbList",
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": "https://www.devicedecode.com" },
        { "@type": "ListItem", "position": 2, "name": "Data Disclaimer", "item": "https://www.devicedecode.com/data-disclaimer" }
      ]
    },
    {
      "@type": "Organization",
      "@id": "https://www.devicedecode.com#organization",
      "name": "Device Decode",
      "url": "https://www.devicedecode.com",
      "description": "DeviceDecode provides comprehensive mobile phone specifications, reviews, and comparisons."
    }
  ]
};

const disclaimerPoints = [
  {
    Icon: Shield,
    title: 'Data Accuracy Commitment',
    description: 'We go to extraordinary efforts to ensure the data within our Phone Specifications pages is accurate and up-to-date.'
  },
  {
    Icon: FileText,
    title: 'Sourcing Information',
    description: 'We have unique relationships with manufacturers, obtaining product information from pre-announcement through launch, and verifying details during our review process.'
  },
  {
    Icon: AlertTriangle,
    title: 'Potential Limitations',
    description: 'Despite our meticulous approach, we cannot guarantee 100% accuracy of information on our Phone Specifications pages.'
  },
  {
    Icon: Scale,
    title: 'User Verification',
    description: 'For critical specifications, we recommend checking directly with the phone seller or manufacturer.'
  }
];

export default function DataDisclaimerPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <div className="bg-gray-50 min-h-screen">
        {/* Hero Section */}
        <section className="relative h-96 bg-gradient-to-r from-blue-900 to-indigo-900">
          <div className="absolute inset-0">
            <div className="h-full flex items-center justify-center px-4">
              <div className="text-center max-w-4xl">
                <h1 className="text-4xl md:text-5xl font-bold text-white mb-6">
                  Data Disclaimer
                </h1>
                <p className="text-xl text-white/90 mb-8">
                  Transparency and Accuracy in Our Specifications
                </p>
                <div className="flex items-center justify-center space-x-4">
                  <Shield className="w-12 h-12 text-blue-400" />
                  <span className="text-white text-lg">Committed to Information Integrity</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Disclaimer Points Section */}
        <section className="py-16 bg-gradient-to-b from-blue-50 to-white">
          <div className="max-w-7xl mx-auto px-4">
            <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">Our Data Commitment</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
              {disclaimerPoints.map((point, index) => (
                <div key={index} className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow duration-300">
                  <point.Icon className="w-12 h-12 text-blue-600 mb-4" />
                  <h3 className="text-xl font-bold text-gray-900 mb-2">{point.title}</h3>
                  <p className="text-gray-600">{point.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Detailed Disclaimer Section */}
        <section className="py-16 bg-white">
          <div className="max-w-3xl mx-auto px-4">
            <h2 className="text-3xl font-bold text-gray-900 text-center mb-8">Detailed Disclaimer</h2>

            <div className="space-y-6 text-gray-700 leading-relaxed">
              <p className="text-lg">
                At Device Decode, we go to extraordinary efforts to ensure that the data within our
                <strong> Phone Specifications</strong> pages is accurate and up-to-date. We have unique
                relationships with many manufacturers who provide us with product information starting
                from before an official phone announcement through to its launch.
              </p>

              <p className="text-lg">
                Where possible, we verify this information during our review process. Additionally,
                we are passionate about phones and are always checking and double-checking our data,
                often in combination with user feedback from our readers.
              </p>

              <div className="bg-blue-50 border-l-4 border-blue-500 p-4 italic">
                <p className="text-lg">
                  Even given our meticulous efforts, we cannot guarantee that the information on our
                  <strong> Phone Specifications</strong> page is 100% correct.
                </p>
              </div>

              <p className="text-lg">
                If a particular specification is vital to you, we always recommend checking with the
                phone seller, and the best way to start is by visiting their website directly.
              </p>

              <div className="bg-red-50 border-l-4 border-red-500 p-4">
                <h3 className="text-xl font-bold text-red-900 mb-2">Legal Disclaimer</h3>
                <p className="text-lg">
                  <strong>Device Decode is not responsible for any errors or omissions, or for the
                  results obtained from the use of this information. All information on this site is
                  provided as is, with no guarantee of completeness, accuracy, timeliness or the
                  results obtained from the use of this information.</strong>
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Contact Section */}
        <section className="py-16 bg-blue-900">
          <div className="max-w-4xl mx-auto px-4 text-center">
            <h2 className="text-3xl font-bold text-white mb-6">Found an Inaccuracy?</h2>
            <p className="text-xl text-blue-100 mb-8">
              If you believe any information is incorrect or missing, please contact us and help us
              improve our database.
            </p>
            <Link href="/contact-us">
              <span className="px-8 py-3 bg-white text-blue-900 rounded-full font-medium hover:bg-blue-50 transition-colors duration-300 inline-block cursor-pointer">
                Report an Inaccuracy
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
                <Link href="/cookie-policy" className="text-blue-600 hover:text-blue-800 hover:underline">
                  Cookie Policy
                </Link>
              </li>
            </ul>
          </div>
        </section>
      </div>
    </>
  );
}
