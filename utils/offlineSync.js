// File: utils/offlineSync.js

/**
 * Utility to check for any saved offline forms and attempt to submit them
 * when the user comes back online
 */
export const syncOfflineForms = async () => {
    // Only run in browser environment
    if (typeof window === 'undefined') return;
    
    // Check if we have any saved forms
    const savedForms = JSON.parse(localStorage.getItem('savedContactForms') || '[]');
    if (savedForms.length === 0) return;
    
    // Process each saved form
    const successfulSubmissions = [];
    
    for (let i = 0; i < savedForms.length; i++) {
      const form = savedForms[i];
      
      try {
        // Attempt to submit the form
        const response = await fetch('/api/contact', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(form),
        });
        
        if (response.ok) {
          // Add to list of successful submissions
          successfulSubmissions.push(i);
        }
      } catch (error) {
        console.error('Failed to sync offline form:', error);
        // Continue with next form if one fails
      }
    }
    
    // Remove successfully submitted forms
    if (successfulSubmissions.length > 0) {
      const updatedForms = savedForms.filter((_, index) => !successfulSubmissions.includes(index));
      
      if (updatedForms.length === 0) {
        // All forms were submitted successfully
        localStorage.removeItem('savedContactForms');
      } else {
        // Some forms still need to be submitted
        localStorage.setItem('savedContactForms', JSON.stringify(updatedForms));
      }
      
      return {
        success: true,
        submitted: successfulSubmissions.length,
        remaining: updatedForms.length
      };
    }
    
    return {
      success: false,
      submitted: 0,
      remaining: savedForms.length
    };
  };
  
  /**
   * Hook into online event to trigger syncing when connection is restored
   */
  export const setupOfflineSync = () => {
    if (typeof window === 'undefined') return;
    
    // Check for offline forms when the page loads
    if (navigator.onLine) {
      syncOfflineForms();
    }
    
    // Add event listener for when the user comes back online
    window.addEventListener('online', () => {
      syncOfflineForms().then(result => {
        if (result && result.success && result.submitted > 0) {
          // If we're using this outside a component with toast, we can still log
          console.log(`${result.submitted} offline message(s) sent successfully!`);
        }
      });
    });
  };