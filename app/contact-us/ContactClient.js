// app/contact-us/ContactClient.js
'use client';

import { useState, useEffect, useRef } from 'react';
import { Send, CheckCircle, XCircle, Info } from 'lucide-react';
import { Toaster, toast } from 'react-hot-toast';
import { syncOfflineForms } from '@/utils/offlineSync';
import { getContactCaptchaToken } from '@/utils/contactRecaptcha';

export default function ContactClient() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');
  const [offlineForms, setOfflineForms] = useState(0);
  const syncing = useRef(false);

  // Setup offline form syncing and check for any saved forms
  useEffect(() => {
    // Check if there are any saved forms
    const savedForms = JSON.parse(localStorage.getItem('savedContactForms') || '[]');
    setOfflineForms(savedForms.length);
    
    // Setup event listener for online status changes
    const handleOnlineStatusChange = async () => {
      if (!navigator.onLine || syncing.current) return;
      syncing.current = true;
      try {
        const result = await syncOfflineForms();
        if (result) {
          setOfflineForms(result.remaining);
          if (result.submitted > 0) {
            toast.success(`${result.submitted} offline message(s) sent successfully!`);
          }
          if (result.remaining > 0) {
            toast.error('Saved messages could not be sent. Please reload the page to retry.');
          }
        }
      } catch (error) {
        console.error('Offline contact sync failed:', error);
        toast.error('Saved messages could not be sent. Please reload the page to retry.');
      } finally {
        syncing.current = false;
      }
    };
    
    window.addEventListener('online', handleOnlineStatusChange);
    handleOnlineStatusChange();
    
    return () => {
      window.removeEventListener('online', handleOnlineStatusChange);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSubmitStatus(null);
    
    // First, check if we're online
    if (!navigator.onLine) {
      // We're offline, save the form data to localStorage
      const savedForms = JSON.parse(localStorage.getItem('savedContactForms') || '[]');
      savedForms.push({
        ...formData,
        timestamp: new Date().toISOString(),
      });
      localStorage.setItem('savedContactForms', JSON.stringify(savedForms));
      
      setOfflineForms(savedForms.length);
      setSubmitStatus('offline-saved');
      setIsSubmitting(false);
      
      // Clear form after saving offline
      setFormData({
        name: '',
        email: '',
        subject: '',
        message: ''
      });
      
      toast.custom((t) => (
        <div className={`${t.visible ? 'animate-enter' : 'animate-leave'} max-w-md w-full bg-white shadow-lg rounded-lg pointer-events-auto flex ring-1 ring-black ring-opacity-5`}>
          <div className="flex-1 w-0 p-4">
            <div className="flex items-start">
              <div className="flex-shrink-0 pt-0.5">
                <Info className="h-10 w-10 text-blue-500" />
              </div>
              <div className="ml-3 flex-1">
                <p className="text-sm font-medium text-gray-900">Message Saved Offline</p>
                <p className="mt-1 text-sm text-gray-500">We&apos;ll send your message when you&apos;re back online.</p>
              </div>
            </div>
          </div>
          <div className="flex border-l border-gray-200">
            <button
              onClick={() => toast.dismiss(t.id)}
              className="w-full border border-transparent rounded-none rounded-r-lg p-4 flex items-center justify-center text-sm font-medium text-blue-600 hover:text-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Close
            </button>
          </div>
        </div>
      ), { duration: 5000 });
      return;
    }
    
    try {
      const captchaToken = await getContactCaptchaToken();
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ...formData, captchaToken }),
      });
      
      const data = await response.json();
      
      if (!response.ok) {
        // Check if this is the specific error about saving the message
        if (data.warning && data.warning.includes('Your message has been saved')) {
          setSubmitStatus('offline-saved');
          toast.custom((t) => (
            <div className={`${t.visible ? 'animate-enter' : 'animate-leave'} max-w-md w-full bg-white shadow-lg rounded-lg pointer-events-auto flex ring-1 ring-black ring-opacity-5`}>
              <div className="flex-1 w-0 p-4">
                <div className="flex items-start">
                  <div className="flex-shrink-0 pt-0.5">
                    <Info className="h-10 w-10 text-blue-500" />
                  </div>
                  <div className="ml-3 flex-1">
                    <p className="text-sm font-medium text-gray-900">Message Saved</p>
                    <p className="mt-1 text-sm text-gray-500">We&apos;ll process your message soon.</p>
                  </div>
                </div>
              </div>
              <div className="flex border-l border-gray-200">
                <button
                  onClick={() => toast.dismiss(t.id)}
                  className="w-full border border-transparent rounded-none rounded-r-lg p-4 flex items-center justify-center text-sm font-medium text-blue-600 hover:text-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  Close
                </button>
              </div>
            </div>
          ), { duration: 5000 });
          
          // Clear form since the server has saved the message
          setFormData({
            name: '',
            email: '',
            subject: '',
            message: ''
          });
        } else {
          throw new Error(data.error || 'Failed to send message');
        }
      } else {
        // Clear form on success
        setFormData({
          name: '',
          email: '',
          subject: '',
          message: ''
        });
        
        setSubmitStatus('success');
        
        // Show success toast
        toast.custom((t) => (
          <div className={`${t.visible ? 'animate-enter' : 'animate-leave'} max-w-md w-full bg-white shadow-lg rounded-lg pointer-events-auto flex ring-1 ring-black ring-opacity-5`}>
            <div className="flex-1 w-0 p-4">
              <div className="flex items-start">
                <div className="flex-shrink-0 pt-0.5">
                  <CheckCircle className="h-10 w-10 text-green-500" />
                </div>
                <div className="ml-3 flex-1">
                  <p className="text-sm font-medium text-gray-900">Message Sent Successfully!</p>
                  <p className="mt-1 text-sm text-gray-500">
                    We&apos;ve sent you a confirmation email. We&apos;ll get back to you soon.
                  </p>
                </div>
              </div>
            </div>
            <div className="flex border-l border-gray-200">
              <button
                onClick={() => toast.dismiss(t.id)}
                className="w-full border border-transparent rounded-none rounded-r-lg p-4 flex items-center justify-center text-sm font-medium text-green-600 hover:text-green-500 focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                Great!
              </button>
            </div>
          </div>
        ), { duration: 5000 });
        
        // Clear success message after 5 seconds
        setTimeout(() => {
          setSubmitStatus(null);
        }, 5000);
      }
    } catch (error) {
      console.error('Contact form error:', error);
      setErrorMessage(error.message || 'Something went wrong. Please try again.');
      setSubmitStatus('error');
      
      // Show error toast
      toast.custom((t) => (
        <div className={`${t.visible ? 'animate-enter' : 'animate-leave'} max-w-md w-full bg-white shadow-lg rounded-lg pointer-events-auto flex ring-1 ring-black ring-opacity-5`}>
          <div className="flex-1 w-0 p-4">
            <div className="flex items-start">
              <div className="flex-shrink-0 pt-0.5">
                <XCircle className="h-10 w-10 text-red-500" />
              </div>
              <div className="ml-3 flex-1">
                <p className="text-sm font-medium text-gray-900">Error Sending Message</p>
                <p className="mt-1 text-sm text-gray-500">{error.message || 'Something went wrong. Please try again.'}</p>
              </div>
            </div>
          </div>
          <div className="flex border-l border-gray-200">
            <button
              onClick={() => toast.dismiss(t.id)}
              className="w-full border border-transparent rounded-none rounded-r-lg p-4 flex items-center justify-center text-sm font-medium text-red-600 hover:text-red-500 focus:outline-none focus:ring-2 focus:ring-red-500"
            >
              Close
            </button>
          </div>
        </div>
      ), { duration: 5000 });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  // Subject options for dropdown
  const subjectOptions = [
    { value: '', label: 'Select a Subject' },
    { value: 'business', label: 'Business Inquiry' },
    { value: 'technical', label: 'Technical Support' },
    { value: 'review', label: 'Review Request' },
    { value: 'partnership', label: 'Partnership Opportunity' },
    { value: 'feedback', label: 'General Feedback' },
    { value: 'issue', label: 'Report an Issue' },
    { value: 'info', label: 'Information Request' },
    { value: 'inaccuracy', label: 'Report Inaccuracy' },
    { value: 'others', label: 'Others' }
  ];

  return (
    <div className="max-w-3xl mx-auto">
      {/* React Hot Toast container */}
      <Toaster position="top-right" />
      
      <div className="bg-white rounded-xl shadow-lg p-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-8 text-center">Send Us a Message</h2>
        
        {/* Offline forms notification */}
        {offlineForms > 0 && (
          <div className="mb-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg flex items-center">
            <Info className="w-5 h-5 text-yellow-500 mr-2 flex-shrink-0" />
            <span className="text-yellow-700">
              You have {offlineForms} message{offlineForms > 1 ? 's' : ''} saved offline. 
              {navigator.onLine ? ' Attempting to send them now...' : ' They will be sent when you reconnect.'}
            </span>
          </div>
        )}
        
        {/* Success Message */}
        {submitStatus === 'success' && (
          <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center">
            <CheckCircle className="w-5 h-5 text-green-500 mr-2 flex-shrink-0" />
            <span className="text-green-700">Thank you! Your message has been sent successfully.</span>
          </div>
        )}
        
        {/* Offline Saved Message */}
        {submitStatus === 'offline-saved' && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg flex items-center">
            <Info className="w-5 h-5 text-blue-500 mr-2 flex-shrink-0" />
            <span className="text-blue-700">
              We couldn&apos;t send your message immediately, but we&apos;ve saved it. 
              We&apos;ll try to send it automatically when connection is restored, or you can try again later.
            </span>
          </div>
        )}
        
        {/* Error Message */}
        {submitStatus === 'error' && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center">
            <XCircle className="w-5 h-5 text-red-500 mr-2 flex-shrink-0" />
            <span className="text-red-700">{errorMessage}</span>
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-2">
                Your Name *
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
                aria-required="true"
                aria-label="Your Name"
              />
            </div>
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-2">
                Your Email *
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                required
                aria-required="true"
                aria-label="Your Email"
              />
            </div>
          </div>
          
          <div>
            <label htmlFor="subject" className="block text-sm font-medium text-gray-700 mb-2">
              Subject *
            </label>
            <select
              id="subject"
              name="subject"
              value={formData.subject}
              onChange={handleChange}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
              aria-required="true"
              aria-label="Subject"
            >
              {subjectOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>
          
          <div>
            <label htmlFor="message" className="block text-sm font-medium text-gray-700 mb-2">
              Message *
            </label>
            <textarea
              id="message"
              name="message"
              value={formData.message}
              onChange={handleChange}
              rows={6}
              className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
              minLength={10}
              aria-required="true"
              aria-label="Message"
              placeholder="Please provide detailed information about your inquiry..."
            />
          </div>

          <p className="text-xs text-gray-500">
            This site is protected by reCAPTCHA and the Google{' '}
            <a href="https://policies.google.com/privacy">Privacy Policy</a> and{' '}
            <a href="https://policies.google.com/terms">Terms of Service</a> apply.
          </p>
          
          <div className="text-center">
            <button
              type="submit"
              disabled={isSubmitting}
              className={`inline-flex items-center px-8 py-3 rounded-full transition-colors duration-300 ${
                isSubmitting 
                  ? 'bg-blue-400 cursor-not-allowed' 
                  : 'bg-blue-600 hover:bg-blue-700'
              } text-white`}
              aria-label={isSubmitting ? "Sending message" : "Send message"}
            >
              {isSubmitting ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-5 h-5 mr-2" />
                  Send Message
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}