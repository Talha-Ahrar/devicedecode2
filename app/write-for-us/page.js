// app/write-for-us/page.js
import Link from 'next/link';
import {
  AppWindow,
  Camera,
  CheckCircle2,
  Cpu,
  Headphones,
  Mail,
  Radio,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Watch,
} from 'lucide-react';
import WriteForUsClient from './WriteForUsClient';

const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL || 'https://www.devicedecode.com';

const PAGE_URL = `${SITE_URL}/write-for-us`;
const EDITORIAL_EMAIL = 'info@devicedecode.com';

const brandEmailSubject = encodeURIComponent(
  'DeviceDecode Brand or Product Review Inquiry'
);

const brandEmailBody = encodeURIComponent(
  `Hello DeviceDecode,

I am contacting you on behalf of a technology company or brand.

Company/brand:
Website:
Product or service:
Category:
Official product page:
Launch date:
Target markets:
Review sample or demo availability:
Press kit/specification sheet:
Contact name and role:

Additional details:
`
);

const brandEmailHref =
  `mailto:${EDITORIAL_EMAIL}?subject=${brandEmailSubject}&body=${brandEmailBody}`;

const acceptedTopics = [
  {
    title: 'Mobile phones and new brands',
    description:
      'Smartphone reviews, specifications, comparisons, new and emerging mobile brands, OEM devices, Android phones, iPhones, foldables, rugged phones, budget devices and flagship launches.',
    icon: Smartphone,
  },
  {
    title: 'eSIM and mobile connectivity',
    description:
      'eSIM guides, travel eSIM services, SIM technology, roaming, mobile networks, 4G, 5G, Wi-Fi, Bluetooth, satellite connectivity, carriers and telecom apps.',
    icon: Radio,
  },
  {
    title: 'Mobile apps and software',
    description:
      'Android and iOS apps, app reviews, tutorials, mobile security, privacy, productivity, AI apps, utilities, updates, troubleshooting and operating-system features.',
    icon: AppWindow,
  },
  {
    title: 'Camera technology and sensors',
    description:
      'Smartphone cameras, image sensors, computational photography, camera comparisons, OIS, periscope lenses, LiDAR, ToF, biometrics, GPS, accelerometers, gyroscopes and proximity sensors.',
    icon: Camera,
  },
  {
    title: 'Mobile accessories and audio',
    description:
      'Chargers, wireless charging, power banks, cables, cases, screen protectors, stands, mobile gaming accessories, earbuds, headphones, microphones and portable speakers.',
    icon: Headphones,
  },
  {
    title: 'Wearables, gadgets and consumer tech',
    description:
      'Smartwatches, fitness trackers, smart rings, AR and VR devices, smart-home products, IoT gadgets, laptops, tablets and useful consumer-technology products.',
    icon: Watch,
  },
  {
    title: 'Chipsets, displays and performance',
    description:
      'Mobile processors, CPU, GPU, NPU, benchmarks, RAM, storage, cooling, battery life, charging speed, AMOLED and OLED displays, refresh rates and device performance.',
    icon: Cpu,
  },
];

const editorialStandards = [
  'Original work that has not been published elsewhere.',
  'A defined audience and a clear question or need the article will address.',
  'One focused topic with related search terms used naturally, not repeated for ranking.',
  'A distinct, useful angle rather than a generic rewrite of product specifications.',
  'Accurate claims supported by official documentation, testing or reliable sources.',
  'Real experience when claimed; do not invent anecdotes, testing or expertise.',
  'A conclusion that gives readers a practical takeaway or relevant next step.',
  'Clear disclosure of brand relationships, free samples, sponsorships or conflicts.',
  'Useful screenshots, charts or original images when they improve the article.',
  'No copied, spun, misleading, thin or mass-produced promotional content.',
  'No guaranteed publication, ranking, backlink, dofollow link or positive review.',
];

