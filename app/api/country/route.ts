import { NextResponse } from 'next/server';

export async function GET(req: Request) {
  const headerCountryCode = req.headers.get('cf-ipcountry')?.toUpperCase() || '';
  const countryCode = /^[A-Z]{2}$/.test(headerCountryCode) ? headerCountryCode : 'US';
  const country = new Intl.DisplayNames(['en'], { type: 'region' }).of(countryCode) || countryCode;

  return NextResponse.json({ country, countryCode }, {
    headers: { 'Cache-Control': 'private, no-store' }
  });
}
