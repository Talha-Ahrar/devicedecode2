import { checkBotId } from 'botid/server';
import { NextRequest, NextResponse } from 'next/server';

/**
 * 🤖 BotID Protected Login Endpoint
 * This endpoint requires BotID verification to prevent brute force attacks
 */
export async function POST(request: NextRequest) {
  try {
    // Perform BotID verification
    const verification = await checkBotId();

    // ❌ Reject bot traffic
    if (verification.isBot) {
      console.warn('🤖 Bot detected attempting login. Access denied.');
      return NextResponse.json(
        { 
          error: 'Access denied',
          message: 'Automated login attempts are not allowed. Please use a regular browser.',
        },
        { status: 403 }
      );
    }

    // ✅ Process legitimate login request
    const body = await request.json();
    const { email, password } = body;

    // Validate input
    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // TODO: Implement your authentication logic here
    // - Verify credentials against database
    // - Create session/JWT token
    // - Set secure cookies
    // etc.

    console.log('✅ Login attempt from verified user:', email);

    return NextResponse.json({
      success: true,
      message: 'Login successful',
      // token: 'jwt_token_here',
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Error in login endpoint:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