const faqItems = [
  {
    question: 'What technology topics can I pitch?',
    answer:
      'You can pitch original articles about smartphones, mobile specifications, phone comparisons, new mobile brands, eSIM, mobile networks, Android and iOS apps, accessories, camera sensors, wearables, gadgets, chipsets, displays, batteries and related consumer technology.',
  },
  {
    question: 'Can a mobile brand or technology company contact DeviceDecode?',
    answer:
      'Yes. New mobile brands, accessory manufacturers, eSIM providers, app developers, camera or sensor companies and other relevant technology businesses can email info@devicedecode.com about a product review, company introduction or editorial collaboration.',
  },
  {
    question: 'Does DeviceDecode guarantee backlinks?',
    answer:
      'No. Links are included only when they help readers and meet editorial standards. Promotional, paid or sponsored links may be removed or qualified appropriately. Publication does not guarantee a dofollow backlink.',
  },
  {
    question: 'Can I submit an AI-assisted article?',
    answer:
      'AI tools may assist research or editing, but the final submission must be accurate, original, carefully reviewed and provide genuine value or expertise. Unedited mass-generated content is not accepted.',
  },
  {
    question: 'Do you accept product reviews and app reviews?',
    answer:
      'Yes, when the writer has enough information or first-hand access to produce a useful and honest review. Brand representatives should email info@devicedecode.com before sending products or requesting coverage.',
  },
  {
    question: 'What happens after I submit a proposal?',
    answer:
      'The editorial team reviews the topic, relevance, originality and writing samples. If the proposal is suitable, DeviceDecode may create an author account and provide the next submission instructions. Publication remains subject to editorial review.',
  },
];

