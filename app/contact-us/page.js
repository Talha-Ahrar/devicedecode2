// app/contact-us/page.js
import ContactClient from './ContactClient';
import {
  AlertTriangle,
  Handshake,
  Headphones,
  Mail,
  MessageSquare,
  PencilLine,
  Scale,
  ShieldCheck,
  Smartphone,
  Watch,
} from 'lucide-react';

export const metadata = {
  title: 'Contact DeviceDecode | Mobile Specs & Tech Reviews',
  description:
    'Contact DeviceDecode about smartphone specifications, mobile reviews, gadgets, wearable devices, accessories, corrections, and business collaborations.',
  keywords: [
    'contact DeviceDecode',
    'mobile specifications contact',
    'smartphone review website',
    'gadget review contact',
    'mobile accessories website',
    'report specification error',
    'technology collaboration',
  ],
  alternates: {
    canonical: 'https://www.devicedecode.com/contact-us',
  },
  openGraph: {
    title: 'Contact DeviceDecode',
    description:
      'Contact DeviceDecode about mobile specifications, smartphone reviews, gadgets, wearables, accessories, corrections, and collaborations.',
    url: 'https://www.devicedecode.com/contact-us',
    siteName: 'DeviceDecode',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary',
    title: 'Contact DeviceDecode',
    description:
      'Contact DeviceDecode about smartphones, specifications, reviews, gadgets, wearables, and accessories.',
  },
  robots: {
    index: true,
    follow: true,
  },
};

const faqItems = [
  {
    question: 'What is DeviceDecode?',
    answer:
      'DeviceDecode is an independent technology information website covering mobile phone specifications, smartphone reviews, comparisons, gadgets, wearable devices, and mobile accessories.',
  },
  {
    question: 'Does DeviceDecode sell mobile phones or accessories?',
    answer:
      'No. DeviceDecode is not an online store, retailer, or marketplace. We publish product information, specifications, reviews, comparisons, and related technology content.',
  },
  {
    question: 'How can I report an incorrect specification?',
    answer:
      'Choose “Report Inaccuracy” in the contact form and include the device name, the incorrect detail, and a reliable source showing the correct information.',
  },
  {
    question: 'Can a brand request a product review?',
    answer:
      'Yes. Brands, manufacturers, and public-relations representatives may contact us about smartphones, gadgets, wearables, and mobile accessories. Editorial coverage remains independent.',
  },
  {
    question: 'Do you accept collaboration proposals?',
    answer:
      'Yes. We consider relevant editorial contributions, review opportunities, content partnerships, and other collaborations connected to consumer technology.',
  },
];

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'ContactPage',
      '@id': 'https://www.devicedecode.com/contact-us#webpage',
      url: 'https://www.devicedecode.com/contact-us',
      name: 'Contact DeviceDecode',
      description:
        'Contact DeviceDecode about smartphone specifications, mobile reviews, gadgets, wearable devices, accessories, corrections, and collaborations.',
      isPartOf: {
        '@id': 'https://www.devicedecode.com/#website',
      },
      about: {
        '@id': 'https://www.devicedecode.com/#organization',
      },
      breadcrumb: {
        '@id': 'https://www.devicedecode.com/contact-us#breadcrumb',
      },
    },
    {
      '@type': 'WebSite',
      '@id': 'https://www.devicedecode.com/#website',
      url: 'https://www.devicedecode.com/',
      name: 'DeviceDecode',
      publisher: {
        '@id': 'https://www.devicedecode.com/#organization',
      },
    },
    {
      '@type': 'Organization',
      '@id': 'https://www.devicedecode.com/#organization',
      name: 'DeviceDecode',
      url: 'https://www.devicedecode.com/',
      logo: {
        '@type': 'ImageObject',
        url: 'https://www.devicedecode.com/logo.png',
      },
      description:
        'DeviceDecode is an independent technology information website covering mobile phone specifications, smartphone reviews, comparisons, gadgets, wearable devices, and mobile accessories. DeviceDecode does not sell products.',
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'General inquiries',
        url: 'https://www.devicedecode.com/contact-us',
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
      '@type': 'BreadcrumbList',
      '@id': 'https://www.devicedecode.com/contact-us#breadcrumb',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: 'https://www.devicedecode.com/',
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Contact Us',
          item: 'https://www.devicedecode.com/contact-us',
        },
      ],
    },
    {
      '@type': 'FAQPage',
      '@id': 'https://www.devicedecode.com/contact-us#faq',
      mainEntity: faqItems.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    },
  ],
};

