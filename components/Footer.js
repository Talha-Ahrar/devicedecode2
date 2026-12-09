'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { 
  Check, 
  Loader2, 
  ArrowRight, 
  Facebook, 
  Instagram, 
  Youtube,
  Send,
  Mail,
  MapPin,
  Phone
} from 'lucide-react';
import toast from 'react-hot-toast';

// --- SUB-COMPONENT: Newsletter (Themed to Navbar) ---

function SubscribeSection() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [botField, setBotField] = useState('');

  const allCategories = ['News', 'Articles', 'Gadgets', 'Mobiles'];

  const handleCategoryChange = (category) => {
    if (category === 'All') {
      setSelectedCategories(selectedCategories.length === allCategories.length ? [] : allCategories);
    } else {
      setSelectedCategories(prev => 
        prev.includes(category) ? prev.filter(c => c !== category) : [...prev, category]
      );
    }
  };

  const handleSubscribe = async (e) => {
    e.preventDefault();
    if (botField) return;
    if (!acceptedTerms) return toast.error('Please accept the Terms');
    if (selectedCategories.length === 0) return toast.error('Select at least one topic');

    setLoading(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 1500));
      toast.success('Subscribed successfully!');
      setName(''); setEmail(''); setSelectedCategories([]); setAcceptedTerms(false);
    } catch (error) {
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="w-full bg-gradient-to-r from-indigo-700 to-indigo-900 border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 py-12 sm:py-16">
        <div className="flex flex-col lg:flex-row gap-10 lg:gap-16 items-center">
          
          {/* Header */}
          <div className="lg:w-1/3 text-center lg:text-left">
            <div className="flex items-center justify-center lg:justify-start gap-3 mb-4">
              <div className="p-2 bg-white/20 backdrop-blur-md rounded-xl shadow-lg">
                <Send className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-2xl font-bold text-white tracking-tight">Weekly Tech Digest</h3>
            </div>
            <p className="text-white/80 leading-relaxed text-base">
              Get the latest mobile breakthroughs and exclusive reviews delivered to your inbox.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubscribe} className="lg:w-2/3 w-full space-y-6 bg-white/10 p-6 sm:p-8 rounded-3xl backdrop-blur-sm border border-white/10 shadow-2xl">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                placeholder="Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder:text-white/60 focus:bg-white/20 focus:border-white outline-none transition-all"
              />
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full bg-white/10 border border-white/20 rounded-xl px-4 py-3 text-white placeholder:text-white/60 focus:bg-white/20 focus:border-white outline-none transition-all"
              />
              <input type="text" value={botField} onChange={(e) => setBotField(e.target.value)} className="hidden" tabIndex={-1} />
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="flex flex-wrap gap-2 items-center justify-center sm:justify-start">
                <span className="text-[10px] font-bold text-indigo-200 uppercase tracking-widest mr-2">Topics:</span>
                <button
                  type="button"
                  onClick={() => handleCategoryChange('All')}
                  className={`px-3 py-1 rounded-full text-[10px] font-bold border transition-all ${
                    selectedCategories.length === allCategories.length ? 'bg-white text-indigo-700' : 'border-white/20 text-white'
                  }`}
                >
                  ALL
                </button>
                {allCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCategoryChange(cat)}
                    className={`px-3 py-1 rounded-full text-[10px] font-bold border transition-all ${
                      selectedCategories.includes(cat) ? 'bg-indigo-500 border-indigo-400 text-white' : 'border-white/20 text-white'
                    }`}
                  >
                    {cat.toUpperCase()}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto px-10 py-3 bg-white text-indigo-700 hover:bg-indigo-50 rounded-xl transition-all font-bold text-sm flex items-center justify-center gap-2 shadow-xl disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Subscribe <ArrowRight className="w-4 h-4" /></>}
              </button>
            </div>

            <label className="flex items-center justify-center sm:justify-start gap-3 cursor-pointer group w-full sm:w-fit">
              <div className={`w-5 h-5 border rounded-md flex items-center justify-center transition-all ${
                acceptedTerms ? 'bg-white border-white' : 'border-white/30 bg-transparent'
              }`}>
                {acceptedTerms && <Check className="w-3.5 h-3.5 text-indigo-600" strokeWidth={4} />}
              </div>
              <input type="checkbox" checked={acceptedTerms} onChange={(e) => setAcceptedTerms(e.target.checked)} className="sr-only" />
              <span className="text-xs text-indigo-100 group-hover:text-white transition-colors">
                I agree to the privacy policy and terms.
              </span>
            </label>
          </form>
        </div>
      </div>
    </section>
  );
}

