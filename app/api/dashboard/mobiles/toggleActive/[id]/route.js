// app/api/dashboard/mobiles/toggleActive/[id]/route.js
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

async function ensureCollection(db, collectionName) {
  const collections = await db.listCollections().toArray();
  if (!collections.some(col => col.name === collectionName)) {
    await db.createCollection(collectionName);
  }
}

export async function PUT(request, { params }) {
  try {
    // Await params before using
    const resolvedParams = await params;
    
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ 
        success: false, 
        error: 'Unauthorized' 
      }, { status: 401 });
    }

    const db = await connectDB();
    await ensureCollection(db, 'mobiles');

    // Validate the mobile ID
    if (!ObjectId.isValid(resolvedParams.id)) {
      return NextResponse.json({
        success: false,
        error: 'Invalid mobile ID format'
      }, { status: 400 });
    }

    // Find the mobile
    const mobile = await db.collection('mobiles').findOne({ _id: new ObjectId(resolvedParams.id) });

    if (!mobile) {
      return NextResponse.json({
        success: false,
        error: 'Mobile not found'
      }, { status: 404 });
    }

    // Toggle the active status
    const newStatus = !mobile.isActive;
    const successMessage = newStatus ? 
      `${mobile.brand} ${mobile.model} has been activated successfully.` :
      `${mobile.brand} ${mobile.model} has been deactivated successfully.`;

    const result = await db.collection('mobiles').updateOne(
      { _id: new ObjectId(resolvedParams.id) },
      {
        $set: {
          isActive: newStatus,
          updatedAt: new Date()
        }
      }
    );

    if (result.modifiedCount === 0) {
      return NextResponse.json({
        success: false,
        error: 'Failed to update mobile status'
      }, { status: 500 });
    }

    return NextResponse.json({
      status: 'success',
      success: true,
      message: successMessage,
      data: {
        mobileId: resolvedParams.id,
        brand: mobile.brand,
        model: mobile.model,
        newStatus: newStatus,
        updatedAt: new Date()
      }
    });

  } catch (error) {
    console.error('PUT toggleActive error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Database operation failed',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined
      },
      { status: 500 }
    );
  }
}