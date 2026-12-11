const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;
let scriptPromise;

function loadRecaptcha() {
  if (!siteKey) {
    return Promise.reject(new Error('Security verification is not configured. Please try again later.'));
  }
  if (window.grecaptcha?.execute) return Promise.resolve();
  if (scriptPromise) return scriptPromise;

  scriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    let timeout;
    const fail = () => {
      clearTimeout(timeout);
      script.remove();
      scriptPromise = undefined;
      reject(new Error('Security verification could not load. Please try again.'));
    };
    script.src = `https://www.google.com/recaptcha/api.js?render=${encodeURIComponent(siteKey)}`;
    script.async = true;
    script.onerror = fail;
    timeout = setTimeout(fail, 15000);
    script.onload = () => {
      if (!window.grecaptcha?.ready) return fail();
      window.grecaptcha.ready(() => {
        clearTimeout(timeout);
        resolve();
      });
    };
    document.head.appendChild(script);
  });
  return scriptPromise;
}

export async function getContactCaptchaToken() {
  await loadRecaptcha();
  try {
    const token = await window.grecaptcha.execute(siteKey, { action: 'contact' });
    if (!token) throw new Error('Empty reCAPTCHA token');
    return token;
  } catch (error) {
    console.error('Contact reCAPTCHA error:', error);
    throw new Error('Security verification failed. Please try again.');
  }
}
