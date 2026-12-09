// app/api/dashboard/mobiles/updatemobile/route.js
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
  const result = calculateBenchmarkScores(
    specs,
    rulesDoc.rules,
    detectBenchmarkDeviceType(mobile)
  );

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

export async function PUT(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    await ensureCollection(db, 'mobiles');
    
    // Get the mobile data from request body
    const requestData = await request.json();
    const { mobileId, ...mobileData } = requestData;

    // Validate mobileId is provided
    if (!mobileId) {
      return NextResponse.json({ 
        success: false, 
        error: 'Mobile ID is required for update' 
      }, { status: 400 });
    }

    // Validate mobileId format
    if (!ObjectId.isValid(mobileId)) {
      return NextResponse.json({ 
        success: false, 
        error: 'Invalid mobile ID format' 
      }, { status: 400 });
    }

    // Validate required fields
    if (!mobileData.brand || !mobileData.model) {
      return NextResponse.json({ 
        success: false, 
        error: 'Brand and model are required fields' 
      }, { status: 400 });
    }

    if (!mobileData.headerImage) {
      return NextResponse.json({ 
        success: false, 
        error: 'Header image is required' 
      }, { status: 400 });
    }

    if (!mobileData.seoTitle || !mobileData.metaDescription) {
      return NextResponse.json({ 
        success: false, 
        error: 'SEO title and meta description are required' 
      }, { status: 400 });
    }

    // Validate RAM/Storage
    if (!mobileData.ramStorage || mobileData.ramStorage.length === 0) {
      return NextResponse.json({ 
        success: false, 
        error: 'At least one RAM/Storage configuration is required' 
      }, { status: 400 });
    }

    // Validate each RAM/Storage entry
    for (const rs of mobileData.ramStorage) {
      if (!rs.ram || !rs.storage || rs.ram <= 0 || rs.storage <= 0) {
        return NextResponse.json({ 
          success: false, 
          error: 'All RAM/Storage configurations must have valid positive values' 
        }, { status: 400 });
      }
    }

    // Validate Price
    if (!mobileData.Price || mobileData.Price.length === 0) {
      return NextResponse.json({ 
        success: false, 
        error: 'At least one price entry is required' 
      }, { status: 400 });
    }

    // Validate each price entry
    for (const price of mobileData.Price) {
      if (!price.price || !price.description) {
        return NextResponse.json({ 
          success: false, 
          error: 'All price entries must have price and description' 
        }, { status: 400 });
      }
    }

    // Validate Sections
    for (const [sectionName, specifications] of Object.entries(mobileData.sections)) {
      for (const spec of specifications) {
        if (!spec.title?.trim() || !spec.description?.trim()) {
          return NextResponse.json({ 
            success: false, 
            error: `Please fill all fields in ${sectionName} section` 
          }, { status: 400 });
        }
      }
    }

    if (mobileData.releaseDate === 'Coming Soon' && !mobileData.expectedReleaseDate) {
      return NextResponse.json({ 
        success: false, 
        error: 'Please provide an expected release date' 
      }, { status: 400 });
    }

    // Check if mobile exists
    const existingMobile = await db.collection('mobiles').findOne({
      _id: new ObjectId(mobileId)
    });

    if (!existingMobile) {
      return NextResponse.json({ 
        success: false, 
        error: 'Mobile not found' 
      }, { status: 404 });
    }

    // Check if another mobile with same brand and model exists (excluding current mobile)
    const duplicateMobile = await db.collection('mobiles').findOne({
      _id: { $ne: new ObjectId(mobileId) },
      brand: mobileData.brand,
      model: mobileData.model,
      isActive: true
    });

    if (duplicateMobile) {
      return NextResponse.json({ 
        success: false, 
        error: `Mobile ${mobileData.brand} ${mobileData.model} already exists` 
      }, { status: 400 });
    }

    // Remove immutable fields from mobileData to prevent MongoDB error
    const { _id, createdAt, createdBy, ...updateFields } = mobileData;

    // Prepare the update document
    const now = new Date();
    const updateDocument = {
      $set: {
        ...updateFields,
        updatedBy: new ObjectId(userData.userId),
        updatedAt: now,
        // Preserve original creation info
        createdBy: existingMobile.createdBy,
        createdAt: existingMobile.createdAt
      }
    };

    // Update in database
    const result = await db.collection('mobiles').updateOne(
      { _id: new ObjectId(mobileId) },
      updateDocument
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ 
        success: false, 
        error: 'Mobile not found' 
      }, { status: 404 });
    }

    if (result.modifiedCount === 0) {
      const unchangedMobile = await db.collection('mobiles').findOne({ _id: new ObjectId(mobileId) });
      if (unchangedMobile) await autoBenchmarkMobile(db, unchangedMobile, userData.userId);
      return NextResponse.json({ 
        success: true, 
        message: 'No changes were detected in the mobile data',
        warning: true
      });
    }

    const updatedMobile = await db.collection('mobiles').findOne({ _id: new ObjectId(mobileId) });
    if (updatedMobile) await autoBenchmarkMobile(db, updatedMobile, userData.userId);

    return NextResponse.json({ 
      success: true, 
      message: `${mobileData.brand} ${mobileData.model} updated successfully`,
      modifiedCount: result.modifiedCount
    });

  } catch (error) {
    console.error('Update mobile error:', error);
    return NextResponse.json(
      { success: false, error: 'Database operation failed during update' },
      { status: 500 }
    );
  }
}