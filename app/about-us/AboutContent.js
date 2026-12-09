import Link from 'next/link';
import { ArrowRight, BookOpen, CheckCircle, Scale, Smartphone } from 'lucide-react';

const waysToExplore = [
  {
    icon: Smartphone,
    title: 'Browse mobile specifications',
    description:
      'Look up listed phones and review the specifications available for each device.',
    href: '/mobiles',
    link: 'Browse mobile phones',
  },
  {
    icon: Scale,
    title: 'Compare phones side by side',
    description:
      'Compare up to five listed phones across details such as size, display, camera and battery.',
    href: '/compare/mobiles',
    link: 'Compare mobile phones',
  },
  {
    icon: BookOpen,
    title: 'Read mobile technology articles',
    description:
      'Explore articles about mobile devices and related technology for more context while researching.',
    href: '/articles',
    link: 'Read the latest articles',
  },
];

const researchSteps = [
  {
    title: 'Start with what matters to you',
    description:
      'Think about how you use a phone: its size and weight, display, camera, battery or other specifications.',
  },
  {
    title: 'Compare a shortlist',
    description:
      'Choose up to five phones in the comparison tool and review their available specifications side by side.',
  },
  {
    title: 'Check the details before buying',
    description:
      'Use device pages and articles for research, then confirm current price, availability and regional variants with the seller or manufacturer.',
  },
];

export default function AboutContent() {
  return (
    <main className="min-h-screen bg-white">
      <section className="bg-gradient-to-br from-blue-600 to-blue-800 py-16 pt-20">
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-4xl text-center">
            <h1 className="mb-6 text-4xl font-bold text-white md:text-5xl">
              About DeviceDecode
            </h1>
            <p className="mb-4 text-xl leading-relaxed text-white/95">
              A long specification list does not always make it easier to
              choose a phone. DeviceDecode brings mobile specifications,
              side-by-side comparisons and technology articles together so you
              can research the details that matter to you.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
              <Link
                href="/compare/mobiles"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-white px-5 py-3 font-semibold text-blue-800 transition hover:bg-blue-50"
              >
                Compare mobile phones
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/mobiles"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-white/60 px-5 py-3 font-semibold text-white transition hover:bg-white/10"
              >
                Browse specifications
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-gray-50 py-14">
        <div className="container mx-auto px-4">
          <div className="mx-auto mb-8 max-w-3xl text-center">
            <h2 className="text-3xl font-bold text-gray-900">
              What you can do on DeviceDecode
            </h2>
            <p className="mt-3 leading-7 text-gray-600">
              Use the site to research phones, compare their listed details and
              find related mobile technology articles.
            </p>
          </div>
          <div className="mx-auto grid max-w-6xl gap-6 md:grid-cols-3">
            {waysToExplore.map((item) => {
              const Icon = item.icon;

              return (
                <article
                  key={item.title}
                  className="flex flex-col rounded-xl border border-gray-200 bg-white p-6 shadow-sm"
                >
                  <Icon
                    className="mb-4 h-9 w-9 text-blue-600"
                    aria-hidden="true"
                  />
                  <h3 className="text-xl font-bold text-gray-900">
                    {item.title}
                  </h3>
                  <p className="mt-3 flex-1 leading-7 text-gray-600">
                    {item.description}
                  </p>
                  <Link
                    href={item.href}
                    className="mt-5 inline-flex items-center gap-2 font-semibold text-blue-700 hover:text-blue-900"
                  >
                    {item.link}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="py-14">
        <div className="container mx-auto px-4">
          <div className="mx-auto max-w-4xl">
            <h2 className="text-center text-3xl font-bold text-gray-900">
              A practical way to research your next phone
            </h2>
            <p className="mt-4 text-center leading-7 text-gray-600">
              The right choice depends on your priorities, not on one
              specification or a single headline feature. Use these steps to
              make your comparison more useful.
            </p>
            <ol className="mt-8 grid gap-5 md:grid-cols-3">
              {researchSteps.map((step, index) => (
                <li
                  key={step.title}
                  className="rounded-xl border border-gray-200 p-6"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 font-bold text-blue-800">
                    {index + 1}
                  </span>
                  <h3 className="mt-4 text-lg font-bold text-gray-900">
                    {step.title}
                  </h3>
                  <p className="mt-2 leading-7 text-gray-600">
                    {step.description}
                  </p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section className="bg-blue-50 py-14">
        <div className="container mx-auto px-4 text-center">
          <CheckCircle
            className="mx-auto h-10 w-10 text-blue-700"
            aria-hidden="true"
          />
          <h2 className="mt-4 text-3xl font-bold text-gray-900">
            Start with the phones you are considering
          </h2>
          <p className="mx-auto mt-3 max-w-2xl leading-7 text-gray-700">
            Browse mobile specifications or compare a shortlist side by side.
            Device details, prices and availability can vary by model and
            region, so confirm purchase information with the seller or
            manufacturer.
          </p>
          <Link
            href="/compare/mobiles"
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white transition hover:bg-blue-800"
          >
            Compare mobile phones
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </main>
  );
}
