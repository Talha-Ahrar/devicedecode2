import { initBotId } from 'botid/client/core';

// 🤖 BotID Client-Side Protection
// Defines which API endpoints and server actions require bot protection
// These paths will be monitored and protected from automated bot traffic

initBotId({
  protect: [
    // API Routes - Protect sensitive endpoints
    {
      path: '/api/auth/login',
      method: 'POST',
    },
    {
      path: '/api/auth/register',
      method: 'POST',
    },
    {
      path: '/api/auth/reset-password',
      method: 'POST',
    },
    {
      path: '/api/user/*',
      method: 'POST',
    },
    {
      path: '/api/checkout',
      method: 'POST',
    },
    {
      path: '/api/form-submission',
      method: 'POST',
    },
    {
      path: '/api/contact',
      method: 'POST',
    },
    {
      path: '/api/newsletter/subscribe',
      method: 'POST',
    },
    // Admin routes
    {
      path: '/api/admin/*',
      method: 'POST',
    },
    {
      path: '/api/admin/*',
      method: 'DELETE',
    },
    {
      path: '/api/admin/*',
      method: 'PUT',
    },
    // Dashboard routes
    {
      path: '/api/dashboard/*',
      method: 'POST',
    },
    // Device/Product submission
    {
      path: '/api/submit-device',
      method: 'POST',
    },
    {
      path: '/api/submit-product',
      method: 'POST',
    },
    // Server actions invoked from pages
    {
      path: '/dashboard',
      method: 'POST',
    },
    {
      path: '/account/*',
      method: 'POST',
    },
  ],
});
