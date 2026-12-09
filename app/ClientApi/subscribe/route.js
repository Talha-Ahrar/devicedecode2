import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';

// Helper function for error responses
const errorResponse = (message, status = 500) => {
  return NextResponse.json(
    { success: false, message },
    { status, headers: { 'Content-Type': 'application/json' } }
  );
};

export async function POST(request) {
  try {
    const body = await request.json();
    const { name, email, categories, location } = body;

    // 1. Basic Validation
    if (!name || !email) {
      return errorResponse('Name and Email are required', 400);
    }

    if (!categories || !Array.isArray(categories) || categories.length === 0) {
      return errorResponse('Please select at least one category', 400);
    }

    // 2. Email Format Validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return errorResponse('Invalid email address', 400);
    }

    const db = await connectDB();
    const collection = db.collection('subscribers');

    // 3. Check if already subscribed
    const existingSubscriber = await collection.findOne({ email });

    if (existingSubscriber) {
      // Update existing subscriber preferences
      await collection.updateOne(
        { _id: existingSubscriber._id },
        {
          $set: {
            name, // Update name in case they corrected it
            categories, // Update preferences
            location, // Update location
            lastUpdated: new Date(),
            isActive: true
          }
        }
      );

      return NextResponse.json(
        { success: true, message: 'Subscription preferences updated successfully' },
        { headers: { 'Content-Type': 'application/json' } }
      );
    }

    // 4. Create New Subscriber
    await collection.insertOne({
      name,
      email,
      categories,
      location: location || 'Unknown',
      createdAt: new Date(),
      lastUpdated: new Date(),
      isActive: true,
      source: 'website_footer'
    });

    return NextResponse.json(
      { success: true, message: 'Subscribed successfully' },
      { headers: { 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Subscription error:', error);
    return errorResponse('Failed to process subscription', 500);
  }
}