// app/api/dashboard/user/current/route.js
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verify } from 'jsonwebtoken';
import { ObjectId } from 'mongodb';

async function verifyToken(request) {
  const token = request.cookies.get('token')?.value;
  if (!token) return null;
  
  try {
    const decoded = verify(token, process.env.JWT_SECRET);
    return {
      userId: decoded.userId,
      email: decoded.email
    };
  } catch (error) {
    return null;
  }
}

export async function GET(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    let currentUser = null;

    try {
      // Check in xadmins collection first
      let user = await db.collection('xadmins').findOne({ _id: new ObjectId(userData.userId) });
      if (user) {
        currentUser = {
          id: user._id.toString(),
          email: user.email,
          name: user.email,
          role: user.role,
          collection: 'xadmins'
        };
      } else {
        // Check in usersadmin collection (fixed collection name)
        user = await db.collection('usersadmin').findOne({ _id: new ObjectId(userData.userId) });
        if (user) {
          currentUser = {
            id: user._id.toString(),
            email: user.email,
            name: user.FullName || user.username,
            username: user.username,
            collection: 'usersadmin'
          };
        }
      }
    } catch (error) {
      console.error('Error fetching user from database:', error);
    }

    if (!currentUser) {
      return NextResponse.json({ 
        success: false, 
        error: 'User not found in database' 
      }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      user: currentUser
    });

  } catch (error) {
    console.error('Current user API error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to get current user' },
      { status: 500 }
    );
  }
}