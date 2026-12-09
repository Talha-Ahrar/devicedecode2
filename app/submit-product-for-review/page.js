// app/submit-product-for-review/page.js
import Link from 'next/link';
import {
  ArrowRight,
  BatteryCharging,
  Building2,
  Cable,
  CheckCircle2,
  FileCheck2,
  Headphones,
  Mail,
  PackageCheck,
  SearchCheck,
  ShieldCheck,
  Smartphone,
  Sparkles,
  TabletSmartphone,
  Watch,
} from 'lucide-react';

const siteUrl =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://www.devicedecode.com';

const pageUrl = `${siteUrl}/submit-product-for-review`;

const reviewEmail = 'info@devicedecode.com';

const emailSubject = encodeURIComponent(
  'Product Review Request - [Brand] [Product Name]'
);

const emailBody = encodeURIComponent(
  `Hello DeviceDecode,

I would like to submit a product for review consideration.

Company/Brand:
Product name:
Product category:
Official product page:
Expected release date:
Target markets:
Review sample availability:
Shipping origin:
Embargo date, if applicable:
Press kit/specification sheet:
Main contact name:
Main contact role:

Additional information:
`
);

const emailHref = `mailto:${reviewEmail}?subject=${emailSubject}&body=${emailBody}`;

export const metadata = {
  title: 'Submit a Tech Product for Review | DeviceDecode',
  description:
    'Submit smartphones, mobile accessories, wearables and gadgets for independent review consideration by DeviceDecode. Email info@devicedecode.com.',
  alternates: {
    canonical: pageUrl,
  },
  openGraph: {
    title: 'Submit a Tech Product for Review | DeviceDecode',
    description:
      'Brands can submit smartphones, mobile accessories, wearables and consumer gadgets for independent review consideration by DeviceDecode.',
    url: pageUrl,
    siteName: 'DeviceDecode',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Submit a Tech Product for Review | DeviceDecode',
    description:
      'Submit smartphones, mobile accessories, wearables and gadgets for review consideration.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

const productCategories = [
  {
    title: 'Smartphones and tablets',
    description:
      'Android phones, iPhones, foldable phones, rugged phones, feature phones, tablets and related mobile devices.',
    icon: Smartphone,
  },
  {
    title: 'Mobile accessories',
    description:
      'Cases, screen protectors, mounts, stands, camera accessories, keyboards and other phone or tablet accessories.',
    icon: Cable,
  },
  {
    title: 'Charging products',
    description:
      'Wall chargers, wireless chargers, power banks, charging stations, cables and travel charging accessories.',
    icon: BatteryCharging,
  },
  {
    title: 'Wearable technology',
    description:
      'Smartwatches, fitness trackers, smart rings, health-focused wearables and connected personal devices.',
    icon: Watch,
  },
  {
    title: 'Audio devices',
    description:
      'Wireless earbuds, headphones, portable speakers, microphones and mobile-focused audio accessories.',
    icon: Headphones,
  },
  {
    title: 'Other consumer gadgets',
    description:
      'Useful consumer technology connected to mobile, smart living, productivity, travel, photography or everyday digital life.',
    icon: TabletSmartphone,
  },
];

const submissionDetails = [
  'Company or brand name and your role',
  'Exact product name and product category',
  'Official product page or company website',
  'Specification sheet, press kit or product documentation',
  'Expected release date and target countries or regions',
  'Review-unit availability and shipping origin',
  'Embargo date or publication restrictions, when applicable',
  'A clear explanation of what makes the product relevant',
];

const processSteps = [
  {
    number: '01',
    title: 'Send the product details',
    description:
      'Email the brand, product, launch and review-unit information to DeviceDecode.',
    icon: Mail,
  },
  {
    number: '02',
    title: 'Editorial fit is reviewed',
    description:
      'We check whether the product is relevant to our mobile specifications, comparisons, accessories and consumer-tech coverage.',
    icon: SearchCheck,
  },
  {
    number: '03',
    title: 'Review arrangements are confirmed',
    description:
      'When a product is accepted for consideration, logistics and any important dates can be agreed before shipping.',
    icon: PackageCheck,
  },
  {
    number: '04',
    title: 'Coverage is prepared',
    description:
      'Accepted products may be researched, tested and considered for a review, specification page, comparison or related editorial coverage.',
    icon: FileCheck2,
  },
];

const faqItems = [
  {
    question: 'Does sending a product guarantee a published review?',
    answer:
      'No. Every submission is considered for editorial relevance, and sending a product does not guarantee publication, positive coverage or a particular rating.',
  },
  {
    question: 'Can a company request a positive review?',
    answer:
      'No. DeviceDecode does not promise positive coverage. Reviews and editorial conclusions must reflect the available evidence and the reviewer’s findings.',
  },
  {
    question: 'Do you review products other than mobile phones?',
    answer:
      'Yes. DeviceDecode also considers tablets, smartwatches, fitness trackers, earbuds, headphones, chargers, power banks, cases, cables and other relevant consumer gadgets.',
  },
  {
    question: 'Should a company ship a product immediately?',
    answer:
      'Please email the product information first. Shipping details should be confirmed only after DeviceDecode has reviewed the request.',
  },
  {
    question: 'Can a brand send corrected specifications or press material?',
    answer:
      'Yes. Manufacturers and authorized representatives can send official specifications, product documentation, launch information and corrections to info@devicedecode.com.',
  },
  {
    question: 'Does DeviceDecode sell the products it covers?',
    answer:
      'No. DeviceDecode is an informational mobile specifications, comparison and technology-review website. It is not a retailer, marketplace or product seller.',
  },
];

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${pageUrl}#webpage`,
      url: pageUrl,
      name: 'Submit a Tech Product for Review | DeviceDecode',
      description:
        'Information for brands and companies that want to submit smartphones, mobile accessories, wearables and consumer gadgets for review consideration by DeviceDecode.',
      isPartOf: {
        '@id': `${siteUrl}/#website`,
      },
      about: {
        '@id': `${siteUrl}/#organization`,
      },
      breadcrumb: {
        '@id': `${pageUrl}#breadcrumb`,
      },
    },
    {
      '@type': 'Organization',
      '@id': `${siteUrl}/#organization`,
      name: 'DeviceDecode',
      url: siteUrl,
      logo: {
        '@type': 'ImageObject',
        url: `${siteUrl}/logo.png`,
      },
      description:
        'DeviceDecode is an independent mobile specifications, smartphone comparison and consumer-technology review website.',
      email: reviewEmail,
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'Product review requests',
        email: reviewEmail,
        url: pageUrl,
        availableLanguage: ['English'],
      },
      sameAs: [
        'https://x.com/devicedecode',
        'https://web.facebook.com/devicedecode',
        'https://www.instagram.com/device_decode',
        'https://www.pinterest.com/devicedecodemobile',
        'https://www.youtube.com/@device_decode',
      ],
    },
    {
      '@type': 'WebSite',
      '@id': `${siteUrl}/#website`,
      url: `${siteUrl}/`,
      name: 'DeviceDecode',
      publisher: {
        '@id': `${siteUrl}/#organization`,
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${pageUrl}#breadcrumb`,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: `${siteUrl}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Submit a Product for Review',
          item: pageUrl,
        },
      ],
    },
  ],
};

