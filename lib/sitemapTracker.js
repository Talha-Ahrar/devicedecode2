// lib/sitemapTracker.js

/**
 * Tracks URLs for sitemap generation
 * @param {string} url - The URL to track
 * @returns {Promise<Object>} - Response data from the tracking endpoint
 */
export async function trackSitemap(url) {
    // Detailed logging function
    const logError = (message, details = {}) => {
      console.error('Sitemap Tracking Error:', {
        message,
        url,
        timestamp: new Date().toISOString(),
        ...details
      });
    };
    
    try {
      // Validate URL
      if (!url) {
        logError('No URL provided', { url });
        return;
      }
      
      // Additional URL validation
      let parsedUrl;
      try {
        parsedUrl = new URL(url);
      } catch (urlError) {
        logError('Invalid URL format', {
          urlError: urlError.message,
          providedUrl: url
        });
        return;
      }
      
      // Prepare tracking data
      const trackingData = {
        url: parsedUrl.toString(),
        path: parsedUrl.pathname,
        timestamp: new Date().toISOString()
      };
      
      // Attempt to send tracking data
      try {
        const response = await fetch('http://localhost:3000/sitemap/sitemap', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Tracking-Source': 'client'
          },
          body: JSON.stringify(trackingData)
        });
        
        // Log response details
        if (!response.ok) {
          logError('Tracking request failed', {
            status: response.status,
            statusText: response.statusText
          });
          
          // Try to get error details
          try {
            const errorText = await response.text();
            logError('Error response body', { errorText });
          } catch (readError) {
            logError('Could not read error response', {
              readError: readError.message
            });
          }
          
          // Throw to trigger catch block
          throw new Error(`Tracking failed: ${response.status}`);
        }
        
        // Process successful response
        const responseData = await response.json();
        console.log('Sitemap tracking successful', {
          url,
          responseData
        });
        
        return responseData;
      } catch (fetchError) {
        logError('Fetch error during sitemap tracking', {
          errorMessage: fetchError.message,
          errorName: fetchError.name,
          stack: fetchError.stack
        });
        
        // Additional network error handling
        if (fetchError instanceof TypeError) {
          console.error('Network error - possible CORS or connectivity issue');
        }
        
        throw fetchError;
      }
    } catch (error) {
      logError('Unexpected error in sitemap tracking', {
        errorMessage: error.message,
        errorName: error.name,
        stack: error.stack
      });
      
      throw error;
    }
  }