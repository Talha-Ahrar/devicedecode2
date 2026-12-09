import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import { cookies } from 'next/headers'; // Added for Next.js 15 compatibility

const JWT_SECRET = process.env.JWT_SECRET;
const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;

const googleClient = new OAuth2Client({
  clientId: GOOGLE_CLIENT_ID,
  clientSecret: GOOGLE_CLIENT_SECRET
});

async function getCountryFromIP(request) {
  try {
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip');
    if (!ip) return 'Unknown';
    const response = await fetch(`https://ipapi.co/${ip}/country_name`);
    if (!response.ok) return 'Unknown';
    const country = await response.text();
    return country.trim() || 'Unknown';
  } catch (error) {
    return 'Unknown';
  }
}

export async function POST(request) {
  try {
    const { credential } = await request.json();
    if (!credential) {
      return NextResponse.json({ message: 'Google credential is required' }, { status: 400 });
    }

    const ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: GOOGLE_CLIENT_ID
    });
    
    const payload = ticket.getPayload();
    if (!payload || !payload.email) {
      return NextResponse.json({ message: 'Invalid Google token' }, { status: 400 });
    }

    const db = await connectDB();
    let user = await db.collection('clientuser').findOne({ email: payload.email });
    
    if (!user) {
      const country = await getCountryFromIP(request);
      const newUser = {
        email: payload.email,
        name: payload.name,
        avatar: payload.picture || `https://api.dicebear.com/7.x/initials/svg?seed=${payload.email}`,
        country,
        isGoogle: true,
        createdAt: new Date(),
        lastLogin: new Date()
      };

      const result = await db.collection('clientuser').insertOne(newUser);
      user = { ...newUser, _id: result.insertedId };
    } else {
      // FIX: DO NOT overwrite name or avatar if they already exist in our DB
      // Only update the lastLogin time
      await db.collection('clientuser').updateOne(
        { _id: user._id },
        { 
          $set: { lastLogin: new Date() } 
        }
      );
    }

    const token = jwt.sign(
      { userId: user._id.toString(), email: user.email },
      JWT_SECRET,
      { expiresIn: '7d' } // Match cookie duration
    );

    const response = NextResponse.json({
      message: 'Google login successful',
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name, // This will now be your SAVED name from DB
        avatar: user.avatar, // This will now be your SAVED avatar from DB
        country: user.country,
        isGoogle: true
      }
    });

    // FIX: Await cookies() for Next.js 15
    const cookieStore = await cookies();
    cookieStore.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 604800, // 7 Days
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Google authentication error:', error);
    return NextResponse.json({ message: 'Authentication failed' }, { status: 500 });
  }
}