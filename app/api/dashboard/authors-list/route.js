// app/api/dashboard/authors-list/route.js
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verify } from 'jsonwebtoken';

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

    // Get all authors from both collections
    const [xadmins, usersadmin] = await Promise.all([
      // Get xadmins (admin/superuser roles)
      db.collection('xadmins').find(
        { isActive: true },
        { 
          projection: { 
            _id: 1, 
            email: 1, 
            role: 1, 
            isActive: 1 
          } 
        }
      ).sort({ email: 1 }).toArray(),
      
      // Get usersadmin (editor roles)
      db.collection('usersadmin').find(
        { isActive: true },
        { 
          projection: { 
            _id: 1, 
            username: 1, 
            FullName: 1, 
            email: 1, 
            isActive: 1 
          } 
        }
      ).sort({ FullName: 1, username: 1 }).toArray()
    ]);

    // Format authors list
    const authors = [];

    // Add xadmins
    xadmins.forEach(admin => {
      authors.push({
        id: admin._id.toString(),
        name: admin.email.split('@')[0] || admin.email,
        email: admin.email,
        type: admin.role || 'admin',
        collection: 'xadmins',
        isActive: admin.isActive,
        displayName: `${admin.email.split('@')[0]} (${admin.role || 'admin'})`
      });
    });

    // Add usersadmin
    usersadmin.forEach(user => {
      authors.push({
        id: user._id.toString(),
        name: user.FullName || user.username || user.email,
        email: user.email,
        username: user.username,
        type: 'editor',
        collection: 'usersadmin',
        isActive: user.isActive,
        displayName: `${user.FullName || user.username} (editor)`
      });
    });

    // Sort all authors by name
    authors.sort((a, b) => a.name.localeCompare(b.name));

    return NextResponse.json({
      success: true,
      authors: authors,
      totalCount: authors.length,
      summary: {
        xadmins: xadmins.length,
        usersadmin: usersadmin.length,
        total: authors.length
      }
    });

  } catch (error) {
    console.error('Authors list API error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch authors list',
        details: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      },
      { status: 500 }
    );
  }
}