// app/api/dashboard/benchmark/scores/route.js
// API for managing mobile benchmark scores
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verify } from 'jsonwebtoken';
import { ObjectId } from 'mongodb';
import { analyzeMobileForBenchmark } from '@/lib/ollama';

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

/**
 * Detect device type from slug or brand name
 * Returns: 'android' | 'apple' | 'tablet'
 */
function detectDeviceType(mobile) {
  const slug = (mobile.slug || '').toLowerCase();
  const brand = (mobile.brand || '').toLowerCase();
  const model = (mobile.model || '').toLowerCase();

  // Apple devices detection
  if (brand === 'apple' || slug.includes('iphone') || slug.includes('apple')) {
    // Check if it's an iPad (tablet)
    if (slug.includes('ipad') || model.includes('ipad')) {
      return 'tablet';
    }
    return 'apple';
  }

  // Tablet detection from slug/model keywords
  const tabletKeywords = ['tab', 'pad', 'tablet', 'fold', 'flip', 'mate-x', 'galaxy-z', 'xiaomi-pad', 'redmi-pad', 'realme-pad', 'oppo-pad', 'oneplus-pad', 'lenovo-tab', 'samsung-tab', 'huawei-matepad'];
  for (const keyword of tabletKeywords) {
    if (slug.includes(keyword) || model.includes(keyword)) {
      return 'tablet';
    }
  }

  // Default to android for all other devices
  return 'android';
}

