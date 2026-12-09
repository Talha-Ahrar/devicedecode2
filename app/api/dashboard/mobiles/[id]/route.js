// app/api/dashboard/mobiles/[id]/route.js
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { verify } from 'jsonwebtoken';
import {
  calculateBenchmarkScores,
  detectBenchmarkDeviceType,
  extractBenchmarkSpecs
} from '@/lib/benchmarkScoring';

async function autoBenchmarkMobile(db, mobile, userId) {
  const rulesDoc = await db.collection('benchmarkRules')
    .findOne({ isActive: true, type: 'scoring_rules' });
  if (!rulesDoc) return null;
  const specs = extractBenchmarkSpecs(mobile);
  const result = calculateBenchmarkScores(specs, rulesDoc.rules, detectBenchmarkDeviceType(mobile));
  await db.collection('mobileBenchmarks').updateOne(
    { mobileId: mobile._id },
    {
      $set: {
        mobileId: mobile._id,
        mobileSlug: mobile.slug,
        deviceType: detectBenchmarkDeviceType(mobile),
        mobile: {
          brand: mobile.brand,
          model: mobile.model,
          headerImage: mobile.headerImage,
          releaseDate: mobile.releaseDate,
          ramStorage: mobile.ramStorage
        },
        extractedSpecs: specs,
        scores: result.scores,
        mismatches: result.mismatches,
        rulesVersion: rulesDoc.version,
        analyzedAt: new Date(),
        analyzedBy: userId,
        useAI: false
      }
    },
    { upsert: true }
  );
  return result;
}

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

export async function GET(request, { params }) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    await ensureCollection(db, 'mobiles');
    
    // Await params before accessing its properties
    const { id } = await params;
    
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: 'Invalid mobile ID' }, { status: 400 });
    }

    const mobile = await db.collection('mobiles').findOne({
      _id: new ObjectId(id)
    });

    if (!mobile) {
      return NextResponse.json({ success: false, error: 'Mobile not found' }, { status: 404 });
    }

    return NextResponse.json({ success: true, mobile });

  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { success: false, error: 'Database operation failed' },
      { status: 500 }
    );
  }
}

export async function PUT(request, { params }) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    await ensureCollection(db, 'mobiles');
    
    // Await params before accessing its properties
    const { id } = await params;
    
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: 'Invalid mobile ID' }, { status: 400 });
    }

    const mobileData = await request.json();

    // Basic validation
    if (!mobileData.brand || !mobileData.model) {
      return NextResponse.json({ success: false, error: 'Brand and model are required' }, { status: 400 });
    }

    // Check if mobile exists
    const existingMobile = await db.collection('mobiles').findOne({
      _id: new ObjectId(id)
    });

    if (!existingMobile) {
      return NextResponse.json({ success: false, error: 'Mobile not found' }, { status: 404 });
    }

    // Check for duplicate brand/model combination (excluding current mobile)
    const duplicateMobile = await db.collection('mobiles').findOne({
      _id: { $ne: new ObjectId(id) },
      brand: mobileData.brand,
      model: mobileData.model
    });

    if (duplicateMobile) {
      return NextResponse.json(
        { success: false, error: `Mobile ${mobileData.brand} ${mobileData.model} already exists` },
        { status: 400 }
      );
    }
    
    // Prepare update data (remove _id if present)
    const { _id, ...updateData } = mobileData;
    
    // Add update metadata
    updateData.updatedAt = new Date();
    updateData.updatedBy = new ObjectId(userData.userId);

    // Perform update
    const result = await db.collection('mobiles').updateOne(
      { _id: new ObjectId(id) },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ success: false, error: 'Mobile not found' }, { status: 404 });
    }

    const updatedMobile = await db.collection('mobiles').findOne({ _id: new ObjectId(id) });
    if (updatedMobile) await autoBenchmarkMobile(db, updatedMobile, userData.userId);

    return NextResponse.json({
      success: true,
      message: `${mobileData.brand} ${mobileData.model} updated successfully`
    });

  } catch (error) {
    console.error('PUT error:', error);
    return NextResponse.json(
      { success: false, error: 'Database operation failed' },
      { status: 500 }
    );
  }
}

export async function DELETE(request, { params }) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    await ensureCollection(db, 'mobiles');
    
    // Await params before accessing its properties
    const { id } = await params;
    
    if (!ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: 'Invalid mobile ID' }, { status: 400 });
    }

    // Check if mobile exists
    const existingMobile = await db.collection('mobiles').findOne({
      _id: new ObjectId(id)
    });

    if (!existingMobile) {
      return NextResponse.json({ success: false, error: 'Mobile not found' }, { status: 404 });
    }

    // Soft delete - set isActive to false
    const result = await db.collection('mobiles').updateOne(
      { _id: new ObjectId(id) },
      { 
        $set: { 
          isActive: false,
          updatedBy: new ObjectId(userData.userId),
          updatedAt: new Date(),
          deletedAt: new Date()
        } 
      }
    );

    if (result.modifiedCount === 0) {
      return NextResponse.json({ success: false, error: 'Failed to delete mobile' }, { status: 400 });
    }

    return NextResponse.json({
      success: true,
      message: `${existingMobile.brand} ${existingMobile.model} deleted successfully`
    });

  } catch (error) {
    console.error('DELETE error:', error);
    return NextResponse.json(
      { success: false, error: 'Database operation failed' },
      { status: 500 }
    );
  }
}