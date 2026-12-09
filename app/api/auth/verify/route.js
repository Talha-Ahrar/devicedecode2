import { NextResponse } from 'next/server';
import { verify } from 'jsonwebtoken';

export async function GET(request) {
  try {
    const token = request.cookies.get('token')?.value;

    if (!token) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    // Verify the token
    const decoded = verify(token, process.env.JWT_SECRET);

    // Return the user data to the frontend
    return NextResponse.json({ 
      message: 'Authenticated',
      user: {
        role: decoded.role,
        email: decoded.email,
        id: decoded.userId
      }
    }, { status: 200 });

  } catch (error) {
    return NextResponse.json({ message: 'Invalid Token' }, { status: 401 });
  }
}