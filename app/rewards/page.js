'use client';

import { useState, useEffect } from 'react';
import { CheckCircle, AlertCircle, Gift, Trophy, Star, MapPin, User, Mail, Award, Calendar, Users, Phone, Sparkles, Smartphone, Globe, Loader2 } from 'lucide-react';
import Link from 'next/link';

export default function ReviewProofSubmission() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    address: '',
    mobileModel: '',
    referralCode: ''
  });
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');
  const [winners, setWinners] = useState([]);
  const [userReferralCode, setUserReferralCode] = useState('');

  // Country restriction state
  const [countryCheck, setCountryCheck] = useState({
    loading: true,
    allowed: false,
    country: ''
  });

  // Check if user is from Pakistan
  useEffect(() => {
    const checkCountry = async () => {
      try {
        const response = await fetch('/api/country');
        const data = await response.json();
        const userCountry = (data.countryCode || data.country || '').toUpperCase();
        const isPakistan = userCountry === 'PK' || userCountry === 'PAKISTAN';

        setCountryCheck({
          loading: false,
          allowed: isPakistan,
          country: userCountry
        });

        // Only fetch winners if user is from Pakistan
        if (isPakistan) {
          fetchWinners();
        }
      } catch {
        console.error('Failed to check country');
        setCountryCheck({
          loading: false,
          allowed: false,
          country: ''
        });
      }
    };

    checkCountry();
  }, []);

  const fetchWinners = async () => {
    try {
      const response = await fetch('/api/review-proofs?action=winners');
      const data = await response.json();
      if (response.ok) {
        setWinners(data.winners || []);
      }
    } catch {
      console.error('Failed to fetch winners');
    }
  };

  const handleSubmit = async () => {
    // Validation: Removed screenshot check
    if (!formData.name || !formData.email || !formData.phone || !formData.address || !formData.mobileModel) {
      setError('Please fill all required fields');
      return;
    }

    if (!formData.email.includes('@')) {
      setError('Please enter a valid email');
      return;
    }

    if (formData.name.trim().length < 3) {
      setError('Please enter your full name');
      return;
    }

    const phoneRegex = /^[0-9]{10,15}$/;
    if (!phoneRegex.test(formData.phone.replace(/[\s\-\(\)]/g, ''))) {
      setError('Please enter a valid phone number (10-15 digits)');
      return;
    }

    if (formData.address.trim().length < 10) {
      setError('Please enter your complete address');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Removed FileReader logic, sending data directly
      const response = await fetch('/api/review-proofs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'submit',
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          address: formData.address,
          mobileModel: formData.mobileModel,
          referralCode: formData.referralCode
        })
      });

      const data = await response.json();
      
      if (response.ok) {
        setSubmitted(true);
        setUserReferralCode(data.userReferralCode);
        setFormData({ name: '', email: '', phone: '', address: '', mobileModel: '', referralCode: '' });
        fetchWinners();
      } else {
        setError(data.error || 'Submission failed');
      }
      setLoading(false);
    } catch (err) {
      setError('Failed to submit entry. Please try again.');
      setLoading(false);
    }
  };

  const copyReferralCode = () => {
    navigator.clipboard.writeText(userReferralCode);
    alert('Referral code copied!');
  };

  // Loading state while checking country
  if (countryCheck.loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-800 mb-2">Checking availability...</h2>
          <p className="text-gray-500 text-sm">Please wait while we verify your region.</p>
        </div>
      </div>
    );
  }

  // Not available in user's region (Pakistan only)
  if (!countryCheck.allowed) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-lg w-full text-center">
          <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <Globe className="w-10 h-10 text-orange-500" />
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-4">Not Available in Your Region</h2>
          <p className="text-gray-600 mb-6">
            The DeviceDecode Rewards Program is currently only available in <span className="font-semibold text-green-600">Pakistan</span>.
          </p>
          <p className="text-sm text-gray-500 mb-8">
            We are working to expand our rewards program to more regions soon. In the meantime, you can still explore our mobile specifications and write reviews!
          </p>
          <div className="space-y-3">
            <Link
              href="/mobiles"
              className="block w-full py-3 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:from-blue-700 hover:to-indigo-700 font-semibold transition-all"
            >
              Explore Mobile Phones
            </Link>
            <Link
              href="/"
              className="block w-full py-3 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 font-medium transition-all"
            >
              Go to Homepage
            </Link>
          </div>
          <p className="text-xs text-gray-400 mt-6">
            🇵🇰 This program is exclusively for users in Pakistan
          </p>
        </div>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-indigo-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl shadow-2xl p-8 max-w-lg w-full animate-fadeIn">
          <div className="text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 shadow-inner">
              <CheckCircle className="w-12 h-12 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-800 mb-4">Entry Submitted Successfully!</h2>
            <p className="text-gray-600 mb-6">
              Thank you for submitting your details. We will contact you via email if you win.
            </p>
          </div>

          <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-xl p-6 mb-6">
            <div className="flex items-center justify-center mb-3">
              <Users className="w-6 h-6 text-blue-600 mr-2" />
              <h3 className="text-lg font-bold text-gray-800">Your Referral Code</h3>
            </div>
            <div className="bg-white rounded-lg p-4 text-center mb-3 border border-blue-100 shadow-sm">
              <p className="text-2xl font-bold text-blue-600 tracking-wider font-mono">{userReferralCode}</p>
            </div>
            <button
              onClick={copyReferralCode}
              className="w-full py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium transition-colors"
            >
              Copy Referral Code
            </button>
            <p className="text-xs text-gray-600 mt-3 text-center">
              📢 Share this code with friends! Both you and your friend get bonus entries.
            </p>
          </div>

          <button
            onClick={() => setSubmitted(false)}
            className="w-full py-3 bg-white border-2 border-blue-600 text-blue-600 rounded-lg hover:bg-blue-50 font-medium transition-colors"
          >
            Submit Another Entry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50 py-20 px-4 font-sans">
      <div className="max-w-7xl mx-auto">
        
        {/* Hero Section */}
        <div className=" text-center mb-12">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-2xl mb-6 shadow-xl rotate-3 hover:rotate-0 transition-transform duration-300">
            <Trophy className="w-10 h-10 text-white" />
          </div>
          <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-4 tracking-tight">
            Write Reviews & <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">Win Prizes!</span>
          </h1>
          <p className="text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
            Share your honest mobile phone experience on DeviceDecode and stand a chance to win exciting rewards every week.
          </p>
        </div>

        {/* Main Grid Layout */}
        <div className="grid lg:grid-cols-3 gap-8">
          
          {/* Left Column - Instructions & Form */}
          <div className="lg:col-span-2 space-y-8">

            {/* How It Works Cards */}
            <div className="grid md:grid-cols-3 gap-4">
               {[
                 { icon: Star, color: 'blue', title: '1. Write Review', desc: 'Post review on DeviceDecode' },
                 { icon: User, color: 'green', title: '2. Submit Info', desc: 'Fill form below' },
                 { icon: Trophy, color: 'purple', title: '3. Win Prize', desc: 'Winners every 7 days' }
               ].map((item, idx) => (
                 <div key={idx} className="bg-white rounded-xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow text-center">
                   <div className={`w-12 h-12 bg-${item.color}-100 rounded-full flex items-center justify-center mx-auto mb-3`}>
                     <item.icon className={`w-6 h-6 text-${item.color}-600`} />
                   </div>
                   <h3 className="font-bold text-gray-900">{item.title}</h3>
                   <p className="text-xs text-gray-500 mt-1">{item.desc}</p>
                 </div>
               ))}
            </div>

            {/* Submission Form */}
            <div className="bg-white rounded-2xl shadow-xl p-6 md:p-8 border border-gray-100">
              <div className="flex items-center mb-6 pb-4 border-b border-gray-100">
                <span className="bg-green-600 text-white w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold mr-3 shadow-lg shadow-green-200">✓</span>
                <h3 className="text-2xl font-bold text-gray-900">Submit Your Details</h3>
              </div>

              <div className="space-y-6">
                {error && (
                  <div className="bg-red-50 border-l-4 border-red-500 rounded-r-lg p-4 flex items-start animate-pulse">
                    <AlertCircle className="w-5 h-5 text-red-600 mr-2 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-red-800 font-medium">{error}</p>
                  </div>
                )}

                {/* Personal Information Group */}
                <div className="space-y-4">
                  <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Personal Information</h4>
                  <div className="grid md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">
                        <User className="w-4 h-4 inline mr-1 text-gray-400" /> Full Name *
                      </label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm outline-none"
                        placeholder="Enter your full name"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">
                        <Mail className="w-4 h-4 inline mr-1 text-gray-400" /> Email Address *
                      </label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm outline-none"
                        placeholder="your.email@example.com"
                      />
                    </div>
                  </div>

                  <div className="grid md:grid-cols-2 gap-5">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">
                        <Phone className="w-4 h-4 inline mr-1 text-gray-400" /> Phone Number *
                      </label>
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm outline-none"
                        placeholder="10-15 digits"
                      />
                    </div>
                     <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">
                        <Users className="w-4 h-4 inline mr-1 text-gray-400" /> Referral Code
                      </label>
                      <input
                        type="text"
                        value={formData.referralCode}
                        onChange={(e) => setFormData({ ...formData, referralCode: e.target.value.toUpperCase() })}
                        className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-green-500 transition-all text-sm outline-none placeholder-gray-400"
                        placeholder="Optional: Friend's code"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      <MapPin className="w-4 h-4 inline mr-1 text-gray-400" /> Complete Address *
                    </label>
                    <textarea
                      value={formData.address}
                      onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                      className="w-full px-4 py-2.5 bg-gray-50 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-sm outline-none"
                      placeholder="Street, City, State, Postal Code, Country"
                      rows="2"
                    />
                  </div>
                </div>

                <div className="border-t border-gray-100 my-6"></div>

                {/* Mobile Info Group */}
                <div className="space-y-4">
                  <h4 className="text-sm font-semibold text-gray-500 uppercase tracking-wider mb-2">Review Details</h4>
                  
                  {/* Mobile Model Name */}
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      <Smartphone className="w-4 h-4 inline mr-1 text-gray-400" /> Mobile Model Name *
                    </label>
                    <input
                      type="text"
                      value={formData.mobileModel}
                      onChange={(e) => setFormData({ ...formData, mobileModel: e.target.value })}
                      className="w-full px-4 py-3 bg-indigo-50 border-2 border-indigo-100 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-all text-sm font-medium outline-none text-indigo-900 placeholder-indigo-300"
                      placeholder="e.g. Samsung Galaxy S24 Ultra, iPhone 15 Pro"
                    />
                    <p className="text-xs text-gray-500 mt-1 ml-1">Please enter the exact model name of the phone you reviewed.</p>
                  </div>
                </div>

                <button
                  onClick={handleSubmit}
                  disabled={loading}
                  className="w-full py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:from-blue-700 hover:to-indigo-700 font-bold text-lg transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                >
                  {loading ? (
                    <>
                      <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Submitting...
                    </>
                  ) : (
                    <>
                      Submit Entry
                      <Sparkles className="w-5 h-5 ml-2 text-yellow-300" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Right Column - Winners List */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-xl border border-gray-100 sticky top-6 overflow-hidden">
              <div className="bg-gradient-to-r from-yellow-400 to-orange-500 p-6 text-white text-center">
                <Award className="w-10 h-10 mx-auto mb-2 opacity-90" />
                <h2 className="text-2xl font-bold">Hall of Winners</h2>
                <p className="text-white text-opacity-80 text-sm">Updated Weekly</p>
              </div>
              
              <div className="p-4">
                {winners.length > 0 ? (
                  <div className="space-y-3 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
                    {winners.map((winner, idx) => (
                      <div key={idx} className="group flex items-center p-3 rounded-xl bg-gray-50 hover:bg-blue-50 border border-gray-100 hover:border-blue-200 transition-all">
                        <div className="flex-shrink-0 w-10 h-10 flex items-center justify-center bg-white rounded-full shadow-sm mr-3 font-bold text-lg">
                          {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : <span className="text-gray-400 text-sm">#{idx + 1}</span>}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-gray-800 text-sm truncate">{winner.name}</p>
                          <p className="text-xs text-gray-500 flex items-center">
                             <Calendar className="w-3 h-3 mr-1" />
                             {new Date(winner.winnerAnnouncedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                    <Trophy className="w-12 h-12 text-gray-300 mx-auto mb-2" />
                    <p className="text-gray-500 text-sm font-medium">No winners yet</p>
                    <p className="text-xs text-gray-400">Be the first to win!</p>
                  </div>
                )}
              </div>
              
              {/* Referral Bonus Banner */}
              <div className="p-4 bg-green-50 border-t border-green-100">
                 <div className="flex items-center">
                    <Gift className="w-8 h-8 text-green-600 mr-3" />
                    <div>
                        <p className="text-sm font-bold text-gray-800">Refer & Earn</p>
                        <p className="text-xs text-gray-600">Get 2x entries per referral</p>
                    </div>
                 </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #cbd5e1;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #94a3b8;
        }
      `}</style>
    </div>
  );
}