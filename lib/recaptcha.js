/**
 * Utility to verify Google reCAPTCHA v2/v3 tokens.
 * This prevents spam bots while allowing legitimate users.
 */
export async function verifyRecaptcha(token) {
  // If no token is provided, it's likely a bot or a failed frontend load
  if (!token) return false;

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

    const data = await response.json();
    return data.success;
  } catch (error) {
    console.error('reCAPTCHA Verification Error:', error);
    return false;
  }
}