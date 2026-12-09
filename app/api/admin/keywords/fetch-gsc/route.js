// app/api/admin/keywords/fetch-gsc/route.js
// Fetch data from Google Search Console API

import { connectDB } from '@/lib/mongodb';

export async function POST(req) {
  try {
    // Get the access token from request body or environment
    const { accessToken, siteUrl = 'https://www.devicedecode.com/', days = 28 } = await req.json();

    if (!accessToken) {
      return new Response(JSON.stringify({ error: 'Access token required' }), { status: 400 });
    }

    // Calculate date range based on days parameter
    const startDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const endDate = new Date().toISOString().split('T')[0];

    // Fetch data from Google Search Console API with page URLs
    const response = await fetch(
      'https://www.googleapis.com/webmasters/v3/sites/' + encodeURIComponent(siteUrl) + '/searchAnalytics/query',
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          startDate: startDate,
          endDate: endDate,
          dimensions: ['query', 'page'], // Include page URL
          rowLimit: 1000,
          dataState: 'final',
        }),
      }
    );

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: response.statusText }));
      console.error('GSC API Error Response:', errorData);
      return new Response(
        JSON.stringify({ 
          error: errorData.error?.message || errorData.error || response.statusText,
          details: errorData 
        }), 
        { status: response.status }
      );
    }

    const gscData = await response.json();

    // Transform Google Search Console data with page URLs
    const keywords = (gscData.rows || []).map(row => ({
      query: row.keys[0],
      page: row.keys[1] || 'N/A', // Page URL where keyword ranks
      clicks: row.clicks || 0,
      impressions: row.impressions || 0,
      ctr: row.ctr ? (row.ctr * 100).toFixed(2) : 0,
      position: row.position ? row.position.toFixed(1) : 0,
      status: getKeywordStatus(row.clicks, row.impressions, row.ctr, row.position),
    }));

    return new Response(JSON.stringify({ success: true, keywords, dateRange: { startDate, endDate, days } }), { status: 200 });
  } catch (error) {
    console.error('GSC API Error:', error);
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }
}

function getKeywordStatus(clicks, impressions, ctr, position) {
  if (ctr > 0.15 || (position < 3 && clicks > 2)) return 'excellent';
  if (impressions > 100 && ctr < 0.05) return 'high-impression-low-ctr';
  if (clicks === 0 && impressions > 50) return 'missing-content';
  if (position > 20 && impressions > 0) return 'needs-improvement';
  if (impressions > 50) return 'good';
  return 'good';
}
