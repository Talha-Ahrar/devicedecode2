const currentYear = new Date().getFullYear();
const baseUrl = 'https://www.devicedecode.com';

// AI/SGE Optimized Metadata - Conversational & Entity-Based
export const metadata = {
  title: `Smartphone Benchmark Ranking ${currentYear}: Phone Benchmark Comparison`,
  description: `Smartphone benchmark ranking ${currentYear} with chipset, CPU, GPU, display, RAM and build scores. Phone benchmark comparison of Snapdragon, Dimensity and Apple flagships, updated regularly.`,

  keywords: [
    'phone benchmark comparison',
    'smartphone benchmark ranking',
    'benchmark smartphone',
    'smartphone benchmark comparison',
    'benchmark comparison phones',
    'mobile benchmark ranking',
    'cpu benchmark mobile',
    'AnTuTu score ranking',
    'Geekbench phone scores',
    'Snapdragon vs Dimensity benchmark',
    'Snapdragon 8 Elite benchmark',
    'Dimensity 9500 benchmark',
    'Apple A18 Pro benchmark',
    `fastest phone ${currentYear}`,
    'flagship phone benchmark',
    'gaming smartphone ranking'
  ],

  openGraph: {
    title: `Smartphone Benchmark Ranking ${currentYear} | Phone Benchmark Comparison`,
    description: `Phone benchmark comparison of over 1000 smartphones: chipset, CPU, GPU, display, RAM and build scores in one ranking.`,
    type: 'website',
    locale: 'en_US',
    siteName: 'DeviceDecode',
    url: `${baseUrl}/benchmark`,
    images: [{
      url: `${baseUrl}/og-benchmark.png`,
      width: 1200,
      height: 630,
      alt: `Mobile Benchmark Rankings ${currentYear} - Best Performing Smartphones`
    }]
  },

  twitter: {
    card: 'summary_large_image',
    title: `🏆 Mobile Benchmark Rankings ${currentYear}`,
    description: `Which phone is the fastest? Compare CPU, GPU, camera & battery scores. Snapdragon vs Apple vs MediaTek benchmarks.`,
    images: [`${baseUrl}/og-benchmark.png`]
  },

  alternates: {
    canonical: `${baseUrl}/benchmark`
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1
    }
  },

  // Additional metadata for AI crawlers
  other: {
    'article:section': 'Technology',
    'article:tag': 'Smartphone Benchmark, Mobile Performance, CPU Comparison, GPU Benchmark',
  }
};

// FAQ Schema for SGE/AI Overviews (Conversational Search)
const faqSchema = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  "mainEntity": [
    {
      "@type": "Question",
      "name": `What is the best performing smartphone in ${currentYear}?`,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": `The best performing smartphones in ${currentYear} are flagship devices with Snapdragon 8 Gen 3, Apple A18 Pro, or MediaTek Dimensity 9300 chipsets. Our benchmark rankings compare CPU, GPU, camera, battery, and build quality to determine overall performance scores.`
      }
    },
    {
      "@type": "Question",
      "name": "How are smartphone benchmark scores calculated?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Our benchmark score is a weighted average: Chipset (29%), Display (17%), RAM (15%), GPU (14%), Build Quality (14%) and CPU (11%). Scores above 100 indicate ultra-flagship performance, 85-99 is flagship, 70-84 is upper-mid, 50-69 is mid-range and below 50 is budget tier."
      }
    },
    {
      "@type": "Question",
      "name": "Which is faster: Snapdragon 8 Gen 3 or Apple A18 Pro?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Both chipsets offer flagship performance. Apple A18 Pro typically leads in single-core CPU and energy efficiency, while Snapdragon 8 Gen 3 excels in multi-core tasks and GPU performance for gaming. Check our benchmark rankings for detailed comparison scores."
      }
    },
    {
      "@type": "Question",
      "name": "What is a good benchmark score for a smartphone?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "A score of 85-99 indicates flagship-level performance suitable for any task. Scores above 100 represent ultra-flagship devices with top-tier specs. For everyday use, a score of 50-69 (mid-range) is sufficient. Budget phones typically score below 50."
      }
    },
    {
      "@type": "Question",
      "name": "Which phone has the best camera benchmark score?",
      "acceptedAnswer": {
        "@type": "Answer",
        "text": "Camera benchmark scores consider sensor size, megapixels, aperture, OIS, and computational photography capabilities. Flagship devices from Samsung, Apple, and Google typically achieve the highest camera scores. Check our rankings filtered by camera score for the latest results."
      }
    }
  ]
};

