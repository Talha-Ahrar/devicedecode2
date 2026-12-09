import { checkBotId } from 'botid/server';
import { NextRequest, NextResponse } from 'next/server';

/**
 * 🤖 BotID Protected Contact Form Submission
 * This endpoint is protected by BotID and will reject requests from bots
 */
export async function POST(request: NextRequest) {
  try {
    // Perform BotID verification
    const verification = await checkBotId();

    // ❌ Reject if the request is from a bot
    if (verification.isBot) {
      console.warn('🤖 Bot detected and blocked from contact form submission');
      return NextResponse.json(
        { 
          error: 'Access denied',
          message: 'Your request was identified as automated traffic. Please try again from a regular browser.',
        },
        { status: 403 }
      );
    }

    // ✅ Process legitimate user request
    const body = await request.json();
    const { name, email, message, subject } = body;

    // Validate input
    if (!name || !email || !message) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    // TODO: Implement your form submission logic here
    // - Save to database
    // - Send email notification
    // - Trigger webhook
    // etc.

    console.log('✅ Form submission from verified user:', { name, email, subject });

    return NextResponse.json({
      success: true,
      message: 'Your message has been received. We will get back to you soon!',
      timestamp: new Date().toISOString(),
    });

  } catch (error) {
    console.error('Error in contact form submission:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * GET endpoint for debugging (optional)
 */
export async function GET() {
  return NextResponse.json({
    message: 'Contact form endpoint. Use POST to submit.',
    protected: true,
    botIdEnabled: true,
  });
}
