// lib/geolocation.js

const IPBASE_API_KEY = process.env.IPBASE_API_KEY;

export async function getCountryFromIP(request) {
  try {
    // Get IP address from request headers
    const forwardedFor = request.headers.get('x-forwarded-for');
    const ip = forwardedFor ? forwardedFor.split(',')[0] : request.headers.get('x-real-ip');
    
    if (!ip) return 'ALL';

    // Use ipbase.com API
    const response = await fetch(`https://api.ipbase.com/v2/info?ip=${ip}&apikey=${IPBASE_API_KEY}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      }
    });

    if (!response.ok) {
      console.error('Ipbase API error:', await response.text());
      return 'ALL';
    }

    const data = await response.json();

    // Validate the response and extract country code
    if (data.data && data.data.location && data.data.location.country && data.data.location.country.alpha2) {
      return data.data.location.country.alpha2;
    }

    return 'ALL';

  } catch (error) {
    console.error('Error getting country from IP:', error);
    return 'ALL';
  }
}

// Cache layer to prevent excessive API calls
const ipCache = new Map();
const CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours

export async function getCountryFromIPWithCache(request) {
  try {
    const forwardedFor = request.headers.get('x-forwarded-for');
    const ip = forwardedFor ? forwardedFor.split(',')[0] : request.headers.get('x-real-ip');
    
    if (!ip) return 'ALL';

    // Check cache first
    const cachedResult = ipCache.get(ip);
    if (cachedResult && (Date.now() - cachedResult.timestamp < CACHE_DURATION)) {
      return cachedResult.country;
    }

    // If not in cache or expired, fetch from API
    const country = await getCountryFromIP(request);
    
    // Store in cache
    ipCache.set(ip, {
      country,
      timestamp: Date.now()
    });

    // Clear old cache entries periodically
    if (ipCache.size > 10000) { // Prevent unlimited growth
      const now = Date.now();
      for (const [key, value] of ipCache.entries()) {
        if (now - value.timestamp > CACHE_DURATION) {
          ipCache.delete(key);
        }
      }
    }

    return country;

  } catch (error) {
    console.error('Error in getCountryFromIPWithCache:', error);
    return 'ALL';
  }
}