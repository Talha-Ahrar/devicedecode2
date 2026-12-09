// app/api/auth/me/route.js
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verify } from 'jsonwebtoken';

export async function GET(request) {
  try {
    // Get the token from cookies
    const token = request.cookies.get('token')?.value;
    
    if (!token) {
      return NextResponse.json({ message: 'Not authenticated' }, { status: 401 });
    }
    
    // Verify the token
    const decoded = verify(token, process.env.JWT_SECRET);
    
    // Return user info with role
    return NextResponse.json({
      email: decoded.email,
      role: decoded.role
    });
    
  } catch (error) {
    console.error('Error fetching user info:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}