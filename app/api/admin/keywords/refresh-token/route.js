import { NextResponse } from 'next/server';

/**
 * Refresh Google OAuth Access Token
 * Uses refresh token to automatically get a new access token (lasts 1 hour)
 */
export async function POST(request) {
  try {
    // Get credentials from environment variables (secure!)
    const refreshToken = process.env.GOOGLE_REFRESH_TOKEN;
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

    if (!refreshToken || !clientId || !clientSecret) {
      return NextResponse.json(
        { error: 'Google OAuth credentials not configured in environment variables' },
        { status: 500 }
      );
    }

    // Exchange refresh token for new access token
    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken,
        grant_type: 'refresh_token',
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Token refresh failed:', data);
      return NextResponse.json(
        { 
          error: 'Failed to refresh token',
          details: data.error_description || data.error 
        },
        { status: response.status }
      );
    }

    // Return new access token
    return NextResponse.json({
      success: true,
      accessToken: data.access_token,
      expiresIn: data.expires_in, // Usually 3599 seconds (59 minutes)
      tokenType: data.token_type,
    });

  } catch (error) {
    console.error('Refresh token error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: error.message },
      { status: 500 }
    );
  }
}
