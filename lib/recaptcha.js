/**
 * Utility to verify Google reCAPTCHA v2/v3 tokens.
 * This prevents spam bots while allowing legitimate users.
 */
export async function verifyRecaptcha(token, options = {}) {
  // If no token is provided, it's likely a bot or a failed frontend load
  if (typeof token !== 'string' || !token) return false;

  try {
    const secret = process.env.RECAPTCHA_SECRET_KEY;

    if (!secret) {
      console.error('reCAPTCHA Verification Error: RECAPTCHA_SECRET_KEY is missing in environment variables.');
      return false;
    }
    
    const response = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: `secret=${secret}&response=${token}`,
    });

    if (!response.ok) {
      console.error('reCAPTCHA verification request failed:', response.status);
      return false;
    }
    const data = await response.json();
    if (!data.success) return false;
    if (options.action) {
      return data.action === options.action &&
        typeof data.score === 'number' && data.score >= 0.5 &&
        options.hostnames.includes(data.hostname);
    }
    return true;
  } catch (error) {
    console.error('reCAPTCHA Verification Error:', error);
    return false;
  }
}