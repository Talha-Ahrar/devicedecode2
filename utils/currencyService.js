// utils/currencyService.js

const MOBEX_STORAGE_KEYS = {
    RATES: 'mobex_exchange_rates',
    RATES_TIMESTAMP: 'mobex_rates_timestamp',
    USER_CURRENCY: 'mobex_user_currency'
  };
  
  // Exchange rates with USD as base
  export async function getExchangeRates() {
    try {
      // Check cached rates first
      const cachedRates = localStorage.getItem(MOBEX_STORAGE_KEYS.RATES);
      const timestamp = localStorage.getItem(MOBEX_STORAGE_KEYS.RATES_TIMESTAMP);
      
      // Use cached rates if less than 12 hours old
      if (cachedRates && timestamp) {
        const age = Date.now() - parseInt(timestamp);
        if (age < 12 * 60 * 60 * 1000) { // 12 hours
          return JSON.parse(cachedRates);
        }
      }
  
      // Free API from exchangerate-api.com
      const response = await fetch('https://open.er-api.com/v6/latest/USD');
      const data = await response.json();
  
      if (data.result === 'success') {
        // Cache the rates
        localStorage.setItem(MOBEX_STORAGE_KEYS.RATES, JSON.stringify(data.rates));
        localStorage.setItem(MOBEX_STORAGE_KEYS.RATES_TIMESTAMP, Date.now().toString());
  
        return data.rates;
      }
      throw new Error('Failed to fetch exchange rates');
    } catch (error) {
      console.error('Error fetching exchange rates:', error);
      // Return cached rates if available
      const cachedRates = localStorage.getItem(MOBEX_STORAGE_KEYS.RATES);
      if (cachedRates) {
        return JSON.parse(cachedRates);
      }
      // Fallback rates if everything fails
      return {
        USD: 1,
        EUR: 0.93,
        GBP: 0.79,
        PKR: 279.5,
        INR: 83.12
      };
    }
  }
  
  // Convert price from USD to target currency
  export async function convertPrice(amount, targetCurrency = 'USD') {
    if (!amount || targetCurrency === 'USD') return amount;
  
    try {
      const rates = await getExchangeRates();
      const rate = rates[targetCurrency];
      if (!rate) throw new Error(`Exchange rate not found for ${targetCurrency}`);
  
      return parseFloat((amount * rate).toFixed(2));
    } catch (error) {
      console.error('Error converting price:', error);
      return amount;
    }
  }
  
  // Format price with currency symbol
  export function formatPrice(amount, currency = 'USD') {
    if (!amount) return 'N/A';
  
    const formatConfig = {
      USD: { locale: 'en-US', currency: 'USD' },
      EUR: { locale: 'de-DE', currency: 'EUR' },
      GBP: { locale: 'en-GB', currency: 'GBP' },
      PKR: { locale: 'ur-PK', currency: 'PKR', minimumFractionDigits: 0 },
      INR: { locale: 'en-IN', currency: 'INR', minimumFractionDigits: 0 }
    };
  
    const config = formatConfig[currency] || formatConfig.USD;
  
    try {
      return new Intl.NumberFormat(config.locale, {
        style: 'currency',
        currency: config.currency,
        minimumFractionDigits: config.minimumFractionDigits || 2,
        maximumFractionDigits: config.minimumFractionDigits || 2
      }).format(amount);
    } catch (error) {
      console.error('Error formatting price:', error);
      return `${amount} ${currency}`;
    }
  }
  
  // Example price ranges with proper formatting
  export function getPriceRanges(currency = 'USD') {
    // Get current exchange rates
    const rates = JSON.parse(localStorage.getItem(MOBEX_STORAGE_KEYS.RATES) || '{}');
    const rate = rates[currency] || 1;
  
    // Base ranges in USD
    const baseRanges = [
      { min: 0, max: 100 },
      { min: 100, max: 200 },
      { min: 200, max: 300 },
      { min: 300, max: null }
    ];
  
    // Convert ranges to target currency
    return baseRanges.map(range => {
      const min = range.min * rate;
      const max = range.max ? range.max * rate : null;
      
      return {
        value: `${range.min}-${range.max || '9999'}`,
        label: max 
          ? `${formatPrice(min, currency)} - ${formatPrice(max, currency)}`
          : `${formatPrice(min, currency)}+`
      };
    });
  }