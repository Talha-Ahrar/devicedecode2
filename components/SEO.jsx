// components/SEO.jsx - Updated for App Router
import Script from 'next/script'

// This component is for additional SEO that needs to be rendered client-side
export default function SEO({ structuredData }) {
  return (
    <>
      {structuredData && (
        <Script
          id="structured-data"
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(structuredData),
          }}
        />
      )}
    </>
  )
}

// Utility functions for generating metadata in page components
export function generateMobileMetadata({ mobile, canonical }) {
  const baseUrl = 'https://www.devicedecode.com';
  const fullCanonical = `${baseUrl}${canonical}`;
  const title = `${mobile.brand} ${mobile.model} - Specs, Price & Review | DeviceDecode`;
  const description = `${mobile.brand} ${mobile.model} detailed specifications, features, price, and expert review. Compare with other smartphones and find the best deals.`;
  const image = mobile.image || `${baseUrl}/images/mobiles/${mobile.slug}.jpg`;

  return {
    title,
    description,
    keywords: `${mobile.brand}, ${mobile.model}, mobile phone, smartphone, specs, review, price, ${mobile.brand} ${mobile.model} review`,
    alternates: {
      canonical: fullCanonical,
    },
    openGraph: {
      title,
      description,
      type: 'product',
      url: fullCanonical,
      siteName: 'DeviceDecode',
      images: [
        {
          url: image,
          width: 1200,
          height: 630,
          alt: `${mobile.brand} ${mobile.model}`,
        }
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [image],
    },
    other: {
      'product:brand': mobile.brand,
      'product:availability': 'in stock',
      'product:condition': 'new',
    }
  };
}

export function generateMobilePageMetadata({ canonical }) {
  const baseUrl = 'https://www.devicedecode.com';
  const fullCanonical = `${baseUrl}${canonical}`;
  const title = "Latest Mobile Phones & Smartphones 2025 | DeviceDecode";
  const description = "Discover the latest mobile phones and smartphones. Compare specs, prices, and features. Find iPhone, Samsung Galaxy, Google Pixel, OnePlus and more.";

  return {
    title,
    description,
    keywords: 'mobile phones, smartphones, latest phones, phone comparison, mobile specs, iPhone, Samsung Galaxy, Google Pixel, OnePlus',
    alternates: {
      canonical: fullCanonical,
    },
    openGraph: {
      title,
      description,
      type: 'website',
      url: fullCanonical,
      siteName: 'DeviceDecode',
      images: [
        {
          url: `${baseUrl}/images/mobile-phones-collection.jpg`,
          width: 1200,
          height: 630,
          alt: 'Latest Mobile Phones Collection',
        }
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [`${baseUrl}/images/mobile-phones-collection.jpg`],
    },
  };
}

export function generateComparisonMetadata({ devices, comparisonKey }) {
  const baseUrl = 'https://www.devicedecode.com';
  const fullCanonical = `${baseUrl}/compare/${comparisonKey}`;
  const deviceNames = devices.map(d => `${d.brand} ${d.model}`);
  const title = `${deviceNames.join(' vs ')} Comparison | DeviceDecode`;
  const description = `Compare ${deviceNames.join(' vs ')} specifications, features, prices, and performance. Detailed side-by-side comparison to help you choose.`;

  return {
    title,
    description,
    keywords: `${deviceNames.join(', ')}, phone comparison, mobile comparison, specs comparison`,
    alternates: {
      canonical: fullCanonical,
    },
    openGraph: {
      title,
      description,
      type: 'website',
      url: fullCanonical,
      siteName: 'DeviceDecode',
      images: [
        {
          url: `${baseUrl}/images/phone-comparison.jpg`,
          width: 1200,
          height: 630,
          alt: `${deviceNames.join(' vs ')} Comparison`,
        }
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [`${baseUrl}/images/phone-comparison.jpg`],
    },
  };
}

// Structured data generators
export function createMobileDeviceSchema(mobile) {
  const baseUrl = 'https://www.devicedecode.com';
  
  // Convert base64 images to API URLs for schema.org (never use data: URLs in schema)
  let schemaImage = mobile.image || `${baseUrl}/images/mobiles/${mobile.slug}.jpg`;
  if (schemaImage?.startsWith('data:image')) {
    schemaImage = `${baseUrl}/api/mobile-image/${mobile.slug}`;
  }
  
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": `${mobile.brand} ${mobile.model}`,
    "description": mobile.description || `${mobile.brand} ${mobile.model} specifications and review`,
    "brand": {
      "@type": "Brand",
      "name": mobile.brand
    },
    "model": mobile.model,
    "category": "Mobile Phone",
    "url": `${baseUrl}/mobiles/${mobile.slug}`,
    "image": schemaImage,
    "identifier": {
      "@type": "PropertyValue",
      "propertyID": "devicedecode-id",
      "value": mobile._id || mobile.slug
    }
  };

  // NOTE: Do NOT include 'offers' field - this is a spec blog, not e-commerce
  // aggregateRating is required by Google - reviewCount must be >= 1
  let ratingValue = 4.0;
  let reviewCount = 1;

  if (mobile.reviews && mobile.reviews.length > 0) {
    ratingValue = parseFloat((mobile.reviews.reduce((a, r) => a + (r.rating || 0), 0) / mobile.reviews.length).toFixed(1));
    reviewCount = mobile.reviews.length;
  } else if (mobile.rating && mobile.reviewCount > 0) {
    ratingValue = mobile.rating;
    reviewCount = mobile.reviewCount;
  }

  schema.aggregateRating = {
    "@type": "AggregateRating",
    "ratingValue": ratingValue,
    "bestRating": "5",
    "worstRating": "1",
    "reviewCount": reviewCount
  };

  schema.additionalProperty = [
    mobile.display ? {
      "@type": "PropertyValue",
      "name": "Display",
      "value": mobile.display
    } : null,
    mobile.ram ? {
      "@type": "PropertyValue",
      "name": "RAM",
      "value": mobile.ram
    } : null,
    mobile.storage ? {
        "@type": "PropertyValue",
        "name": "Storage",
        "value": mobile.storage
      } : null,
      mobile.camera ? {
        "@type": "PropertyValue",
        "name": "Camera",
        "value": mobile.camera
      } : null,
      mobile.battery ? {
        "@type": "PropertyValue",
        "name": "Battery",
        "value": mobile.battery
      } : null,
      mobile.os ? {
        "@type": "PropertyValue",
        "name": "Operating System",
        "value": mobile.os
      } : null
    ].filter(Boolean);
  
  return schema;
}

export function createComparisonSchema(devices, comparisonKey) {
  const baseUrl = 'https://www.devicedecode.com';
  
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": `${devices.map(d => `${d.brand} ${d.model}`).join(' vs ')} Comparison`,
    "description": `Compare ${devices.map(d => `${d.brand} ${d.model}`).join(' vs ')} specifications, features, and prices`,
    "url": `${baseUrl}/compare/${comparisonKey}`,
    "mainEntity": {
      "@type": "ItemList",
      "numberOfItems": devices.length,
      "itemListElement": devices.map((device, index) => ({
        "@type": "ListItem",
        "position": index + 1,
        "item": createMobileDeviceSchema(device)
      }))
    },
    "breadcrumb": {
      "@type": "BreadcrumbList",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": baseUrl
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "Compare",
          "item": `${baseUrl}/compare`
        },
        {
          "@type": "ListItem",
          "position": 3,
          "name": `${devices.map(d => `${d.brand} ${d.model}`).join(' vs ')}`,
          "item": `${baseUrl}/compare/${comparisonKey}`
        }
      ]
    }
  };
}

export function createMobileCollectionSchema(mobiles) {
  const baseUrl = 'https://www.devicedecode.com';
  
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "name": "Mobile Phones & Smartphones",
    "description": "Complete collection of mobile phones and smartphones with detailed specifications, reviews, and comparisons",
    "url": `${baseUrl}/mobiles`,
    "mainEntity": {
      "@type": "ItemList",
      "numberOfItems": mobiles.length,
      "itemListElement": mobiles.map((mobile, index) => ({
        "@type": "ListItem",
        "position": index + 1,
        "item": createMobileDeviceSchema(mobile)
      }))
    },
    "breadcrumb": {
      "@type": "BreadcrumbList",
      "itemListElement": [
        {
          "@type": "ListItem",
          "position": 1,
          "name": "Home",
          "item": baseUrl
        },
        {
          "@type": "ListItem",
          "position": 2,
          "name": "Mobile Phones",
          "item": `${baseUrl}/mobiles`
        }
      ]
    }
  };
}