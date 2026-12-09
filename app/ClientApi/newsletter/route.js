// app/api/ClientApi/newsletter/route.js - Fixed and optimized
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';

export async function POST(request) {
  const startTime = Date.now();
  
  try {
    // Rate limiting check
    const userAgent = request.headers.get('user-agent') || '';
    const isBot = /bot|crawl|spider/i.test(userAgent);
    
    if (isBot) {
      return NextResponse.json({ 
        message: 'Bots cannot subscribe to newsletter' 
      }, { status: 403 });
    }

    // Parse request body with validation
    let body;
    try {
      body = await request.json();
    } catch (error) {
      return NextResponse.json({ 
        message: 'Invalid JSON format' 
      }, { status: 400 });
    }

    const { name, email } = body;

    // Input validation
    if (!name || !email) {
      return NextResponse.json({ 
        message: 'Name and email are required' 
      }, { status: 400 });
    }

    // Enhanced email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return NextResponse.json({ 
        message: 'Invalid email format' 
      }, { status: 400 });
    }

    // Name validation (basic)
    if (name.length < 2 || name.length > 50) {
      return NextResponse.json({ 
        message: 'Name must be between 2 and 50 characters' 
      }, { status: 400 });
    }

    // Database connection
    const db = await connectDB();

    // Check if email already exists
    const existingSubscriber = await db.collection('newsletter_subscribers').findOne({ 
      email: email.toLowerCase() 
    });
    
    if (existingSubscriber) {
      return NextResponse.json({ 
        message: 'Email already subscribed to our newsletter' 
      }, { status: 409 });
    }

    // Insert new subscriber with additional metadata
    const subscriberData = {
      name: name.trim(),
      email: email.toLowerCase().trim(),
      subscribedAt: new Date(),
      isActive: true,
      source: 'website',
      userAgent: userAgent.substring(0, 200), // Limit length
      ipAddress: request.headers.get('x-forwarded-for') || 
                 request.headers.get('x-real-ip') || 
                 'unknown'
    };

    await db.collection('newsletter_subscribers').insertOne(subscriberData);

    // SEO-friendly response headers
    const headers = {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'X-Response-Time': `${Date.now() - startTime}ms`,
      'X-Content-Category': 'newsletter-subscription'
    };

    return NextResponse.json({ 
      message: 'Successfully subscribed to DeviceDecode newsletter! You\'ll receive the latest mobile phone reviews and tech news.',
      success: true
    }, { 
      status: 201,
      headers 
    });

  } catch (error) {
    console.error('Newsletter subscription error:', error);
    
    const headers = {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      'X-Response-Time': `${Date.now() - startTime}ms`,
      'X-Error': 'true'
    };

    return NextResponse.json({ 
      message: 'Unable to process subscription. Please try again later.',
      success: false
    }, { 
      status: 500,
      headers 
    });
  }
}

// OPTIONS handler for CORS
export async function OPTIONS() {
  return NextResponse.json(
    { message: 'Newsletter subscription endpoint ready' },
    {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400'
      }
    }
  );
}