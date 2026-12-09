// app/api/dashboard/mobile-specs/route.js
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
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

async function ensureCollection(db, collectionName) {
  const collections = await db.listCollections().toArray();
  if (!collections.some(col => col.name === collectionName)) {
    await db.createCollection(collectionName);
  }
}

export async function GET(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    await ensureCollection(db, 'mobilespecs');
    
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    if (action === 'list') {
      const categories = await db.collection('mobilespecs')
        .find({})
        .sort({ createdAt: -1 })
        .toArray();
      
      return NextResponse.json({ success: true, categories });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { success: false, error: 'Database operation failed' }, 
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    await ensureCollection(db, 'mobilespecs');
    
    const data = await request.json();
    const { action } = data;

    switch (action) {
      case 'create': {
        const { name, subnames, isActive } = data;

        if (!name || !Array.isArray(subnames) || subnames.length === 0) {
          return NextResponse.json(
            { success: false, error: 'Category name and at least one sub-specification are required' },
            { status: 400 }
          );
        }

        const existingCategory = await db.collection('mobilespecs').findOne({ name });
        if (existingCategory) {
          return NextResponse.json(
            { success: false, error: 'Category already exists' },
            { status: 400 }
          );
        }

        const category = await db.collection('mobilespecs').insertOne({
          name,
          subnames,
          isActive: isActive ?? true,
          createdBy: new ObjectId(userData.userId),
          createdAt: new Date(),
          updatedAt: new Date()
        });

        return NextResponse.json(
          { 
            success: true, 
            message: 'Category created successfully',
            category: {
              _id: category.insertedId,
              name,
              subnames,
              isActive: isActive ?? true,
              createdBy: userData.userId,
              createdAt: new Date(),
              updatedAt: new Date()
            }
          },
          { status: 201 }
        );
      }

      case 'updateStatus': {
        const { categoryId, isActive } = data;

        if (!categoryId || typeof isActive !== 'boolean') {
          return NextResponse.json(
            { success: false, error: 'Invalid category ID or status' },
            { status: 400 }
          );
        }

        const result = await db.collection('mobilespecs').findOneAndUpdate(
          { _id: new ObjectId(categoryId) },
          { 
            $set: { 
              isActive,
              updatedAt: new Date(),
              updatedBy: new ObjectId(userData.userId)
            } 
          },
          { returnDocument: 'after' }
        );

        if (!result) {
          return NextResponse.json(
            { success: false, error: 'Category not found' },
            { status: 404 }
          );
        }

        return NextResponse.json({ 
          success: true, 
          message: 'Category status updated',
          category: result
        });
      }

      case 'update': {
        const { categoryId, name, subnames, isActive } = data;

        if (!categoryId || !name || !Array.isArray(subnames) || subnames.length === 0) {
          return NextResponse.json(
            { success: false, error: 'Invalid update data' },
            { status: 400 }
          );
        }

        const existingCategory = await db.collection('mobilespecs').findOne({
          name,
          _id: { $ne: new ObjectId(categoryId) }
        });

        if (existingCategory) {
          return NextResponse.json(
            { success: false, error: 'Category name already exists' },
            { status: 400 }
          );
        }

        const result = await db.collection('mobilespecs').findOneAndUpdate(
          { _id: new ObjectId(categoryId) },
          {
            $set: {
              name,
              subnames,
              isActive,
              updatedAt: new Date(),
              updatedBy: new ObjectId(userData.userId)
            }
          },
          { returnDocument: 'after' }
        );

        if (!result) {
          return NextResponse.json(
            { success: false, error: 'Category not found' },
            { status: 404 }
          );
        }

        return NextResponse.json({
          success: true,
          message: 'Category updated successfully',
          category: result
        });
      }

      case 'delete': {
        const { categoryId } = data;

        if (!categoryId) {
          return NextResponse.json(
            { success: false, error: 'Category ID is required' },
            { status: 400 }
          );
        }

        const result = await db.collection('mobilespecs').deleteOne({
          _id: new ObjectId(categoryId)
        });

        if (result.deletedCount === 0) {
          return NextResponse.json(
            { success: false, error: 'Category not found' },
            { status: 404 }
          );
        }

        return NextResponse.json({
          success: true,
          message: 'Category deleted successfully'
        });
      }

      default:
        return NextResponse.json(
          { success: false, error: 'Invalid action' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      { success: false, error: 'Database operation failed' }, 
      { status: 500 }
    );
  }
}