// app/api/dashboard/mobiles/savemobile/route.js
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

export async function POST(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    await ensureCollection(db, 'mobiles');
    
    // Get the mobile data from request body
    const mobileData = await request.json();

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

    // Check if mobile with same brand and model exists
    const existingMobile = await db.collection('mobiles').findOne({
      brand: mobileData.brand,
      model: mobileData.model,
      isActive: true
    });

    if (existingMobile) {
      return NextResponse.json({ 
        success: false, 
        error: `Mobile ${mobileData.brand} ${mobileData.model} already exists` 
      }, { status: 400 });
    }

    // Prepare the document to be inserted
    const now = new Date();
    const document = {
      ...mobileData,
      createdBy: new ObjectId(userData.userId),
      createdAt: now,
      updatedBy: new ObjectId(userData.userId),
      updatedAt: now,
      isActive: true,
      // Initialize views and favorites if not provided
      views: mobileData.views || { default: 0 },
      favorites: mobileData.favorites || { default: 0 }
    };

    // Insert into database
    const result = await db.collection('mobiles').insertOne(document);

    if (!result.insertedId) {
      return NextResponse.json({ 
        success: false, 
        error: 'Failed to save mobile data' 
      }, { status: 400 });
    }

    await autoBenchmarkMobile(db, { ...document, _id: result.insertedId }, userData.userId);

    return NextResponse.json({ 
      success: true, 
      message: `${mobileData.brand} ${mobileData.model} saved successfully`,
      mobileId: result.insertedId 
    }, { status: 201 });

  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      { success: false, error: 'Database operation failed' },
      { status: 500 }
    );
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
    
    // Get the mobile data and ID from request body
    const { mobileId, ...updateData } = await request.json();

    if (!mobileId) {
      return NextResponse.json({ 
        success: false, 
        error: 'Mobile ID is required' 
      }, { status: 400 });
    }

    // Basic validation
    if (!updateData.brand || !updateData.model) {
      return NextResponse.json({ 
        success: false, 
        error: 'Brand and model are required fields' 
      }, { status: 400 });
    }

    // Check if another mobile with same brand and model exists
    const existingMobile = await db.collection('mobiles').findOne({
      _id: { $ne: new ObjectId(mobileId) },
      brand: updateData.brand,
      model: updateData.model,
      isActive: true
    });

    if (existingMobile) {
      return NextResponse.json({ 
        success: false, 
        error: `Mobile ${updateData.brand} ${updateData.model} already exists` 
      }, { status: 400 });
    }

    // Prepare the update document
    const now = new Date();
    const updateDocument = {
      $set: {
        ...updateData,
        updatedBy: new ObjectId(userData.userId),
        updatedAt: now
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

    const updatedMobile = await db.collection('mobiles').findOne({ _id: new ObjectId(mobileId) });
    if (updatedMobile) {
      await autoBenchmarkMobile(db, updatedMobile, userData.userId);
    }

    return NextResponse.json({ 
      success: true, 
      message: `${updateData.brand} ${updateData.model} updated successfully` 
    });

  } catch (error) {
    console.error('PUT error:', error);
    return NextResponse.json(
      { success: false, error: 'Database operation failed' },
      { status: 500 }
    );
  }
}