import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { compare } from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { reserveLoginAttempt } from '@/lib/loginAttempts';

export async function POST(request) {
  try {
    const { email, password } = await request.json();
    if (typeof email !== 'string' || !email.trim() || email.length > 254 ||
        typeof password !== 'string' || !password || password.length > 1024) {
      return NextResponse.json({ message: 'Email and password are required' }, { status: 400 });
    }
    console.log('[API /auth/login] Login attempt for email:', email);
    
    const db = await connectDB();
    console.log('[API /auth/login] Database connected');
    const attempt = await reserveLoginAttempt(db, 'admin', email);
    if (!attempt.allowed) {
      return NextResponse.json(
        { message: 'Too many login attempts. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(attempt.retryAfter) } }
      );
    }
    
    const admin = await db.collection('xadmins').findOne({ email });
    console.log('[API /auth/login] Admin found:', !!admin);
    
    if (!admin) {
      console.log('[API /auth/login] Admin not found in database');
      return NextResponse.json({ message: 'Invalid credentials' }, { status: 401 });
    }

    const passwordMatch = await compare(password, admin.password);
    console.log('[API /auth/login] Password match:', passwordMatch);
    
    if (!passwordMatch) {
      console.log('[API /auth/login] Password does not match');
      return NextResponse.json({ message: 'Invalid credentials' }, { status: 401 });
    }

    await attempt.clear();

    console.log('[API /auth/login] Creating JWT token for user:', email);
    
    // Include role in the JWT payload
    const token = jwt.sign(
      {
        userId: admin._id.toString(),
        email: admin.email,
        role: admin.role
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    console.log('[API /auth/login] Token created successfully');

    const response = NextResponse.json(
      { 
        message: 'Login successful',
        user: {
          email: admin.email,
          role: admin.role
        }
      }, 
      { status: 200 }
    );

    // Set the JWT as an HTTP-only cookie
    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 86400,
      path: '/',
    });

    console.log('[API /auth/login] Login successful, cookie set, returning response');
    return response;
  } catch (error) {
    console.error('[API /auth/login] ERROR:', error);
    console.error('[API /auth/login] Error message:', error.message);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}