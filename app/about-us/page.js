import AboutContent from './AboutContent';

const baseUrl = 'https://www.devicedecode.com';

export const metadata = {
  title: 'About DeviceDecode | Smartphone Specifications & Comparisons',
  description:
    'Learn how DeviceDecode helps you research mobile phones with device specifications, side-by-side comparisons and mobile technology articles.',
  keywords: [
    'about devicedecode',
    'mobile phone comparison',
    'smartphone specifications',
    'smartphone comparison',
    'mobile technology articles',
  ],
  alternates: {
    canonical: `${baseUrl}/about-us`,
  },
  openGraph: {
    title: 'About DeviceDecode | Smartphone Specifications & Comparisons',
    description:
      'Learn how to research mobile phones with specifications, side-by-side comparisons and mobile technology articles.',
    url: `${baseUrl}/about-us`,
    siteName: 'DeviceDecode',
    images: [{
      url: `${baseUrl}/images/og-about.jpg`,
      width: 1200,
      height: 630,
      alt: 'DeviceDecode - Mobile Phone Specifications Platform'
    }],
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About DeviceDecode | Smartphone Specifications & Comparisons',
    description:
      'Explore mobile specifications, phone comparisons and technology articles on DeviceDecode.',
    images: [`${baseUrl}/images/twitter-about.jpg`],
    creator: '@devicedecode',
    site: '@devicedecode',
  },
  robots: {
    index: true,
    follow: true,
    'max-image-preview': 'large',
    'max-snippet': -1,
  },
};

// JSON-LD Structured Data
const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${baseUrl}/#organization`,
      "name": "DeviceDecode",
      "url": baseUrl,
      "logo": {
        "@type": "ImageObject",
        "url": `${baseUrl}/images/logo.png`,
        "width": 512,
        "height": 512
      },
      "description": "DeviceDecode provides mobile phone specifications, side-by-side comparisons and mobile technology articles.",
      "sameAs": [
        "https://x.com/devicedecode",
        "https://web.facebook.com/devicedecode",
        "https://www.instagram.com/device_decode",
        "https://www.youtube.com/@device_decode",
        "https://www.pinterest.com/devicedecodemobile"
      ],
      "contactPoint": {
        "@type": "ContactPoint",
        "contactType": "Customer Support",
        "email": "support@devicedecode.com",
        "availableLanguage": ["English"]
      },
      "knowsAbout": [
        "Mobile Phone Specifications",
        "Smartphone Comparisons",
        "Mobile Technology"
      ]
    },
    {
      "@type": "AboutPage",
      "@id": `${baseUrl}/about-us#webpage`,
      "url": `${baseUrl}/about-us`,
      "name": "About DeviceDecode",
      "description": "Learn how DeviceDecode helps readers research mobile phones with specifications, side-by-side comparisons and mobile technology articles.",
      "isPartOf": { "@id": `${baseUrl}/#website` },
      "about": { "@id": `${baseUrl}/#organization` },
      "breadcrumb": { "@id": `${baseUrl}/about-us#breadcrumb` }
    },
    {
      "@type": "BreadcrumbList",
      "@id": `${baseUrl}/about-us#breadcrumb`,
      "itemListElement": [
        { "@type": "ListItem", "position": 1, "name": "Home", "item": baseUrl },
        { "@type": "ListItem", "position": 2, "name": "About Us", "item": `${baseUrl}/about-us` }
      ]
    }
  ]
};

export const dynamic = 'force-static';

export default function AboutPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />
      <AboutContent />
    </>
  );
}
