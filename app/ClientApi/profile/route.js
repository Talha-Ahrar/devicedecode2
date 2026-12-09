import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { hash } from 'bcryptjs';
import { ObjectId } from 'mongodb';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers'; // Required for Next.js 15

const JWT_SECRET = process.env.JWT_SECRET;

// Updated Middleware to verify JWT token with Next.js 15 compatibility
async function verifyToken() {
  const cookieStore = await cookies(); // FIX: Must await cookies()
  const token = cookieStore.get('token')?.value;
  
  if (!token) {
    throw new Error('No token provided');
  }

  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (error) {
    throw new Error('Invalid token');
  }
}

// Update profile handler
export async function POST(request) {
  try {
    const decoded = await verifyToken();
    const { name, avatar, country, newPassword } = await request.json();
    
    const db = await connectDB();
    const updateData = {
      name,
      avatar,
      country,
      lastModified: new Date()
    };

    // If password is provided, hash it
    if (newPassword) {
      updateData.password = await hash(newPassword, 12);
    }

    // Perform the update
    const result = await db.collection('clientuser').findOneAndUpdate(
      { _id: new ObjectId(decoded.userId) },
      { $set: updateData },
      { returnDocument: 'after' }
    );

    // MongoDB findOneAndUpdate returns the document in result.value for older drivers 
    // or directly as the result object in newer versions.
    const updatedUser = result.value || result;

    if (!updatedUser) {
      return NextResponse.json({ message: 'User not found' }, { status: 404 });
    }

    return NextResponse.json({
      message: 'Profile updated successfully',
      user: {
        id: updatedUser._id.toString(),
        email: updatedUser.email,
        name: updatedUser.name,
        avatar: updatedUser.avatar,
        country: updatedUser.country,
        isGoogle: updatedUser.isGoogle || false
      }
    });
  } catch (error) {
    console.error('Profile update error:', error);
    if (error.message === 'No token provided' || error.message === 'Invalid token') {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}

// Create password for Google users
export async function PUT(request) {
  try {
    const decoded = await verifyToken();
    const { newPassword } = await request.json();
    
    const db = await connectDB();
    
    // Check if user exists and is a Google user
    const user = await db.collection('clientuser').findOne({
      _id: new ObjectId(decoded.userId)
    });

    if (!user) {
      return NextResponse.json({ message: 'User not found' }, { status: 404 });
    }

    if (!user.isGoogle) {
      return NextResponse.json({ message: 'Operation not allowed' }, { status: 403 });
    }

    // Hash and set the new password
    const hashedPassword = await hash(newPassword, 12);
    
    await db.collection('clientuser').updateOne(
      { _id: new ObjectId(decoded.userId) },
      { 
        $set: {
          password: hashedPassword,
          lastModified: new Date()
        }
      }
    );

    return NextResponse.json({ message: 'Password created successfully' });
  } catch (error) {
    console.error('Password creation error:', error);
    if (error.message === 'No token provided' || error.message === 'Invalid token') {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}