// HowTo Schema for Semantic Search
const howToSchema = {
  "@context": "https://schema.org",
  "@type": "HowTo",
  "name": "How to Compare Smartphone Benchmark Scores",
  "description": "Learn how to use our benchmark rankings to find the best performing smartphone for your needs.",
  "step": [
    {
      "@type": "HowToStep",
      "name": "Select Platform",
      "text": "Choose between Android or Apple devices to filter the benchmark rankings."
    },
    {
      "@type": "HowToStep",
      "name": "Filter by Specs",
      "text": "Use filters for chipset, CPU, GPU, battery capacity, or score range to narrow down options."
    },
    {
      "@type": "HowToStep",
      "name": "Compare Scores",
      "text": "Review individual category scores (CPU, GPU, Camera, Battery, Build) and overall score to compare devices."
    },
    {
      "@type": "HowToStep",
      "name": "Check Details",
      "text": "Click on any device to expand detailed specifications and score breakdown."
    }
  ]
};

// WebPage Schema with speakable for Voice Search
const webPageSchema = {
  "@context": "https://schema.org",
  "@type": "WebPage",
  "name": `Mobile Benchmark Rankings ${currentYear}`,
  "description": `Compare smartphone performance scores. Find the best Android and iPhone devices ranked by CPU, GPU, camera, battery, and overall benchmark scores.`,
  "url": `${baseUrl}/benchmark`,
  "mainEntity": {
    "@type": "ItemList",
    "name": "Smartphone Benchmark Rankings",
    "description": "Ranked list of smartphones by performance benchmark scores",
    "itemListOrder": "https://schema.org/ItemListOrderDescending"
  },
  "speakable": {
    "@type": "SpeakableSpecification",
    "cssSelector": ["h1", ".benchmark-intro", ".score-explanation"]
  },
  "breadcrumb": {
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": baseUrl },
      { "@type": "ListItem", "position": 2, "name": "Benchmark", "item": `${baseUrl}/benchmark` }
    ]
  }
};

export default function BenchmarkLayout({ children }) {
  return (
    <>
      {/* FAQ Schema for AI Overviews / SGE */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      {/* HowTo Schema for Semantic Search */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(howToSchema) }}
      />

      {/* WebPage Schema with Speakable for Voice Search */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webPageSchema) }}
      />

      {children}

      {/* Server-rendered SEO content block */}
      <section className="benchmark-intro max-w-6xl mx-auto px-4 pb-10">
        <div className="bg-white rounded-xl p-6 border border-gray-100 mt-6">
          <h2 className="text-base font-bold text-gray-900 mb-3">About Our Smartphone Benchmark Rankings</h2>
          <p className="text-gray-600 text-sm leading-relaxed mb-3">
            DeviceDecode ranks smartphones using a weighted benchmark score that evaluates chipset performance, CPU speed, GPU capability, display quality, build materials, and RAM capacity. Each category is assigned a weight based on its real-world impact, producing an overall score that lets you compare devices across different tiers — from budget phones to ultra-flagship models.
          </p>
          <p className="text-gray-600 text-sm leading-relaxed score-explanation">
            Scores above 100 indicate ultra-flagship devices featuring chipsets like Snapdragon 8 Gen 3 or Apple A18 Pro. Scores between 85 and 99 represent flagship-class phones suitable for demanding tasks including gaming and video editing. Mid-range devices typically score between 50 and 84, while budget phones fall below 50. Use the tier filter to narrow results to your target price segment, or search by chipset model to compare specific processors side by side.
          </p>
        </div>
      </section>
    </>
  );
}