export const metadata = {
  title: 'Write for Us: Mobile & Tech Guest Posts | DeviceDecode',
  description:
    'Pitch an original mobile technology article for DeviceDecode. Explain the reader, core question, evidence and your distinct angle.',
  keywords: [
    'write for us technology',
    'technology guest post',
    'mobile technology articles',
    'smartphone guest post',
    'technology contributor',
  ],
  alternates: {
    canonical: PAGE_URL,
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    title: 'Write for Us: Mobile & Tech Guest Posts | DeviceDecode',
    description:
      'Pitch an original mobile technology article with a clear reader, question, evidence and point of view.',
    url: PAGE_URL,
    siteName: 'DeviceDecode',
    type: 'website',
    locale: 'en_US',
    images: [
      {
        url: `${SITE_URL}/og-write-for-us.png`,
        width: 1200,
        height: 630,
        alt: 'Write for DeviceDecode about mobile and consumer technology',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Write for Us: Mobile & Tech Guest Posts | DeviceDecode',
    description:
      'Pitch a useful, original mobile technology article for DeviceDecode readers.',
    images: [`${SITE_URL}/og-write-for-us.png`],
  },
};

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${PAGE_URL}#webpage`,
      url: PAGE_URL,
      name: 'Write for Us: Mobile & Tech Guest Posts | DeviceDecode',
      description:
        'Information for contributors pitching original mobile technology articles with a clear reader, question, evidence and useful angle.',
      isPartOf: {
        '@id': `${SITE_URL}/#website`,
      },
      about: {
        '@id': `${SITE_URL}/#organization`,
      },
      breadcrumb: {
        '@id': `${PAGE_URL}#breadcrumb`,
      },
      inLanguage: 'en',
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: 'DeviceDecode',
      publisher: {
        '@id': `${SITE_URL}/#organization`,
      },
    },
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: 'DeviceDecode',
      url: `${SITE_URL}/`,
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/logo.png`,
      },
      description:
        'DeviceDecode is an independent mobile specifications, smartphone comparison and consumer-technology review website.',
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'Editorial submissions and product review inquiries',
        email: EDITORIAL_EMAIL,
        url: PAGE_URL,
        availableLanguage: ['English'],
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${PAGE_URL}#breadcrumb`,
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: `${SITE_URL}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Write for Us',
          item: PAGE_URL,
        },
      ],
    },
  ],
};

export const dynamic = 'force-static';
export const revalidate = false;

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

export default function WriteForUsPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <main className="min-h-screen bg-slate-50">
        <section className="relative overflow-hidden bg-slate-950 text-white">
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(79,70,229,0.36),transparent_42%),radial-gradient(circle_at_bottom_right,rgba(14,165,233,0.2),transparent_38%)]"
          />

          <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-20 lg:px-8 lg:py-24">
            <div className="mx-auto max-w-4xl text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-indigo-300/30 bg-indigo-400/10 px-4 py-2 text-sm font-semibold text-indigo-100">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                Editorial contributors and technology experts
              </div>

              <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
                Write for DeviceDecode
              </h1>

              <p className="mx-auto mt-6 max-w-3xl text-lg leading-8 text-slate-300">
                Have an answer to a real mobile-technology question? Pitch an
                original article for readers researching smartphones,
                specifications, apps, accessories and related technology.
                Explain who it helps, what makes your angle useful and how your
                claims can be checked.
              </p>

              <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <a
                  href="#submit-proposal"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-500 px-6 py-3.5 font-semibold text-white shadow-lg transition hover:bg-indigo-400"
                >
                  Submit a guest-post proposal
                </a>

                <a
                  href={brandEmailHref}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-600 bg-white/5 px-6 py-3.5 font-semibold text-white transition hover:border-slate-400 hover:bg-white/10"
                >
                  <Mail className="h-5 w-5" aria-hidden="true" />
                  Company or brand inquiry
                </a>
              </div>
            </div>
          </div>
        </section>

        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto grid max-w-7xl gap-5 px-4 py-8 sm:px-6 md:grid-cols-2 lg:px-8">
            <article className="rounded-2xl border border-indigo-100 bg-indigo-50 p-6">
              <h2 className="text-xl font-bold text-indigo-950">
                Writers, reviewers and industry experts
              </h2>
              <p className="mt-3 leading-7 text-indigo-900">
                Use the proposal form for original tutorials, analysis, reviews,
                explainers, comparisons and technical guides that match
                DeviceDecode&apos;s mobile and consumer-tech focus.
              </p>
            </article>

            <article className="rounded-2xl border border-sky-100 bg-sky-50 p-6">
              <h2 className="text-xl font-bold text-sky-950">
                New mobile brands and technology companies
              </h2>
              <p className="mt-3 leading-7 text-sky-900">
                Mobile manufacturers, accessory brands, eSIM providers, app
                developers, camera or sensor companies and gadget makers can
                email{' '}
                <a
                  href={brandEmailHref}
                  className="font-bold underline underline-offset-2"
                >
                  {EDITORIAL_EMAIL}
                </a>{' '}
                about a company introduction, product review or collaboration.
              </p>
            </article>
          </div>
        </section>

        <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <SectionHeading
            eyebrow="Editorial coverage"
            title="Technology topics we welcome"
            description="Choose a focused subject that fits DeviceDecode’s established coverage of mobile specifications, comparisons, reviews, accessories and practical consumer technology."
          />

          <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {acceptedTopics.map((topic) => {
              const Icon = topic.icon;

              return (
                <article
                  key={topic.title}
                  className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="inline-flex rounded-xl bg-indigo-50 p-3 text-indigo-700">
                    <Icon className="h-7 w-7" aria-hidden="true" />
                  </div>

                  <h3 className="mt-5 text-xl font-bold text-slate-950">
                    {topic.title}
                  </h3>

                  <p className="mt-3 leading-7 text-slate-600">
                    {topic.description}
                  </p>
                </article>
              );
            })}
          </div>
        </section>

        <section className="bg-white">
          <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[0.8fr_1.2fr] lg:px-8 lg:py-20">
            <div>
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-indigo-700">
                Quality requirements
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-slate-950 md:text-4xl">
                What makes a strong submission?
              </h2>
              <p className="mt-5 leading-7 text-slate-600">
                Make the brief clear before drafting: identify the reader and
                their question, choose one main topic, explain your distinct
                angle, and show what evidence supports it. Use a focused
                keyword naturally, then give readers a useful takeaway rather
                than repeating phrases or making unsupported claims.
              </p>
            </div>

            <ul className="grid gap-4 sm:grid-cols-2">
              {editorialStandards.map((standard) => (
                <li
                  key={standard}
                  className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 flex-none text-emerald-600"
                    aria-hidden="true"
                  />
                  <span className="text-sm leading-6 text-slate-700">
                    {standard}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section
          id="submit-proposal"
          className="scroll-mt-24"
          aria-labelledby="proposal-heading"
        >
          <h2 id="proposal-heading" className="sr-only">
            Submit your guest-post proposal
          </h2>
          <WriteForUsClient />
        </section>

        <section className="bg-slate-950 text-white">
          <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr]">
              <div>
                <ShieldCheck
                  className="h-10 w-10 text-indigo-300"
                  aria-hidden="true"
                />
                <h2 className="mt-5 text-3xl font-bold tracking-tight">
                  Editorial and link policy
                </h2>
                <p className="mt-4 leading-8 text-slate-300">
                  DeviceDecode reviews every submission for relevance,
                  originality, accuracy and reader value. Publication, wording,
                  links, author access and promotion remain at editorial
                  discretion.
                </p>
              </div>

              <div className="space-y-4">
                {[
                  'We do not guarantee publication, traffic, rankings, positive reviews or dofollow backlinks.',
                  'Useful citations may be retained; promotional or irrelevant links may be edited or removed.',
                  'Paid placements and sponsored relationships must be disclosed and links may be qualified appropriately.',
                  'Articles must not misrepresent testing, ownership, product access, expertise or source material.',
                ].map((policy) => (
                  <div
                    key={policy}
                    className="rounded-xl border border-white/10 bg-white/[0.06] p-5 text-slate-200"
                  >
                    {policy}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
          <SectionHeading
            eyebrow="Questions"
            title="Contributor and company FAQs"
            description="Important information before submitting a guest-post proposal, product-review request or technology-company introduction."
          />

          <div className="mt-10 space-y-4">
            {faqItems.map((item) => (
              <details
                key={item.question}
                className="group rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
              >
                <summary className="cursor-pointer list-none pr-8 text-lg font-bold text-slate-950">
                  {item.question}
                </summary>
                <p className="mt-3 leading-7 text-slate-600">{item.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="px-4 pb-16 sm:px-6 lg:px-8 lg:pb-20">
          <div className="mx-auto max-w-5xl rounded-3xl bg-gradient-to-r from-indigo-700 to-blue-700 p-8 text-center text-white shadow-xl md:p-12">
            <Mail className="mx-auto h-10 w-10" aria-hidden="true" />
            <h2 className="mt-5 text-3xl font-bold">
              Represent a mobile or technology company?
            </h2>
            <p className="mx-auto mt-4 max-w-3xl leading-7 text-indigo-100">
              New mobile brands, eSIM companies, app developers, accessory
              manufacturers, camera and sensor businesses, wearable brands and
              gadget companies can introduce their product or service directly.
            </p>
            <a
              href={brandEmailHref}
              className="mt-7 inline-flex items-center justify-center rounded-xl bg-white px-6 py-3.5 font-bold text-indigo-800 transition hover:bg-indigo-50"
            >
              Email {EDITORIAL_EMAIL}
            </a>

            <div className="mt-5 flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-indigo-100">
              <Link href="/submit-product-for-review" className="underline">
                Product-review information
              </Link>
              <Link href="/mobiles" className="underline">
                Mobile specifications
              </Link>
              <Link href="/compare/mobiles" className="underline">
                Phone comparisons
              </Link>
              <Link href="/gadgets" className="underline">
                Gadget coverage
              </Link>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
