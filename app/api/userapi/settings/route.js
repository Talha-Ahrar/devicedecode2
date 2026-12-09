import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { compare, hash } from 'bcryptjs';
import { ObjectId } from 'mongodb';

// Get user data
export async function GET(request) {
  try {
    const authData = request.headers.get('Authorization');
    if (!authData) {
      return NextResponse.json({ message: 'Authorization required' }, { status: 401 });
    }

    // Extract ID from "Bearer <ID>" or just "<ID>" depending on how you send it
    const userId = authData.startsWith('Bearer ') ? authData.split(' ')[1] : authData;

    const db = await connectDB();
    
    // Find user but exclude the password field
    const user = await db.collection('usersadmin').findOne(
      { _id: new ObjectId(userId) },
      { projection: { password: 0 } }
    );

    if (!user) {
      return NextResponse.json({ message: 'User not found' }, { status: 404 });
    }

    return NextResponse.json(user);
  } catch (error) {
    console.error('Get user error:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}

// Update user settings (Name or Password)
export async function PATCH(request) {
  try {
    const { userId, FullName, oldPassword, newPassword } = await request.json();

    if (!userId) {
      return NextResponse.json({ message: 'User ID is required' }, { status: 400 });
    }

    const db = await connectDB();
    const user = await db.collection('usersadmin').findOne({ _id: new ObjectId(userId) });

    if (!user) {
      return NextResponse.json({ message: 'User not found' }, { status: 404 });
    }

    // --- Handle Password Update ---
    if (oldPassword || newPassword) {
      // 1. Check if both fields are present
      if (!oldPassword || !newPassword) {
         return NextResponse.json({ message: 'Both old and new passwords are required' }, { status: 400 });
      }

      // 2. Verify Old Password
      const isValidPassword = await compare(oldPassword, user.password);
      if (!isValidPassword) {
        return NextResponse.json({ message: 'The current password you entered is incorrect' }, { status: 400 });
      }
      
      // 3. Hash New Password
      const hashedPassword = await hash(newPassword, 12);

      // 4. Update DB
      await db.collection('usersadmin').updateOne(
        { _id: new ObjectId(userId) },
        { 
          $set: { 
            password: hashedPassword,
            lastModified: new Date()
          } 
        }
      );
      
      return NextResponse.json({ message: 'Password updated successfully' });
    }

    // --- Handle Full Name Update ---
    if (FullName) {
      await db.collection('usersadmin').updateOne(
        { _id: new ObjectId(userId) },
        { 
          $set: { 
            FullName,
            lastModified: new Date()
          } 
        }
      );

      // Fetch updated user to return to frontend
      const updatedUser = await db.collection('usersadmin').findOne(
        { _id: new ObjectId(userId) },
        { projection: { password: 0 } }
      );

      return NextResponse.json({ 
        message: 'Full name updated successfully',
        user: updatedUser
      });
    }

    return NextResponse.json({ message: 'No changes provided' }, { status: 400 });

  } catch (error) {
    console.error('Update settings error:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}