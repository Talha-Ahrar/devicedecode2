// public/scripts/adsense-init.js

(function() {
  'use strict';
  
  // Initialize AdSense
  function initializeAdsense() {
    try {
      // Push ads to Google
      (window.adsbygoogle = window.adsbygoogle || []).push({});
      
      console.log('AdSense initialized successfully');
    } catch (e) {
      console.error('AdSense initialization error:', e);
    }
  }
  
  // Auto-initialize ads when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeAdsense);
  } else {
    initializeAdsense();
  }
  
  // Helper function to refresh ads
  window.refreshAdsense = function() {
    const ads = document.querySelectorAll('.adsbygoogle');
    ads.forEach(function(ad) {
      if (!ad.hasAttribute('data-adsbygoogle-status')) {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      }
    });
  };
  
  // Track ad errors
  window.addEventListener('error', function(e) {
    if (e.target.tagName === 'INS' && e.target.className.includes('adsbygoogle')) {
      console.error('AdSense error:', e);
      if (window.gtag) {
        gtag('event', 'adsense_error', {
          event_category: 'AdSense',
          event_label: e.message || 'Unknown error'
        });
      }
    }
  }, true);
  
})();