import { NextResponse } from 'next/server';

const normalizeCountry = (value) => {
  const country = String(value || '').trim().toUpperCase();
  return /^[A-Z]{2}$/.test(country) ? country : 'US';
};

export function GET(request) {
  const countryCode = normalizeCountry(
    request.headers.get('x-vercel-ip-country') ||
    request.headers.get('cf-ipcountry')
  );

  return NextResponse.json(
    { countryCode },
    {
      headers: {
        'Cache-Control': 'private, max-age=300',
      },
    }
  );
}