// GET - Get benchmark scores with filters
export async function GET(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    await ensureCollection(db, 'mobileBenchmarks');

    const { searchParams } = new URL(request.url);

    // Filters
    const search = searchParams.get('search')?.trim() || '';
    const brand = searchParams.get('brand')?.trim() || '';
    const chipset = searchParams.get('chipset')?.trim() || '';
    const tier = searchParams.get('tier')?.trim() || '';
    const deviceType = searchParams.get('deviceType')?.trim() || ''; // 'android', 'apple', 'tablet'
    const sortBy = searchParams.get('sortBy') || 'overall';
    const sortOrder = searchParams.get('sortOrder') || 'desc';
    const minScore = parseInt(searchParams.get('minScore')) || 0;
    const maxScore = parseInt(searchParams.get('maxScore')) || 100;

    // Pagination
    let page = parseInt(searchParams.get('page')) || 1;
    let limit = parseInt(searchParams.get('limit')) || 20;
    page = Math.max(1, page);
    limit = Math.min(Math.max(1, limit), 100);

    // Build query
    let query = {};

    if (search) {
      const searchRegex = new RegExp(search, 'i');
      query.$or = [
        { 'mobile.brand': searchRegex },
        { 'mobile.model': searchRegex },
        { 'normalizedSpecs.chipset': searchRegex },
        { tags: { $in: [searchRegex] } }
      ];
    }

    if (brand) {
      query['mobile.brand'] = new RegExp(`^${brand}$`, 'i');
    }

    if (chipset) {
      query['normalizedSpecs.chipset'] = new RegExp(chipset, 'i');
    }

    if (tier) {
      query['normalizedSpecs.chipsetTier'] = tier;
    }

    if (deviceType) {
      query.deviceType = deviceType;
    }

    // Score range filter
    const scoreField = `scores.${sortBy}`;
    query[scoreField] = { $gte: minScore, $lte: maxScore };

    const skip = (page - 1) * limit;
    const sortField = `scores.${sortBy}`;

    const [total, benchmarks] = await Promise.all([
      db.collection('mobileBenchmarks').countDocuments(query),
      db.collection('mobileBenchmarks')
        .find(query)
        .sort({ [sortField]: sortOrder === 'desc' ? -1 : 1 })
        .skip(skip)
        .limit(limit)
        .toArray()
    ]);

    // Get filter options
    const [brands, chipsets, tiers] = await Promise.all([
      db.collection('mobileBenchmarks').distinct('mobile.brand'),
      db.collection('mobileBenchmarks').distinct('normalizedSpecs.chipset'),
      db.collection('mobileBenchmarks').distinct('normalizedSpecs.chipsetTier')
    ]);

    // Get statistics
    const stats = await db.collection('mobileBenchmarks').aggregate([
      {
        $group: {
          _id: null,
          avgOverall: { $avg: '$scores.overall' },
          avgPerformance: { $avg: '$scores.performance' },
          avgCamera: { $avg: '$scores.camera' },
          avgBattery: { $avg: '$scores.battery' },
          avgDisplay: { $avg: '$scores.display' },
          avgBuild: { $avg: '$scores.build' },
          avgValue: { $avg: '$scores.value' },
          totalMobiles: { $sum: 1 }
        }
      }
    ]).toArray();

    // Get device type counts
    const deviceTypeCounts = await db.collection('mobileBenchmarks').aggregate([
      {
        $group: {
          _id: '$deviceType',
          count: { $sum: 1 }
        }
      }
    ]).toArray();

    const deviceTypeStats = {
      android: 0,
      apple: 0,
      tablet: 0
    };
    deviceTypeCounts.forEach(item => {
      if (item._id && deviceTypeStats.hasOwnProperty(item._id)) {
        deviceTypeStats[item._id] = item.count;
      }
    });

    return NextResponse.json({
      success: true,
      data: {
        benchmarks,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit)
        },
        filterOptions: {
          brands: brands.filter(Boolean).sort(),
          chipsets: chipsets.filter(Boolean).sort(),
          tiers: tiers.filter(Boolean)
        },
        statistics: stats[0] || {},
        deviceTypeStats
      }
    });
  } catch (error) {
    console.error('GET scores error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST - Analyze mobiles and generate benchmark scores
export async function POST(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { action, mobileIds, deleteOld, incrementalMode, filterDeviceType } = body;

    const db = await connectDB();
    await ensureCollection(db, 'mobileBenchmarks');
    await ensureCollection(db, 'benchmarkRules');
    await ensureCollection(db, 'benchmarkSettings');

    // Get AI settings
    const settings = await db.collection('benchmarkSettings').findOne({ type: 'ai_config' });
    const aiSettings = {
      ollamaUrl: settings?.ollamaUrl || 'http://localhost:11434',
      model: settings?.model || 'qwen3:8b'
    };

    // Get current rules
    const rulesDoc = await db.collection('benchmarkRules').findOne({ isActive: true, type: 'scoring_rules' });
    if (!rulesDoc) {
      return NextResponse.json({
        success: false,
        error: 'No benchmark rules found. Please generate rules first.'
      }, { status: 400 });
    }

    const rules = rulesDoc.rules;

    if (action === 'analyze_all') {
      // Delete old benchmarks if requested (only if not in incremental mode)
      if (deleteOld && !incrementalMode) {
        if (filterDeviceType) {
          // Only delete benchmarks for specific device type
          await db.collection('mobileBenchmarks').deleteMany({ deviceType: filterDeviceType });
        } else {
          await db.collection('mobileBenchmarks').deleteMany({});
        }
      }

      // Get all active mobiles
      let mobileQuery = { isActive: true };
      const mobiles = await db.collection('mobiles')
        .find(mobileQuery)
        .toArray();

      // If incremental mode, get existing benchmark IDs to skip
      let existingBenchmarkIds = new Set();
      if (incrementalMode) {
        const existingBenchmarks = await db.collection('mobileBenchmarks')
          .find({}, { projection: { mobileId: 1 } })
          .toArray();
        existingBenchmarkIds = new Set(existingBenchmarks.map(b => b.mobileId.toString()));
      }

      // Filter mobiles based on device type and incremental mode
      let mobilesToProcess = mobiles;
      if (filterDeviceType) {
        mobilesToProcess = mobiles.filter(m => detectDeviceType(m) === filterDeviceType);
      }
      if (incrementalMode) {
        mobilesToProcess = mobilesToProcess.filter(m => !existingBenchmarkIds.has(m._id.toString()));
      }

      const results = {
        total: mobilesToProcess.length,
        totalInDb: mobiles.length,
        skipped: incrementalMode ? (mobiles.length - mobilesToProcess.length) : 0,
        success: 0,
        failed: 0,
        unknownComponents: [],
        errors: [],
        processed: [] // Track each processed mobile for live updates
      };

      // Process one by one for better tracking (instead of batches)
      for (let i = 0; i < mobilesToProcess.length; i++) {
        const mobile = mobilesToProcess[i];
        const deviceType = detectDeviceType(mobile);

        try {
          const analysisResult = await analyzeMobileForBenchmark(mobile, rules, aiSettings);

          if (!analysisResult.success) {
            results.failed++;
            results.errors.push({
              mobileId: mobile._id,
              brand: mobile.brand,
              model: mobile.model,
              slug: mobile.slug,
              deviceType,
              error: analysisResult.error,
              rawResponse: analysisResult.rawResponse || null
            });
            results.processed.push({
              mobileId: mobile._id,
              brand: mobile.brand,
              model: mobile.model,
              deviceType,
              status: 'failed',
              error: analysisResult.error
            });
            continue;
          }

          // Save benchmark with device type
          const benchmarkDoc = {
            mobileId: mobile._id,
            mobileSlug: mobile.slug,
            deviceType, // Add device type
            mobile: {
              brand: mobile.brand,
              model: mobile.model,
              headerImage: mobile.headerImage,
              releaseDate: mobile.releaseDate,
              ramStorage: mobile.ramStorage,
              Price: mobile.Price
            },
            scores: analysisResult.data.scores,
            normalizedSpecs: analysisResult.data.normalizedSpecs,
            metaDescription: analysisResult.data.metaDescription,
            tags: analysisResult.data.tags,
            unknownComponents: analysisResult.data.unknownComponents || [],
            aiModel: analysisResult.model,
            rulesVersion: rules.version,
            analyzedAt: new Date(),
            analyzedBy: userData.userId
          };

          await db.collection('mobileBenchmarks').updateOne(
            { mobileId: mobile._id },
            { $set: benchmarkDoc },
            { upsert: true }
          );

          results.success++;
          results.processed.push({
            mobileId: mobile._id,
            brand: mobile.brand,
            model: mobile.model,
            deviceType,
            status: 'success',
            scores: analysisResult.data.scores
          });

          // Track unknown components
          if (analysisResult.data.unknownComponents?.length > 0) {
            results.unknownComponents.push(...analysisResult.data.unknownComponents);
          }
        } catch (err) {
          results.failed++;
          results.errors.push({
            mobileId: mobile._id,
            brand: mobile.brand,
            model: mobile.model,
            slug: mobile.slug,
            deviceType,
            error: err.message
          });
          results.processed.push({
            mobileId: mobile._id,
            brand: mobile.brand,
            model: mobile.model,
            deviceType,
            status: 'failed',
            error: err.message
          });
        }
      }

      // Update last benchmark time
      await db.collection('benchmarkSettings').updateOne(
        { type: 'ai_config' },
        { $set: { lastBenchmarkUpdate: new Date() } },
        { upsert: true }
      );

      // Save unknown components as pending inputs
      const uniqueUnknown = [...new Set(results.unknownComponents)];
      for (const component of uniqueUnknown) {
        await db.collection('benchmarkRules').updateOne(
          { type: 'pending_input', componentName: component },
          {
            $setOnInsert: {
              type: 'pending_input',
              componentType: 'chipset',
              componentName: component,
              question: `Please provide information about: ${component}`,
              createdAt: new Date(),
              createdBy: userData.userId
            }
          },
          { upsert: true }
        );
      }

      return NextResponse.json({
        success: true,
        data: results
      });
    }

    if (action === 'analyze_selected' && mobileIds?.length > 0) {
      const mobiles = await db.collection('mobiles')
        .find({ _id: { $in: mobileIds.map(id => new ObjectId(id)) } })
        .toArray();

      const results = {
        total: mobiles.length,
        success: 0,
        failed: 0,
        errors: [],
        processed: []
      };

      for (const mobile of mobiles) {
        const deviceType = detectDeviceType(mobile);

        try {
          const analysisResult = await analyzeMobileForBenchmark(mobile, rules, aiSettings);

          if (!analysisResult.success) {
            results.failed++;
            results.errors.push({
              mobileId: mobile._id,
              brand: mobile.brand,
              model: mobile.model,
              deviceType,
              error: analysisResult.error
            });
            results.processed.push({
              mobileId: mobile._id,
              brand: mobile.brand,
              model: mobile.model,
              deviceType,
              status: 'failed',
              error: analysisResult.error
            });
            continue;
          }

          const benchmarkDoc = {
            mobileId: mobile._id,
            mobileSlug: mobile.slug,
            deviceType,
            mobile: {
              brand: mobile.brand,
              model: mobile.model,
              headerImage: mobile.headerImage,
              releaseDate: mobile.releaseDate,
              ramStorage: mobile.ramStorage,
              Price: mobile.Price
            },
            scores: analysisResult.data.scores,
            normalizedSpecs: analysisResult.data.normalizedSpecs,
            metaDescription: analysisResult.data.metaDescription,
            tags: analysisResult.data.tags,
            unknownComponents: analysisResult.data.unknownComponents || [],
            aiModel: analysisResult.model,
            rulesVersion: rules.version,
            analyzedAt: new Date(),
            analyzedBy: userData.userId
          };

          await db.collection('mobileBenchmarks').updateOne(
            { mobileId: mobile._id },
            { $set: benchmarkDoc },
            { upsert: true }
          );

          results.success++;
          results.processed.push({
            mobileId: mobile._id,
            brand: mobile.brand,
            model: mobile.model,
            deviceType,
            status: 'success',
            scores: analysisResult.data.scores
          });
        } catch (err) {
          results.failed++;
          results.errors.push({
            mobileId: mobile._id,
            deviceType,
            error: err.message
          });
          results.processed.push({
            mobileId: mobile._id,
            brand: mobile.brand,
            model: mobile.model,
            deviceType,
            status: 'failed',
            error: err.message
          });
        }
      }

      return NextResponse.json({
        success: true,
        data: results
      });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('POST scores error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PUT - Update benchmark manually
export async function PUT(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { benchmarkId, updates } = body;

    const db = await connectDB();

    await db.collection('mobileBenchmarks').updateOne(
      { _id: new ObjectId(benchmarkId) },
      {
        $set: {
          ...updates,
          updatedAt: new Date(),
          updatedBy: userData.userId
        }
      }
    );

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('PUT scores error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE - Delete benchmarks
export async function DELETE(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const deleteAll = searchParams.get('deleteAll') === 'true';

    const db = await connectDB();

    if (deleteAll) {
      await db.collection('mobileBenchmarks').deleteMany({});
      return NextResponse.json({ success: true, message: 'All benchmarks deleted' });
    }

    if (id) {
      await db.collection('mobileBenchmarks').deleteOne({ _id: new ObjectId(id) });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: 'No id or deleteAll specified' }, { status: 400 });
  } catch (error) {
    console.error('DELETE scores error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
