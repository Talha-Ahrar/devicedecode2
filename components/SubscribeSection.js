'use client';

import { useState } from 'react';
import { Mail, Check, Loader2, ArrowRight } from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';

export default function SubscribeSection() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  
  // Categories State
  const [selectedCategories, setSelectedCategories] = useState([]);
  const allCategories = ['News', 'Articles', 'Gadgets', 'Mobiles'];
  
  // Validation State
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [botField, setBotField] = useState('');

  const handleCategoryChange = (category) => {
    if (category === 'All') {
      if (selectedCategories.length === allCategories.length) {
        setSelectedCategories([]);
      } else {
        setSelectedCategories(allCategories);
      }
    } else {
      if (selectedCategories.includes(category)) {
        setSelectedCategories(prev => prev.filter(c => c !== category));
      } else {
        setSelectedCategories(prev => [...prev, category]);
      }
    }
  };

  const handleSubscribe = async (e) => {
    e.preventDefault();

    if (botField) return; // Honeypot catch

    if (!acceptedTerms) {
      toast.error('Please accept the Terms');
      return;
    }
    if (selectedCategories.length === 0) {
      toast.error('Select at least one topic');
      return;
    }

    setLoading(true);

    try {
      const visitorCountry = typeof window !== 'undefined' ? localStorage.getItem('visitorCountry') || 'Unknown' : 'Unknown';

      // Simulation of API call
      // Replace with your actual fetch: await fetch('/ClientApi/subscribe', ...)
      await new Promise(resolve => setTimeout(resolve, 1000)); 

      toast.success('Subscribed successfully!');
      
      // Reset form
      setName('');
      setEmail('');
      setSelectedCategories([]);
      setAcceptedTerms(false);

    } catch (error) {
      console.error('Subscription error:', error);
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full bg-slate-900/50 border-t border-white/10">
      <Toaster position="bottom-right" />
      
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row lg:items-start gap-8">
          
          {/* Header Section - Left Side */}
          <div className="lg:w-1/3 space-y-2">
            <div className="flex items-center gap-2 text-white font-semibold text-lg">
              <div className="p-1.5 bg-indigo-600 rounded-lg">
                <Mail className="w-4 h-4 text-white" />
              </div>
              <h3>Newsletter</h3>
            </div>
            <p className="text-sm text-slate-400 max-w-sm">
              Get the latest mobile specs, reviews, and tech news delivered to your inbox. No spam, unsubscribe anytime.
            </p>
          </div>

          {/* Form Section - Right Side */}
          <form onSubmit={handleSubscribe} className="lg:w-2/3 flex flex-col gap-4">
            
            {/* Top Row: Inputs */}
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                placeholder="Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                disabled={loading}
                className="flex-1 bg-slate-950/50 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all"
              />
              <input
                type="email"
                placeholder="Email address"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
                className="flex-1 bg-slate-950/50 border border-white/10 rounded-lg px-3 py-2.5 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all"
              />
              
              {/* Honeypot */}
              <input 
                type="text" 
                value={botField} 
                onChange={(e) => setBotField(e.target.value)} 
                className="hidden" 
                tabIndex={-1} 
                autoComplete="off" 
              />
            </div>

            {/* Middle Row: Categories & Submit */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              
              {/* Compact Categories */}
              <div className="flex flex-wrap gap-1.5">
                <span className="text-xs text-slate-500 mr-1 py-1">Interests:</span>
                <button
                  type="button"
                  onClick={() => handleCategoryChange('All')}
                  className={`px-2 py-0.5 rounded text-[10px] font-medium border transition-colors ${
                    selectedCategories.length === allCategories.length
                      ? 'bg-indigo-600/20 border-indigo-500/50 text-indigo-200'
                      : 'border-white/10 text-slate-400 hover:border-white/20'
                  }`}
                >
                  All
                </button>
                {allCategories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => handleCategoryChange(cat)}
                    className={`px-2 py-0.5 rounded text-[10px] font-medium border transition-colors ${
                      selectedCategories.includes(cat)
                        ? 'bg-indigo-600 border-indigo-500 text-white'
                        : 'border-white/10 text-slate-400 hover:border-white/20'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full sm:w-auto px-5 py-2 bg-white text-slate-900 rounded-lg hover:bg-indigo-50 transition-colors font-semibold text-xs flex items-center justify-center gap-2 disabled:opacity-70 whitespace-nowrap"
              >
                {loading ? <Loader2 className="w-3 h-3 animate-spin" /> : <>Subscribe <ArrowRight className="w-3 h-3" /></>}
              </button>
            </div>

            {/* Bottom Row: Terms */}
            <label className="flex items-center gap-2 cursor-pointer group w-fit">
              <div className={`w-3.5 h-3.5 border rounded flex items-center justify-center transition-colors ${
                acceptedTerms ? 'bg-green-500 border-green-500' : 'border-slate-600 bg-transparent group-hover:border-slate-500'
              }`}>
                {acceptedTerms && <Check className="w-2.5 h-2.5 text-white" />}
              </div>
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="sr-only"
              />
              <span className="text-[10px] text-slate-500 group-hover:text-slate-400 transition-colors">
                I agree to the Terms and Conditions
              </span>
            </label>

          </form>
        </div>
      </div>
    </div>
  );
}
