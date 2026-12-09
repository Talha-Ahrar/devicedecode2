import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import { ObjectId } from 'mongodb';

const JWT_SECRET = process.env.JWT_SECRET;

export async function GET() {
  try {
    // FIX: cookies() must be awaited in Next.js 15+
    const cookieStore = await cookies();
    const token = cookieStore.get('token');

    if (!token) {
      return NextResponse.json({ message: 'No session found' }, { status: 401 });
    }

    // Verify JWT token
    const decoded = jwt.verify(token.value, JWT_SECRET);
    
    if (!decoded?.userId) {
      return NextResponse.json({ message: 'Invalid token' }, { status: 401 });
    }

    const db = await connectDB();
    const user = await db.collection('clientuser').findOne({ 
      _id: new ObjectId(decoded.userId) 
    });

    if (!user) {
      return NextResponse.json({ message: 'User not found' }, { status: 401 });
    }

    // Update last activity
    await db.collection('clientuser').updateOne(
      { _id: user._id },
      { $set: { lastActive: new Date() } }
    );

    return NextResponse.json({
      message: 'Token is valid',
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        avatar: user.avatar,
        country: user.country || '',
        isGoogle: user.isGoogle || false,
        isAdmin: user.isAdmin || false
      }
    });

  } catch (error) {
    console.error('Token verification error:', error);
    return NextResponse.json({ message: 'Authentication failed' }, { status: 401 });
  }
}

export async function POST() {
  try {
    const cookieStore = await cookies(); // FIX: added await
    const token = cookieStore.get('token');

    if (!token) {
      return NextResponse.json({ message: 'No token' }, { status: 401 });
    }

    const decoded = jwt.verify(token.value, JWT_SECRET);
    
    const newToken = jwt.sign(
      { userId: decoded.userId, email: decoded.email },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    const response = NextResponse.json({ message: 'Token refreshed' });

    response.cookies.set('token', newToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    return response;
  } catch (error) {
    return NextResponse.json({ message: 'Failed to refresh token' }, { status: 500 });
  }
}