function SectionHeading({ eyebrow, title, description }) {
  return (
    <div className="mx-auto max-w-3xl text-center">
      <p className="text-sm font-bold uppercase tracking-[0.18em] text-indigo-700">
        {eyebrow}
      </p>
      <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 md:text-4xl">
        {title}
      </h2>
      {description ? (
        <p className="mt-4 text-base leading-7 text-slate-600 md:text-lg">
          {description}
        </p>
      ) : null}
    </div>
  );
}

export default function SubmitProductForReviewPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <main className="min-h-screen bg-slate-50">
        {/* Hero */}
        <section className="relative overflow-hidden bg-slate-950 text-white">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(79,70,229,0.35),transparent_38%),radial-gradient(circle_at_bottom_right,rgba(14,165,233,0.22),transparent_35%)]"
          />

          <div className="relative mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 md:py-20 lg:grid-cols-[1.1fr_0.9fr] lg:items-center lg:px-8 lg:py-24">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-300/30 bg-indigo-400/10 px-4 py-2 text-sm font-semibold text-indigo-100">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Product reviews and brand enquiries
              </div>

              <h1 className="mt-6 max-w-4xl text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
                Submit a tech product for review
              </h1>

              <p className="mt-6 max-w-3xl text-lg leading-8 text-slate-300">
                Have a phone or related technology product you think readers
                should know about? Send its details for editorial
                consideration. DeviceDecode considers smartphones, tablets,
                accessories, wearables, audio products, charging devices and
                related consumer gadgets; submitting a product does not
                guarantee coverage.
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <a
                  href={emailHref}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-6 py-3.5 font-semibold text-white shadow-lg shadow-indigo-950/30 transition hover:bg-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                >
                  <Mail className="h-5 w-5" aria-hidden="true" />
                  Email your review request
                </a>

                <Link
                  href="/about-us"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-600 bg-white/5 px-6 py-3.5 font-semibold text-white transition hover:border-slate-400 hover:bg-white/10"
                >
                  About DeviceDecode
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>

              <p className="mt-5 text-sm text-slate-400">
                Review enquiries:{' '}
                <a
                  href={emailHref}
                  className="font-semibold text-indigo-300 hover:text-indigo-200 hover:underline"
                >
                  {reviewEmail}
                </a>
              </p>
            </div>

            <aside className="rounded-3xl border border-white/10 bg-white/[0.07] p-6 shadow-2xl backdrop-blur md:p-8">
              <div className="flex items-center gap-3">
                <Building2 className="h-8 w-8 text-indigo-300" aria-hidden="true" />
                <h2 className="text-2xl font-bold">For brands and companies</h2>
              </div>

              <p className="mt-4 leading-7 text-slate-300">
                Manufacturers, technology brands, authorized distributors and
                public-relations representatives can introduce relevant
                products for review consideration.
              </p>

              <div className="mt-6 space-y-4">
                {[
                  'Direct email contact',
                  'Mobile and consumer-tech focus',
                  'Independent editorial consideration',
                  'No guaranteed positive coverage',
                ].map((item) => (
                  <div key={item} className="flex items-start gap-3">
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 flex-none text-emerald-400"
                      aria-hidden="true"
                    />
                    <span className="text-slate-200">{item}</span>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        </section>

        {/* Important clarification */}
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:flex-row sm:items-start">
              <ShieldCheck
                className="h-7 w-7 flex-none text-amber-700"
                aria-hidden="true"
              />
              <div>
                <h2 className="font-bold text-amber-950">
                  DeviceDecode is an information and review website
                </h2>
                <p className="mt-1 leading-7 text-amber-900">
                  DeviceDecode publishes mobile specifications, smartphone
                  comparisons, reviews and consumer-technology content. We do
                  not sell phones, accessories, gadgets or other products.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Categories */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <SectionHeading
            eyebrow="Products we consider"
            title="Technology categories covered by DeviceDecode"
            description="Our main focus is mobile technology, but we also consider closely related accessories, wearables, audio devices and useful consumer gadgets."
          />

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {productCategories.map((category) => {
              const Icon = category.icon;

              return (
                <article
                  key={category.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
                >
                  <div className="inline-flex rounded-xl bg-indigo-50 p-3 text-indigo-700">
                    <Icon className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <h3 className="mt-5 text-xl font-bold text-slate-950">
                    {category.title}
                  </h3>
                  <p className="mt-3 leading-7 text-slate-600">
                    {category.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* What to send */}
        <section className="bg-white">
          <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[0.85fr_1.15fr] lg:items-center lg:px-8 lg:py-20">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-indigo-700">
                Prepare your request
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 md:text-4xl">
                What to include in your email
              </h2>
              <p className="mt-5 leading-7 text-slate-600">
                A complete first email helps us understand the product quickly
                and reduces unnecessary follow-up messages.
              </p>

              <a
                href={emailHref}
                className="mt-7 inline-flex items-center gap-2 font-bold text-indigo-700 hover:text-indigo-900 hover:underline"
              >
                Start an email to {reviewEmail}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>

            <div className="rounded-3xl border border-slate-200 bg-slate-50 p-6 md:p-8">
              <ul className="grid gap-4 sm:grid-cols-2">
                {submissionDetails.map((detail) => (
                  <li
                    key={detail}
                    className="flex items-start gap-3 rounded-xl bg-white p-4 shadow-sm"
                  >
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 flex-none text-emerald-600"
                      aria-hidden="true"
                    />
                    <span className="text-sm font-medium leading-6 text-slate-700">
                      {detail}
                    </span>
                  </li>
                ))}
              </ul>

              <p className="mt-6 rounded-xl border border-indigo-100 bg-indigo-50 p-4 text-sm leading-6 text-indigo-950">
                Please contact DeviceDecode before shipping a physical review
                unit. Shipping instructions should be confirmed by email first.
              </p>
            </div>
          </div>
        </section>

        {/* Process */}
        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <SectionHeading
            eyebrow="How it works"
            title="A clear product-review request process"
            description="Submitting a product begins with a concise email. Products are considered according to editorial relevance and available coverage capacity."
          />

          <div className="mt-10 grid gap-6 md:grid-cols-2 xl:grid-cols-4">
            {processSteps.map((step) => {
              const Icon = step.icon;

              return (
                <article
                  key={step.number}
                  className="relative rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <span className="text-sm font-black tracking-widest text-indigo-600">
                    {step.number}
                  </span>
                  <Icon
                    className="mt-5 h-8 w-8 text-slate-800"
                    aria-hidden="true"
                  />
                  <h3 className="mt-4 text-lg font-bold text-slate-950">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    {step.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        {/* Editorial policy */}
        <section className="bg-slate-950 text-white">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-20">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-indigo-300">
                Editorial principles
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight md:text-4xl">
                Clear expectations for product submissions
              </h2>
              <p className="mt-5 leading-8 text-slate-300">
                A review request is an invitation for editorial consideration,
                not an agreement for guaranteed publication or favorable
                coverage.
              </p>
            </div>

            <div className="space-y-4">
              {[
                {
                  title: 'No guaranteed review',
                  text: 'Submitting or supplying a product does not guarantee that DeviceDecode will publish content about it.',
                },
                {
                  title: 'No guaranteed positive result',
                  text: 'Brands cannot purchase or require a positive conclusion, rating or recommendation.',
                },
                {
                  title: 'Relevant relationships are disclosed',
                  text: 'When a product sample, sponsorship or other material relationship is relevant to published coverage, it should be disclosed clearly.',
                },
                {
                  title: 'Accuracy matters',
                  text: 'Official specifications and documentation are welcome, but editorial content may also consider testing, observed behavior and other reliable evidence.',
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="rounded-2xl border border-white/10 bg-white/[0.06] p-5"
                >
                  <h3 className="font-bold text-white">{item.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    {item.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* DeviceDecode context */}
        <section className="bg-white">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
            <SectionHeading
              eyebrow="About the website"
              title="Mobile specifications, comparisons and tech reviews"
              description="DeviceDecode helps readers research mobile devices and related technology through specification pages, comparisons, reviews and informational content."
            />

            <div className="mx-auto mt-9 flex max-w-3xl flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="/mobiles"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-950 px-6 py-3.5 font-semibold text-white transition hover:bg-slate-800"
              >
                Browse mobile specifications
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/compare/mobiles"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 font-semibold text-slate-900 transition hover:bg-slate-50"
              >
                Compare mobile phones
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <SectionHeading
            eyebrow="Frequently asked questions"
            title="Product-review submissions"
            description="Important information for brands, manufacturers and representatives before contacting DeviceDecode."
          />

          <div className="mt-10 space-y-4">
            {faqItems.map((item) => (
              <article
                key={item.question}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <h3 className="text-lg font-bold text-slate-950">
                  {item.question}
                </h3>
                <p className="mt-2 leading-7 text-slate-600">{item.answer}</p>
              </article>
            ))}
          </div>
        </section>

        {/* Final CTA */}
        <section className="px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
          <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl bg-gradient-to-r from-indigo-700 to-blue-700 p-8 text-center text-white shadow-xl md:p-12">
            <Mail className="mx-auto h-10 w-10" aria-hidden="true" />
            <h2 className="mt-5 text-3xl font-bold tracking-tight">
              Introduce your product to DeviceDecode
            </h2>
            <p className="mx-auto mt-4 max-w-2xl leading-7 text-indigo-100">
              Send complete product details for editorial consideration. Use a
              clear subject line containing your brand and product name.
            </p>
            <a
              href={emailHref}
              className="mt-7 inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 font-bold text-indigo-800 transition hover:bg-indigo-50"
            >
              Email {reviewEmail}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </a>
          </div>
        </section>
      </main>
    </>
  );
}