// --- MAIN FOOTER ---

export default function Footer() {
  const navLinks = [
    { name: 'Home', href: '/' },
    { name: 'Mobiles', href: '/mobiles' },
    { name: 'Compare', href: '/compare/mobiles' },
    { name: 'News', href: '/news' },
    { name: 'Articles', href: '/articles' },
    { name: 'Gadgets', href: '/gadgets' },
    { name: 'About', href: '/about-us' },
    { name: 'Contact', href: '/contact-us' },
  




{ name: 'Submit Product for Review', href: '/submit-product-for-review' },

    { name: 'Write for us', href: '/write-for-us' }




  ];

  const socialLinks = [
    { name: 'Facebook', href: 'https://web.facebook.com/devicedecode', icon: Facebook },
    { name: 'Instagram', href: 'https://www.instagram.com/device_decode', icon: Instagram },
    { name: 'YouTube', href: 'https://www.youtube.com/@device_decode', icon: Youtube },
    { name: 'X', href: 'https://x.com/devicedecode', icon: () => (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
      </svg>
    )},
  ];

  return (
    <footer className="w-full bg-white text-gray-900" role="contentinfo">
      <SubscribeSection />

      {/* Main Footer Content */}
      <div className="max-w-7xl mx-auto px-4 py-16 sm:py-20">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 mb-12">
          
          {/* Column 1: Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-gradient-to-r from-indigo-600 to-indigo-800 rounded-xl flex items-center justify-center shadow-lg">
                <Image src="/3.png" alt="DeviceDecode" width={32} height={32} className="w-8 h-8" priority />
              </div>
              <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-indigo-800">
                DeviceDecode
              </span>
            </div>
            <p className="text-sm text-gray-600 leading-relaxed">
              Your ultimate source for smartphone comparisons, professional reviews, and breaking tech news.
            </p>
            <div className="flex gap-3 pt-2">
              <a href="https://web.facebook.com/devicedecode" target="_blank" rel="noopener" title="Facebook" 
                className="p-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-indigo-600 hover:text-white transition-all">
                <Facebook className="w-5 h-5" />
              </a>
              <a href="https://www.instagram.com/device_decode" target="_blank" rel="noopener" title="Instagram"
                className="p-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-indigo-600 hover:text-white transition-all">
                <Instagram className="w-5 h-5" />
              </a>
              <a href="https://www.youtube.com/@device_decode" target="_blank" rel="noopener" title="YouTube"
                className="p-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-indigo-600 hover:text-white transition-all">
                <Youtube className="w-5 h-5" />
              </a>
              <a href="https://x.com/devicedecode" target="_blank" rel="noopener" title="X/Twitter"
                className="p-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-indigo-600 hover:text-white transition-all">
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/>
                </svg>
              </a>
            </div>
          </div>

          {/* Column 2: Categories */}
          <div>
            <h3 className="font-bold text-gray-900 mb-4 text-sm uppercase tracking-wider">Categories</h3>
            <nav className="space-y-2">
              <Link href="/mobiles" className="block text-sm text-gray-600 hover:text-indigo-600 transition-colors">Mobiles</Link>
              <Link href="/gadgets" className="block text-sm text-gray-600 hover:text-indigo-600 transition-colors">Gadgets</Link>
              <Link href="/news" className="block text-sm text-gray-600 hover:text-indigo-600 transition-colors">News</Link>
              <Link href="/articles" className="block text-sm text-gray-600 hover:text-indigo-600 transition-colors">Articles</Link>
              <Link href="/compare/mobiles" className="block text-sm text-gray-600 hover:text-indigo-600 transition-colors">Compare</Link>
              <Link href="/benchmark" className="block text-sm text-gray-600 hover:text-indigo-600 transition-colors">Benchmark</Link>
            </nav>
          </div>

          {/* Column 3: Company */}
          <div>
            <h3 className="font-bold text-gray-900 mb-4 text-sm uppercase tracking-wider">Company</h3>
            <nav className="space-y-2">
              <Link href="/about-us" className="block text-sm text-gray-600 hover:text-indigo-600 transition-colors">About Us</Link>
              <Link href="/contact-us" className="block text-sm text-gray-600 hover:text-indigo-600 transition-colors">Contact</Link>
              <Link href="/write-for-us" className="block text-sm text-gray-600 hover:text-indigo-600 transition-colors">Write for Us</Link>
              <Link href="/terms-conditions" className="block text-sm text-gray-600 hover:text-indigo-600 transition-colors">Terms</Link>

              <Link href="/privacy-policy" className="block text-sm text-gray-600 hover:text-indigo-600 transition-colors">Privacy</Link>
              <Link href="/submit-product-for-review" className="block text-sm text-gray-600 hover:text-indigo-600 transition-colors">Submit Product for Review</Link>
            </nav>
          </div>

          {/* Column 4: Resources */}
          <div>
            <h3 className="font-bold text-gray-900 mb-4 text-sm uppercase tracking-wider">Resources</h3>
            <nav className="space-y-2">
              <Link href="/cookie-policy" className="block text-sm text-gray-600 hover:text-indigo-600 transition-colors">Cookies</Link>
              <Link href="/data-disclaimer" className="block text-sm text-gray-600 hover:text-indigo-600 transition-colors">Disclaimer</Link>
              <a href="/sitemap.xml" className="block text-sm text-gray-600 hover:text-indigo-600 transition-colors">Sitemap</a>
              <a href="/rss" className="block text-sm text-gray-600 hover:text-indigo-600 transition-colors">RSS Feed</a>
            </nav>
          </div>

          {/* Column 5: Contact */}
          <div>
            <h3 className="font-bold text-gray-900 mb-4 text-sm uppercase tracking-wider">Contact</h3>
            <div className="space-y-3">
              <a href="mailto:info@devicedecode.com" className="flex items-center gap-2 text-sm text-gray-600 hover:text-indigo-600 transition-colors group">
                <Mail className="w-4 h-4 group-hover:scale-110 transition-transform" />
                <span>info@devicedecode.com</span>
              </a>
              <div className="flex items-start gap-2 text-sm text-gray-600">
                <MapPin className="w-4 h-4 mt-0.5 flex-shrink-0" />
                <span>Available Worldwide</span>
              </div>
            </div>
          </div>
        </div>

        {/* Divider */}
        <div className="border-t border-gray-200 my-8"></div>

        {/* Footer Bottom */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="text-sm text-gray-600">
            <p>&copy; {new Date().getFullYear()} DeviceDecode. All rights reserved.</p>
          </div>
          <p className="text-xs text-gray-500">
            Specifications subject to change. Please verify with manufacturers.
          </p>
        </div>
      </div>

      {/* Schema.org Markup */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "Organization",
        "name": "DeviceDecode",
        "url": "https://devicedecode.com",
        "logo": "https://devicedecode.com/3.png",
        "description": "Your ultimate source for smartphone comparisons, professional reviews, and breaking tech news",
        "sameAs": [
          "https://web.facebook.com/devicedecode",
          "https://www.instagram.com/device_decode",
          "https://www.youtube.com/@device_decode",
          "https://x.com/devicedecode"
        ],
        "contactPoint": {
          "@type": "ContactPoint",
          "contactType": "Customer Support",
          "email": "info@devicedecode.com"
        }
      }) }} />
    </footer>
  );
}
