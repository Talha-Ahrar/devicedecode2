'use client';
import { Heart, CoffeeIcon, Gift, ThumbsUp, Globe, Award } from 'lucide-react';
import { useState } from 'react';

export default function SupportDonationPage() {
  // Using internal state for the sidebar instead of props
  const [isSidebarOpen] = useState(false);
  const [selectedAmount, setSelectedAmount] = useState(null);
  const [customAmount, setCustomAmount] = useState('');

  const donationOptions = [
    { amount: 1, icon: CoffeeIcon, label: 'Buy a Coffee', description: 'Support our daily caffeine needs' },
    { amount: 3, icon: Gift, label: 'Small Boost', description: 'Help us improve our resources' },
    { amount: 5, icon: Award, label: 'Tech Inspiration', description: 'Fuel our review efforts' },
    { amount: 10, icon: Globe, label: 'Expand Reach', description: 'Support broader tech coverage' }
  ];

  const handleDonation = () => {
    // Placeholder for donation logic
    const finalAmount = selectedAmount || (customAmount ? parseFloat(customAmount) : null);
    
    if (!finalAmount || finalAmount < 1) {
      alert('Please select or enter a valid donation amount');
      return;
    }

    // Here you would integrate with your payment processor
    alert(`Thank you for your support of $${finalAmount}!`);
  };

  return (
    <div className={`bg-gray-50 min-h-screen transition-all duration-300 ${isSidebarOpen ? 'ml-0 md:ml-56' : 'ml-0'}`}>
      {/* Hero Section */}
      <section className="relative h-96 bg-gradient-to-r from-blue-900 to-indigo-900">
        <div className="absolute inset-0">
          <div className="h-full flex items-center justify-center px-4">
            <div className="text-center max-w-4xl">
              <h1 className="text-4xl md:text-5xl font-bold text-white mb-6">
                Support Decode Device
              </h1>
              <p className="text-xl text-white/90 mb-8">
                Help us continue providing high-quality tech reviews and insights
              </p>
              <div className="flex items-center justify-center space-x-4">
                <Heart className="w-12 h-12 text-red-400" />
                <span className="text-white text-lg">Every Contribution Matters</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Donation Options Section */}
      <section className="py-16 bg-white">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">Support Our Mission</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
            {donationOptions.map((option, index) => (
              <div 
                key={index} 
                onClick={() => setSelectedAmount(option.amount)}
                className={`
                  bg-white rounded-xl shadow-lg p-6 cursor-pointer transition-all duration-300
                  ${selectedAmount === option.amount 
                    ? 'border-2 border-blue-500 ring-2 ring-blue-200' 
                    : 'hover:shadow-xl'}
                `}
              >
                <div className="flex items-center mb-4">
                  <option.icon className={`w-12 h-12 mr-4 ${selectedAmount === option.amount ? 'text-blue-600' : 'text-gray-600'}`} />
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">${option.amount}</h3>
                    <p className="text-sm text-gray-600">{option.label}</p>
                  </div>
                </div>
                <p className="text-gray-500 text-sm">{option.description}</p>
              </div>
            ))}
          </div>

          {/* Custom Amount Input */}
          <div className="bg-blue-50 rounded-xl p-6 mt-6">
            <div className="flex items-center mb-4">
              <ThumbsUp className="w-8 h-8 mr-4 text-blue-600" />
              <h3 className="text-xl font-bold text-gray-900">Custom Amount</h3>
            </div>
            <div className="flex items-center">
              <span className="mr-2 text-gray-600">$</span>
              <input 
                type="number" 
                value={customAmount}
                onChange={(e) => {
                  setSelectedAmount(null);
                  setCustomAmount(e.target.value);
                }}
                placeholder="Enter your amount" 
                min="1"
                step="0.50"
                className="flex-grow p-2 border rounded-md focus:ring-2 focus:ring-blue-300"
              />
            </div>
          </div>

          {/* Donation Button */}
          <div className="text-center mt-8">
            <button 
              onClick={handleDonation}
              className="px-10 py-3 bg-blue-600 text-white rounded-full text-lg font-semibold 
                         hover:bg-blue-700 transition-colors duration-300 
                         flex items-center justify-center mx-auto space-x-2"
            >
              <Heart className="w-6 h-6 mr-2" />
              Support Decode Device
            </button>
          </div>
        </div>
      </section>

      {/* Impact Section */}
      <section className="py-16 bg-gray-100">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">How Your Support Helps</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              {
                icon: CoffeeIcon,
                title: 'Research Fuel',
                description: 'Supports our team\'s continuous learning and device testing'
              },
              {
                icon: Globe,
                title: 'Content Creation',
                description: 'Enables in-depth reviews and comprehensive tech insights'
              },
              {
                icon: Award,
                title: 'Platform Improvement',
                description: 'Helps us enhance our website and user experience'
              }
            ].map((item, index) => (
              <div key={index} className="bg-white p-6 rounded-xl shadow-md">
                <item.icon className="w-12 h-12 text-blue-600 mx-auto mb-4" />
                <h3 className="text-xl font-bold mb-2">{item.title}</h3>
                <p className="text-gray-600">{item.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final Call to Action */}
      <section className="py-16 bg-blue-900 text-white">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-3xl font-bold mb-6">Every Contribution Counts</h2>
          <p className="text-xl text-blue-100 mb-8">
            Your support, no matter how small, helps us continue providing honest, 
            comprehensive tech reviews and insights.
          </p>
          <p className="text-sm text-blue-200 italic mb-6">
            * Decode Device is committed to transparency. All contributions support 
            our independent review process.
          </p>
        </div>
      </section>
    </div>
  );
}