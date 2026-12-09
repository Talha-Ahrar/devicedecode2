// app/api/dashboard/benchmark/manual/route.js
// API for manually entering benchmark scores for mobiles
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verify } from 'jsonwebtoken';
import { ObjectId } from 'mongodb';

async function verifyToken(request) {
  const token = request.cookies.get('token')?.value;
  if (!token) return null;

  try {
    const decoded = verify(token, process.env.JWT_SECRET);
    return { userId: decoded.userId, email: decoded.email };
  } catch (error) {
    return null;
  }
}

// GET - Search mobiles for manual entry
export async function GET(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const mobileId = searchParams.get('mobileId');

    // Get single mobile with benchmark
    if (mobileId) {
      const mobile = await db.collection('mobiles').findOne({ _id: new ObjectId(mobileId) });
      if (!mobile) {
        return NextResponse.json({ success: false, error: 'Mobile not found' }, { status: 404 });
      }

      const benchmark = await db.collection('mobileBenchmarks').findOne({ mobileId: mobile._id });

      return NextResponse.json({
        success: true,
        data: {
          mobile: {
            _id: mobile._id,
            brand: mobile.brand,
            model: mobile.model,
            slug: mobile.slug,
            headerImage: mobile.headerImage,
            sections: mobile.sections,
            ramStorage: mobile.ramStorage
          },
          benchmark: benchmark || null
        }
      });
    }

    // Search mobiles
    if (search.length < 2) {
      return NextResponse.json({
        success: true,
        data: { mobiles: [] }
      });
    }

    const mobiles = await db.collection('mobiles')
      .find({
        isActive: true,
        $or: [
          { brand: new RegExp(search, 'i') },
          { model: new RegExp(search, 'i') },
          { slug: new RegExp(search, 'i') }
        ]
      })
      .project({
        _id: 1,
        brand: 1,
        model: 1,
        slug: 1,
        headerImage: 1
      })
      .limit(20)
      .toArray();

    // Get benchmark status for each
    const mobileIds = mobiles.map(m => m._id);
    const benchmarks = await db.collection('mobileBenchmarks')
      .find({ mobileId: { $in: mobileIds } })
      .project({ mobileId: 1, scores: 1 })
      .toArray();

    const benchmarkMap = {};
    benchmarks.forEach(b => {
      benchmarkMap[b.mobileId.toString()] = b.scores?.overall;
    });

    const mobilesWithScore = mobiles.map(m => ({
      ...m,
      currentScore: benchmarkMap[m._id.toString()] || null
    }));

    return NextResponse.json({
      success: true,
      data: { mobiles: mobilesWithScore }
    });
  } catch (error) {
    console.error('GET manual error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST - Save manual benchmark entry
export async function POST(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { mobileId, scores, specs, notes } = body;

    if (!mobileId) {
      return NextResponse.json({ success: false, error: 'Mobile ID required' }, { status: 400 });
    }

    const db = await connectDB();

    // Get mobile
    const mobile = await db.collection('mobiles').findOne({ _id: new ObjectId(mobileId) });
    if (!mobile) {
      return NextResponse.json({ success: false, error: 'Mobile not found' }, { status: 404 });
    }

    // Calculate overall score from individual scores (removed battery, camera, charger)
    const weights = {
      chipset: 0.29,
      cpu: 0.11,
      gpu: 0.14,
      display: 0.17,
      build: 0.14,
      ram: 0.15
    };

    let overall = 0;
    let totalWeight = 0;

    for (const [key, weight] of Object.entries(weights)) {
      if (scores[key] !== undefined && scores[key] !== null) {
        overall += scores[key] * weight;
        totalWeight += weight;
      }
    }

    // Normalize if not all weights are used
    if (totalWeight > 0 && totalWeight < 1) {
      overall = overall / totalWeight;
    }

    scores.overall = Math.round(overall);

    // Detect device type
    const slug = (mobile.slug || '').toLowerCase();
    const brand = (mobile.brand || '').toLowerCase();
    let deviceType = 'android';
    if (brand === 'apple' || slug.includes('iphone')) {
      deviceType = slug.includes('ipad') ? 'tablet' : 'apple';
    } else if (['tab', 'pad', 'tablet', 'fold'].some(k => slug.includes(k))) {
      deviceType = 'tablet';
    }

    // Build benchmark document
    const benchmarkDoc = {
      mobileId: mobile._id,
      mobileSlug: mobile.slug,
      deviceType,
      mobile: {
        brand: mobile.brand,
        model: mobile.model,
        headerImage: mobile.headerImage,
        releaseDate: mobile.releaseDate,
        ramStorage: mobile.ramStorage
      },
      scores,
      manualSpecs: specs || {},
      notes: notes || '',
      isManualEntry: true,
      manualOverride: true,
      analyzedAt: new Date(),
      analyzedBy: userData.userId,
      updatedAt: new Date(),
      updatedBy: userData.userId
    };

    await db.collection('mobileBenchmarks').updateOne(
      { mobileId: mobile._id },
      { $set: benchmarkDoc },
      { upsert: true }
    );

    return NextResponse.json({
      success: true,
      message: `Saved benchmark for ${mobile.brand} ${mobile.model}`,
      data: {
        mobileId: mobile._id,
        scores
      }
    });
  } catch (error) {
    console.error('POST manual error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE - Remove manual benchmark
export async function DELETE(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const mobileId = searchParams.get('mobileId');

    if (!mobileId) {
      return NextResponse.json({ success: false, error: 'Mobile ID required' }, { status: 400 });
    }

    const db = await connectDB();
    const result = await db.collection('mobileBenchmarks').deleteOne({
      mobileId: new ObjectId(mobileId)
    });

    if (result.deletedCount === 0) {
      return NextResponse.json({ success: false, error: 'Benchmark not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Benchmark deleted'
    });
  } catch (error) {
    console.error('DELETE manual error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
