// Shared by ClientLocation and HeroSlider: one country lookup per browser session.
// Do not use a shared CDN cache for visitor-specific country responses.
let pendingCountry = null;
let resolvedCountry = null;
const isCountryCode = value => typeof value === 'string' && /^[A-Z]{2}$/.test(value);

export async function getVisitorCountry() {
  if (resolvedCountry) return resolvedCountry;
  try {
    const stored = window.sessionStorage.getItem('visitorCountry');
    if (isCountryCode(stored)) return (resolvedCountry = stored);
  } catch { /* Storage may be unavailable in privacy mode. */ }

  if (!pendingCountry) {
    pendingCountry = (async () => {
      try {
        const response = await fetch('/api/country', { signal: AbortSignal.timeout(4000) });
        if (!response.ok) throw new Error('Country lookup failed');
        const data = await response.json();
        const country = data.countryCode || data.country;
        if (!isCountryCode(country)) throw new Error('Invalid country response');
        resolvedCountry = country;
        try { window.sessionStorage.setItem('visitorCountry', country); } catch { /* optional */ }
        return country;
      } catch {
        // Preserve the existing US fallback but allow a later lookup to retry.
        return 'US';
      }
    })();
  }
  try {
    return await pendingCountry;
  } finally {
    pendingCountry = null;
  }
}
