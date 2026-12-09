import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export async function POST(request) {
  try {
    // Parse the signed request from Facebook
    const signedRequest = await request.json();

    // Verify and decode the signed request
    // Note: In a production app, you'd verify the signature using your app secret
    // This is a simplified example
    const userData = signedRequest;

    // Ensure we have a user identifier (email or Facebook ID)
    if (!userData.user_id) {
      return NextResponse.json({
        url: null,
        confirmation_code: null,
        status: 'error',
        message: 'No user identifier provided'
      }, { status: 400 });
    }

    // Connect to database
    const db = await connectDB();

    // Find the user by Facebook ID
    const user = await db.collection('clientuser').findOne({
      'socialIds.facebook': userData.user_id
    });

    if (!user) {
      return NextResponse.json({
        url: null,
        confirmation_code: null,
        status: 'error',
        message: 'User not found'
      }, { status: 404 });
    }

    // Generate a unique confirmation code
    const confirmationCode = Math.random().toString(36).substring(2, 15);

    // Store deletion request (optional, but recommended)
    await db.collection('deletion_requests').insertOne({
      userId: user._id,
      confirmationCode,
      requestedAt: new Date(),
      status: 'pending'
    });

    // Construct a data deletion confirmation URL
    // This should be a page on your website where users can confirm deletion
    const confirmationUrl = `${process.env.NEXT_PUBLIC_SITE_URL}/data-deletion-confirm?code=${confirmationCode}&userId=${user._id}`;

    return NextResponse.json({
      url: confirmationUrl,
      confirmation_code: confirmationCode,
      status: 'success'
    });

  } catch (error) {
    console.error('Facebook data deletion request error:', error);
    return NextResponse.json({
      url: null,
      confirmation_code: null,
      status: 'error',
      message: 'Internal server error'
    }, { status: 500 });
  }
}

// Optional: Confirmation endpoint to actually delete user data
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const confirmationCode = searchParams.get('code');
    const userId = searchParams.get('userId');

    if (!confirmationCode || !userId) {
      return NextResponse.json({
        status: 'error',
        message: 'Invalid request'
      }, { status: 400 });
    }

    // Connect to database
    const db = await connectDB();

    // Find the deletion request
    const deletionRequest = await db.collection('deletion_requests').findOne({
      userId: new ObjectId(userId),
      confirmationCode,
      status: 'pending'
    });

    if (!deletionRequest) {
      return NextResponse.json({
        status: 'error',
        message: 'Invalid or expired deletion request'
      }, { status: 404 });
    }

    // Delete user data
    await db.collection('clientuser').deleteOne({ _id: new ObjectId(userId) });

    // Update deletion request status
    await db.collection('deletion_requests').updateOne(
      { _id: deletionRequest._id },
      { $set: { status: 'completed', completedAt: new Date() } }
    );

    return NextResponse.json({
      status: 'success',
      message: 'User data has been deleted'
    });

  } catch (error) {
    console.error('Facebook data deletion confirmation error:', error);
    return NextResponse.json({
      status: 'error',
      message: 'Internal server error'
    }, { status: 500 });
  }
}