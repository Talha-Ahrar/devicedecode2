// utils/locationService.js

const MOBEX_STORAGE_KEYS = {
    COUNTRY: 'mobex_user_country',
    CURRENCY: 'mobex_user_currency',
    LOCATION: 'mobex_user_location',
    LAST_UPDATED: 'mobex_location_updated'
  };
  
  const MOBEX_COUNTRY_CURRENCY_MAP = {
    US: { currency: 'USD', symbol: '$', name: 'United States' },
  GB: { currency: 'GBP', symbol: '£', name: 'United Kingdom' },
  EU: { currency: 'EUR', symbol: '€', name: 'European Union' },
  PK: { currency: 'PKR', symbol: '₨', name: 'Pakistan' },
  IN: { currency: 'INR', symbol: '₹', name: 'India' },
  AE: { currency: 'AED', symbol: 'د.إ', name: 'United Arab Emirates' },
  SA: { currency: 'SAR', symbol: '﷼', name: 'Saudi Arabia' },
  CN: { currency: 'CNY', symbol: '¥', name: 'China' },
  JP: { currency: 'JPY', symbol: '¥', name: 'Japan' },
  CA: { currency: 'CAD', symbol: '$', name: 'Canada' },
  AU: { currency: 'AUD', symbol: '$', name: 'Australia' },
  CH: { currency: 'CHF', symbol: 'CHF', name: 'Switzerland' },
  RU: { currency: 'RUB', symbol: '₽', name: 'Russia' },
  BR: { currency: 'BRL', symbol: 'R$', name: 'Brazil' },
  ZA: { currency: 'ZAR', symbol: 'R', name: 'South Africa' },
  MX: { currency: 'MXN', symbol: '$', name: 'Mexico' },
  KR: { currency: 'KRW', symbol: '₩', name: 'South Korea' },
  SG: { currency: 'SGD', symbol: '$', name: 'Singapore' },
  HK: { currency: 'HKD', symbol: '$', name: 'Hong Kong' },
  NZ: { currency: 'NZD', symbol: '$', name: 'New Zealand' },
  MY: { currency: 'MYR', symbol: 'RM', name: 'Malaysia' },
  TH: { currency: 'THB', symbol: '฿', name: 'Thailand' },
  ID: { currency: 'IDR', symbol: 'Rp', name: 'Indonesia' },
  PH: { currency: 'PHP', symbol: '₱', name: 'Philippines' },
  VN: { currency: 'VND', symbol: '₫', name: 'Vietnam' },
  EG: { currency: 'EGP', symbol: '£', name: 'Egypt' },
  NG: { currency: 'NGN', symbol: '₦', name: 'Nigeria' },
  BD: { currency: 'BDT', symbol: '৳', name: 'Bangladesh' },
  TR: { currency: 'TRY', symbol: '₺', name: 'Turkey' },
  IR: { currency: 'IRR', symbol: '﷼', name: 'Iran' },
  AR: { currency: 'ARS', symbol: '$', name: 'Argentina' },
  CL: { currency: 'CLP', symbol: '$', name: 'Chile' },
  CO: { currency: 'COP', symbol: '$', name: 'Colombia' },
  PE: { currency: 'PEN', symbol: 'S/', name: 'Peru' },
  VE: { currency: 'VES', symbol: 'Bs', name: 'Venezuela' },
  IL: { currency: 'ILS', symbol: '₪', name: 'Israel' },
  DK: { currency: 'DKK', symbol: 'kr', name: 'Denmark' },
  NO: { currency: 'NOK', symbol: 'kr', name: 'Norway' },
  SE: { currency: 'SEK', symbol: 'kr', name: 'Sweden' },
  PL: { currency: 'PLN', symbol: 'zł', name: 'Poland' },
  CZ: { currency: 'CZK', symbol: 'Kč', name: 'Czech Republic' },
  HU: { currency: 'HUF', symbol: 'Ft', name: 'Hungary' },
  RO: { currency: 'RON', symbol: 'lei', name: 'Romania' },
  BG: { currency: 'BGN', symbol: 'лв', name: 'Bulgaria' },
  KE: { currency: 'KES', symbol: 'KSh', name: 'Kenya' },
  GH: { currency: 'GHS', symbol: '₵', name: 'Ghana' },
  UA: { currency: 'UAH', symbol: '₴', name: 'Ukraine' },
  KZ: { currency: 'KZT', symbol: '₸', name: 'Kazakhstan' }
    // Add more countries as needed
  };
  const DEFAULT_LOCATION = {
    country: 'US',
    country_name: 'United States',
    currency: 'USD',
    timezone: 'UTC'
  };
  
  export async function detectUserLocation() {
    try {
      // Check stored location first
      const storedLocation = getUserStoredLocation();
      const lastUpdated = localStorage.getItem(MOBEX_STORAGE_KEYS.LAST_UPDATED);
      
      if (storedLocation && lastUpdated) {
        const hoursSinceUpdate = (Date.now() - parseInt(lastUpdated)) / (1000 * 60 * 60);
        if (hoursSinceUpdate < 24) {
          return storedLocation;
        }
      }
  
      // Array of free IP geolocation APIs
      const APIs = [
        {
          url: 'https://ipwho.is',
          transform: (data) => ({
            country: data.country_code,
            country_name: data.country,
            city: data.city,
            currency: MOBEX_COUNTRY_CURRENCY_MAP[data.country_code]?.currency || 'USD',
            timezone: data.timezone.id
          })
        },
        {
          url: 'https://api.db-ip.com/v2/free/self',
          transform: (data) => ({
            country: data.countryCode,
            country_name: data.countryName,
            city: data.city,
            currency: MOBEX_COUNTRY_CURRENCY_MAP[data.countryCode]?.currency || 'USD',
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
          })
        },
        {
          url: 'https://freeipapi.com/api/json',
          transform: (data) => ({
            country: data.countryCode,
            country_name: data.countryName,
            city: data.cityName,
            currency: MOBEX_COUNTRY_CURRENCY_MAP[data.countryCode]?.currency || 'USD',
            timezone: Intl.DateTimeFormat().resolvedOptions().timeZone
          })
        }
      ];
  
      let locationData = null;
  
      // Try each API until one succeeds
      for (const api of APIs) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 5000);
  
          const response = await fetch(api.url, {
            signal: controller.signal,
            headers: {
              'Accept': 'application/json'
            }
          });
  
          clearTimeout(timeoutId);
  
          if (response.ok) {
            const data = await response.json();
            locationData = api.transform(data);
            break;
          }
        } catch (error) {
          console.warn(`Failed to fetch from ${api.url}:`, error);
          continue;
        }
      }
  
      // If all APIs fail, use default or stored location
      if (!locationData) {
        console.warn('All location APIs failed, using fallback');
        return handleLocationFailure();
      }
  
      // Store the successful location data
      localStorage.setItem(MOBEX_STORAGE_KEYS.LOCATION, JSON.stringify(locationData));
      localStorage.setItem(MOBEX_STORAGE_KEYS.LAST_UPDATED, Date.now().toString());
      localStorage.setItem(MOBEX_STORAGE_KEYS.COUNTRY, locationData.country);
      localStorage.setItem(
        MOBEX_STORAGE_KEYS.CURRENCY,
        MOBEX_COUNTRY_CURRENCY_MAP[locationData.country]?.currency || 'USD'
      );
  
      return locationData;
    } catch (error) {
      console.error('Error detecting location:', error);
      return handleLocationFailure();
    }
  }
  
  function handleLocationFailure() {
    // Try to use stored location first
    const storedLocation = getUserStoredLocation();
    if (storedLocation) {
      return storedLocation;
    }
  
    // If no stored location, use default
    localStorage.setItem(MOBEX_STORAGE_KEYS.LOCATION, JSON.stringify(DEFAULT_LOCATION));
    localStorage.setItem(MOBEX_STORAGE_KEYS.LAST_UPDATED, Date.now().toString());
    localStorage.setItem(MOBEX_STORAGE_KEYS.COUNTRY, DEFAULT_LOCATION.country);
    localStorage.setItem(MOBEX_STORAGE_KEYS.CURRENCY, DEFAULT_LOCATION.currency);
    
    return DEFAULT_LOCATION;
  }
  
  export function getUserStoredLocation() {
    try {
      const location = localStorage.getItem(MOBEX_STORAGE_KEYS.LOCATION);
      return location ? JSON.parse(location) : null;
    } catch (error) {
      console.error('Error reading stored location:', error);
      return null;
    }
  }
  
  export function getUserStoredCurrency() {
    return localStorage.getItem(MOBEX_STORAGE_KEYS.CURRENCY) || 'USD';
  }
  
  export function getUserStoredCountry() {
    return localStorage.getItem(MOBEX_STORAGE_KEYS.COUNTRY) || 'US';
  }
  
  export function formatPriceForCountry(amount, countryCode) {
    const country = MOBEX_COUNTRY_CURRENCY_MAP[countryCode] || MOBEX_COUNTRY_CURRENCY_MAP.US;
    
    try {
      return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: country.currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
      }).format(amount);
    } catch (error) {
      console.error('Error formatting price:', error);
      return `${country.symbol}${amount}`;
    }
  }
  
  export function updateUserCountry(countryCode) {
    if (MOBEX_COUNTRY_CURRENCY_MAP[countryCode]) {
      localStorage.setItem(MOBEX_STORAGE_KEYS.COUNTRY, countryCode);
      localStorage.setItem(
        MOBEX_STORAGE_KEYS.CURRENCY, 
        MOBEX_COUNTRY_CURRENCY_MAP[countryCode].currency
      );
      return true;
    }
    return false;
  }
  
  export function getSupportedCountries() {
    return Object.entries(MOBEX_COUNTRY_CURRENCY_MAP).map(([code, data]) => ({
      code,
      ...data
    }));
  }