const inquiryTypes = [
  {
    title: 'Specification corrections',
    description:
      'Report an incorrect or outdated specification and include the device name and a reliable reference.',
    icon: PencilLine,
  },
  {
    title: 'Review requests',
    description:
      'Brands and representatives can introduce smartphones, gadgets, wearables, and mobile accessories for editorial consideration.',
    icon: Smartphone,
  },
  {
    title: 'Editorial collaborations',
    description:
      'Contact us about relevant guest contributions, expert commentary, and consumer-technology content partnerships.',
    icon: Handshake,
  },
  {
    title: 'Website feedback',
    description:
      'Tell us about broken pages, comparison issues, missing information, or other problems affecting the website.',
    icon: MessageSquare,
  },
];

export default function ContactPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <main className="min-h-screen bg-slate-50">
        <section className="bg-gradient-to-r from-blue-950 via-blue-900 to-indigo-900">
          <div className="mx-auto max-w-7xl px-4 py-16 text-center sm:px-6 lg:px-8 lg:py-20">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-blue-200">
              Contact DeviceDecode
            </p>

            <h1 className="text-4xl font-bold tracking-tight text-white md:text-5xl">
              How can we help?
            </h1>

            <p className="mx-auto mt-5 max-w-3xl text-base leading-7 text-blue-100 md:text-lg">
              Contact us about mobile phone specifications, smartphone reviews,
              comparisons, gadgets, wearable devices, mobile accessories,
              corrections, or relevant collaboration opportunities.
            </p>
          </div>
        </section>

        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          {/* Keep the contact form at the top of the page */}
          <section aria-labelledby="contact-form-heading">
            <h2 id="contact-form-heading" className="sr-only">
              Contact form
            </h2>
            <ContactClient />
          </section>

          <section
            className="mx-auto mt-14 max-w-5xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-10"
            aria-labelledby="about-devicedecode"
          >
            <div className="grid gap-8 lg:grid-cols-[1.35fr_0.65fr] lg:items-start">
              <div>
                <h2
                  id="about-devicedecode"
                  className="text-3xl font-bold tracking-tight text-slate-900"
                >
                  About DeviceDecode
                </h2>

                <p className="mt-5 leading-7 text-slate-700">
                  DeviceDecode is an independent technology information website.
                  We publish mobile phone specifications, smartphone reviews,
                  device comparisons, gadget information, wearable coverage,
                  and content about mobile accessories.
                </p>

                <p className="mt-4 leading-7 text-slate-700">
                  Our purpose is to help readers research devices and understand
                  their features more clearly. Visitors can use our specification
                  pages, reviews, and comparisons as part of their own product
                  research.
                </p>
              </div>

              <aside className="rounded-xl border border-amber-200 bg-amber-50 p-5">
                <div className="flex items-start gap-3">
                  <AlertTriangle
                    className="mt-0.5 h-6 w-6 flex-none text-amber-700"
                    aria-hidden="true"
                  />
                  <div>
                    <h3 className="font-semibold text-amber-950">
                      DeviceDecode is not a store
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-amber-900">
                      We do not sell mobile phones, gadgets, wearable devices,
                      accessories, or any other products. For orders, payments,
                      delivery, warranties, or returns, contact the retailer or
                      manufacturer involved.
                    </p>
                  </div>
                </div>
              </aside>
            </div>
          </section>

          <section className="mt-14" aria-labelledby="contact-topics">
            <div className="mx-auto max-w-3xl text-center">
              <h2
                id="contact-topics"
                className="text-3xl font-bold tracking-tight text-slate-900"
              >
                What you can contact us about
              </h2>
              <p className="mt-4 leading-7 text-slate-600">
                Choose the most relevant subject in the form and provide enough
                detail for us to understand your inquiry.
              </p>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-2">
              {inquiryTypes.map((item) => {
                const Icon = item.icon;

                return (
                  <article
                    key={item.title}
                    className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
                  >
                    <Icon
                      className="h-8 w-8 text-blue-700"
                      aria-hidden="true"
                    />
                    <h3 className="mt-4 text-xl font-semibold text-slate-900">
                      {item.title}
                    </h3>
                    <p className="mt-2 leading-7 text-slate-600">
                      {item.description}
                    </p>
                  </article>
                );
              })}
            </div>
          </section>

          <section
            className="mt-14 rounded-2xl bg-slate-900 px-6 py-10 text-white md:px-10"
            aria-labelledby="coverage-heading"
          >
            <div className="grid gap-8 md:grid-cols-3">
              <div>
                <Smartphone
                  className="h-8 w-8 text-blue-300"
                  aria-hidden="true"
                />
                <h2
                  id="coverage-heading"
                  className="mt-4 text-xl font-semibold"
                >
                  Mobile devices
                </h2>
                <p className="mt-2 leading-7 text-slate-300">
                  Smartphones, feature phones, tablets, specifications,
                  comparisons, and mobile technology.
                </p>
              </div>

              <div>
                <Watch
                  className="h-8 w-8 text-blue-300"
                  aria-hidden="true"
                />
                <h2 className="mt-4 text-xl font-semibold">
                  Gadgets and wearables
                </h2>
                <p className="mt-2 leading-7 text-slate-300">
                  Smartwatches, fitness devices, connected products, and other
                  consumer gadgets.
                </p>
              </div>

              <div>
                <Headphones
                  className="h-8 w-8 text-blue-300"
                  aria-hidden="true"
                />
                <h2 className="mt-4 text-xl font-semibold">
                  Mobile accessories
                </h2>
                <p className="mt-2 leading-7 text-slate-300">
                  Earphones, chargers, power banks, cases, cables, and related
                  accessories.
                </p>
              </div>
            </div>
          </section>

          <section className="mx-auto mt-14 max-w-4xl" aria-labelledby="editorial-heading">
            <div className="text-center">
              <Scale
                className="mx-auto h-10 w-10 text-blue-700"
                aria-hidden="true"
              />
              <h2
                id="editorial-heading"
                className="mt-4 text-3xl font-bold tracking-tight text-slate-900"
              >
                Reviews and collaboration requests
              </h2>
            </div>

            <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8">
              <p className="leading-7 text-slate-700">
                Brands, manufacturers, distributors, and public-relations
                representatives may contact DeviceDecode about products relevant
                to our website. A product sample or collaboration request does
                not guarantee publication, positive coverage, or a specific
                rating. Any published review or article should remain useful and
                clear for readers.
              </p>

              <div className="mt-6 flex items-start gap-3 rounded-xl bg-blue-50 p-4">
                <ShieldCheck
                  className="mt-0.5 h-6 w-6 flex-none text-blue-700"
                  aria-hidden="true"
                />
                <p className="text-sm leading-6 text-blue-950">
                  Please clearly identify your company, product, proposed
                  collaboration, relevant links, and any important conditions in
                  your message.
                </p>
              </div>
            </div>
          </section>

          <section className="mx-auto mt-14 max-w-4xl" aria-labelledby="faq-heading">
            <div className="text-center">
              <MessageSquare
                className="mx-auto h-10 w-10 text-blue-700"
                aria-hidden="true"
              />
              <h2
                id="faq-heading"
                className="mt-4 text-3xl font-bold tracking-tight text-slate-900"
              >
                Frequently asked questions
              </h2>
            </div>

            <div className="mt-8 space-y-4">
              {faqItems.map((item) => (
                <article
                  key={item.question}
                  className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <h3 className="text-lg font-semibold text-slate-900">
                    {item.question}
                  </h3>
                  <p className="mt-2 leading-7 text-slate-600">
                    {item.answer}
                  </p>
                </article>
              ))}
            </div>
          </section>

          <section
            className="mx-auto mt-14 max-w-4xl rounded-2xl border border-slate-200 bg-white p-6 shadow-sm md:p-8"
            aria-labelledby="other-contact-heading"
          >
            <div className="flex items-start gap-4">
              <Mail
                className="mt-1 h-8 w-8 flex-none text-blue-700"
                aria-hidden="true"
              />
              <div>
                <h2
                  id="other-contact-heading"
                  className="text-2xl font-bold text-slate-900"
                >
                  Contact and social channels
                </h2>
                <p className="mt-3 leading-7 text-slate-600">
                  The contact form above is the best way to send a complete
                  inquiry. You can also follow DeviceDecode through its official
                  social channels.
                </p>
              </div>
            </div>

            <nav
              className="mt-6 flex flex-wrap gap-x-6 gap-y-3"
              aria-label="DeviceDecode social media"
            >
              <a
                href="https://x.com/devicedecode"
                target="_blank"
                rel="noopener"
                className="font-medium text-blue-700 hover:text-blue-900 hover:underline"
              >
                X
              </a>
              <a
                href="https://web.facebook.com/devicedecode"
                target="_blank"
                rel="noopener"
                className="font-medium text-blue-700 hover:text-blue-900 hover:underline"
              >
                Facebook
              </a>
              <a
                href="https://www.instagram.com/device_decode"
                target="_blank"
                rel="noopener"
                className="font-medium text-blue-700 hover:text-blue-900 hover:underline"
              >
                Instagram
              </a>
              <a
                href="https://www.pinterest.com/devicedecodemobile"
                target="_blank"
                rel="noopener"
                className="font-medium text-blue-700 hover:text-blue-900 hover:underline"
              >
                Pinterest
              </a>
              <a
                href="https://www.youtube.com/@device_decode"
                target="_blank"
                rel="noopener"
                className="font-medium text-blue-700 hover:text-blue-900 hover:underline"
              >
                YouTube
              </a>
            </nav>
          </section>
        </div>
      </main>
    </>
  );
}
