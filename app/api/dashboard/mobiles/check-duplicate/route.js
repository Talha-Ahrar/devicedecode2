// app/api/dashboard/mobiles/check-duplicate/route.js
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

export async function POST(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    const { brand, model, excludeId } = await request.json();

    // Validate input
    if (!brand || !model) {
      return NextResponse.json({ 
        success: false, 
        error: 'Brand and model are required' 
      }, { status: 400 });
    }

    // Build query to check for duplicate
    const query = {
      brand: { $regex: new RegExp(`^${brand.trim()}$`, 'i') }, // Case-insensitive exact match
      model: { $regex: new RegExp(`^${model.trim()}$`, 'i') }  // Case-insensitive exact match
    };

    // If excludeId is provided (for edit mode), exclude that document
    if (excludeId) {
      try {
        query._id = { $ne: new ObjectId(excludeId) };
      } catch (error) {
        return NextResponse.json({ 
          success: false, 
          error: 'Invalid mobile ID format' 
        }, { status: 400 });
      }
    }

    // Check if mobile exists
    const existingMobile = await db.collection('mobiles').findOne(query, {
      projection: { _id: 1, brand: 1, model: 1, isActive: 1, createdAt: 1 }
    });

    if (existingMobile) {
      return NextResponse.json({
        success: true,
        exists: true,
        message: `Mobile "${brand} ${model}" already exists`,
        mobile: {
          id: existingMobile._id,
          brand: existingMobile.brand,
          model: existingMobile.model,
          isActive: existingMobile.isActive,
          createdAt: existingMobile.createdAt
        }
      });
    } else {
      return NextResponse.json({
        success: true,
        exists: false,
        message: `Mobile "${brand} ${model}" is available`
      });
    }

  } catch (error) {
    console.error('Check duplicate error:', error);
    return NextResponse.json(
      { success: false, error: 'Database operation failed' },
      { status: 500 }
    );
  }
}