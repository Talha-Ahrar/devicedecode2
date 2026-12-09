// app/api/dashboard/benchmark/rules/route.js
// API for managing benchmark scoring rules (Chipset, CPU, GPU, Display, Battery, etc.)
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

// GET - Get current benchmark rules
export async function GET(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    await ensureCollection(db, 'benchmarkRules');

    // Get all rules sorted by date
    const rules = await db.collection('benchmarkRules')
      .find({ type: 'scoring_rules' })
      .sort({ updatedAt: -1 })
      .toArray();

    // Get the active/current rules
    const currentRules = await db.collection('benchmarkRules')
      .findOne({ isActive: true, type: 'scoring_rules' });

    // Get pending user inputs (components AI doesn't know)
    const pendingInputs = await db.collection('benchmarkRules')
      .find({ type: 'pending_input' })
      .toArray();

    // Get user info for who updated
    let updatedByName = null;
    if (currentRules?.createdBy) {
      const user = await db.collection('xadmins').findOne({ _id: new ObjectId(currentRules.createdBy) });
      updatedByName = user?.email || 'Unknown';
    }

    // Get benchmark stats
    const benchmarkStats = await db.collection('mobileBenchmarks').aggregate([
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          avgScore: { $avg: '$scores.overall' }
        }
      }
    ]).toArray();

    const totalMobiles = await db.collection('mobiles').countDocuments({ isActive: true });

    return NextResponse.json({
      success: true,
      data: {
        currentRules: currentRules || null,
        allRules: rules,
        pendingInputs,
        lastUpdate: currentRules?.updatedAt || currentRules?.createdAt || null,
        updatedBy: updatedByName,
        stats: {
          totalBenchmarks: benchmarkStats[0]?.total || 0,
          avgScore: benchmarkStats[0]?.avgScore || 0,
          totalMobiles,
          pendingCount: totalMobiles - (benchmarkStats[0]?.total || 0)
        }
      }
    });
  } catch (error) {
    console.error('GET rules error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST - Create new rule set or add individual rules
export async function POST(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { action, name, rules, makeActive, category, componentName, score, tier } = body;

    const db = await connectDB();
    await ensureCollection(db, 'benchmarkRules');

    // Create new complete rule set
    if (action === 'create') {
      if (!name || !rules) {
        return NextResponse.json({ success: false, error: 'Name and rules are required' }, { status: 400 });
      }

      // Deactivate all if making this active
      if (makeActive) {
        await db.collection('benchmarkRules').updateMany(
          { isActive: true, type: 'scoring_rules' },
          { $set: { isActive: false } }
        );
      }

      // Create new rule set
      const newRuleSet = {
        type: 'scoring_rules',
        name: name,
        rules: rules,
        isActive: makeActive || false,
        version: new Date().toISOString().split('T')[0],
        generatedBy: 'manual',
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: userData.userId,
        updatedBy: userData.userId
      };

      const result = await db.collection('benchmarkRules').insertOne(newRuleSet);

      return NextResponse.json({
        success: true,
        data: {
          ruleId: result.insertedId,
          message: `Rule set '${name}' created successfully`
        }
      });
    }

    // Add individual component rule (chipset, cpu, gpu, display, etc.)
    if (action === 'add_component') {
      if (!category || !componentName || score === undefined) {
        return NextResponse.json({
          success: false,
          error: 'Category, componentName, and score are required'
        }, { status: 400 });
      }

      // Get active rules
      const activeRules = await db.collection('benchmarkRules')
        .findOne({ isActive: true, type: 'scoring_rules' });

      if (!activeRules) {
        return NextResponse.json({
          success: false,
          error: 'No active rule set found. Create one first.'
        }, { status: 400 });
      }

      // Update the rules with new component
      const updatedRules = { ...activeRules.rules };
      if (!updatedRules[category]) {
        updatedRules[category] = {};
      }

      const normalizedName = componentName.toLowerCase().trim();
      updatedRules[category][normalizedName] = {
        score: parseInt(score),
        tier: tier || 'mid',
        addedAt: new Date().toISOString(),
        addedBy: userData.email
      };

      // Increment version to trigger recalculation
      const newVersion = `${new Date().toISOString().split('T')[0]}-${Date.now()}`;

      await db.collection('benchmarkRules').updateOne(
        { _id: activeRules._id },
        {
          $set: {
            rules: updatedRules,
            version: newVersion,
            updatedAt: new Date(),
            updatedBy: userData.userId
          }
        }
      );

      // Auto-recalculate affected benchmarks
      let affectedCount = 0;
      try {
        // Find benchmarks that might be affected by this component
        let specField = '';
        switch (category) {
          case 'chipsets': specField = 'extractedSpecs.chipset'; break;
          case 'gpus': specField = 'extractedSpecs.gpu'; break;
          case 'cpus': specField = 'extractedSpecs.cpu'; break;
          case 'displays': specField = 'extractedSpecs.displayType'; break;
          default: specField = `extractedSpecs.${category}`;
        }

        // Find and update affected benchmarks
        const affectedBenchmarks = await db.collection('mobileBenchmarks')
          .find({
            [specField]: new RegExp(normalizedName.split(' ').join('.*'), 'i')
          })
          .toArray();

        for (const benchmark of affectedBenchmarks) {
          // Recalculate score for this component
          const currentSpecs = benchmark.extractedSpecs || {};
          const currentScores = { ...benchmark.scores };

          // Update the score for this category
          if (category === 'chipsets') currentScores.chipset = parseInt(score);
          else if (category === 'gpus') currentScores.gpu = parseInt(score);
          else if (category === 'displays') currentScores.display = parseInt(score);

          // Recalculate overall score
          const weights = updatedRules.weights || {
            chipset: 0.20, cpu: 0.08, gpu: 0.10, display: 0.12, camera: 0.12,
            battery: 0.10, charger: 0.08, build: 0.10, ram: 0.10
          };

          currentScores.overall = Math.round(
            (currentScores.chipset || 50) * weights.chipset +
            (currentScores.cpu || 50) * weights.cpu +
            (currentScores.gpu || 50) * weights.gpu +
            (currentScores.display || 50) * weights.display +
            (currentScores.camera || 50) * weights.camera +
            (currentScores.battery || 50) * weights.battery +
            (currentScores.charger || 50) * weights.charger +
            (currentScores.build || 50) * weights.build +
            (currentScores.ram || 50) * weights.ram
          );

          // Remove this mismatch if it was previously unresolved
          await db.collection('mobileBenchmarks').updateOne(
            { _id: benchmark._id },
            {
              $set: {
                scores: currentScores,
                rulesVersion: newVersion,
                recalculatedAt: new Date()
              },
              $pull: {
                mismatches: { category, normalized: normalizedName }
              }
            }
          );
          affectedCount++;
        }
      } catch (err) {
        console.error('Auto-recalculate error:', err);
      }

      return NextResponse.json({
        success: true,
        message: `Added "${componentName}" to ${category} with score ${score}. Updated ${affectedCount} benchmarks.`,
        needsRecalculation: false,
        affectedBenchmarks: affectedCount
      });
    }

    // Initialize default rules
    if (action === 'init_default') {
      const defaultRules = getDefaultBenchmarkRules();

      // Deactivate existing
      await db.collection('benchmarkRules').updateMany(
        { type: 'scoring_rules' },
        { $set: { isActive: false } }
      );

      const result = await db.collection('benchmarkRules').insertOne({
        type: 'scoring_rules',
        name: 'Default Rules',
        rules: defaultRules,
        isActive: true,
        version: new Date().toISOString().split('T')[0],
        generatedBy: 'system',
        createdAt: new Date(),
        updatedAt: new Date(),
        createdBy: userData.userId
      });

      return NextResponse.json({
        success: true,
        data: {
          ruleId: result.insertedId,
          message: 'Default rules initialized'
        }
      });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('POST rules error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// PUT - Update, activate, or manage rule sets
export async function PUT(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { action, ruleId, rules, category, componentName, score, tier } = body;

    const db = await connectDB();
    await ensureCollection(db, 'benchmarkRules');

    // Update entire rule set
    if (action === 'update') {
      if (!ruleId || !rules) {
        return NextResponse.json({ success: false, error: 'Rule ID and rules are required' }, { status: 400 });
      }

      const result = await db.collection('benchmarkRules').updateOne(
        { _id: new ObjectId(ruleId), type: 'scoring_rules' },
        {
          $set: {
            rules: rules,
            updatedAt: new Date(),
            updatedBy: userData.userId
          }
        }
      );

      if (result.matchedCount === 0) {
        return NextResponse.json({ success: false, error: 'Rule set not found' }, { status: 404 });
      }

      return NextResponse.json({
        success: true,
        message: 'Rule set updated successfully'
      });
    }

    // Update individual component score
    if (action === 'update_component') {
      if (!category || !componentName || score === undefined) {
        return NextResponse.json({
          success: false,
          error: 'Category, componentName, and score are required'
        }, { status: 400 });
      }

      const activeRules = await db.collection('benchmarkRules')
        .findOne({ isActive: true, type: 'scoring_rules' });

      if (!activeRules) {
        return NextResponse.json({
          success: false,
          error: 'No active rule set found'
        }, { status: 400 });
      }

      const updatedRules = { ...activeRules.rules };
      const normalizedName = componentName.toLowerCase().trim();

      if (!updatedRules[category]) {
        updatedRules[category] = {};
      }

      updatedRules[category][normalizedName] = {
        score: parseInt(score),
        tier: tier || updatedRules[category][normalizedName]?.tier || 'mid',
        updatedAt: new Date().toISOString(),
        updatedBy: userData.email
      };

      // Increment version to trigger recalculation
      const newVersion = `${new Date().toISOString().split('T')[0]}-${Date.now()}`;

      await db.collection('benchmarkRules').updateOne(
        { _id: activeRules._id },
        {
          $set: {
            rules: updatedRules,
            version: newVersion,
            updatedAt: new Date(),
            updatedBy: userData.userId
          }
        }
      );

      // Auto-recalculate affected benchmarks
      let affectedCount = 0;
      try {
        let specField = '';
        switch (category) {
          case 'chipsets': specField = 'extractedSpecs.chipset'; break;
          case 'gpus': specField = 'extractedSpecs.gpu'; break;
          case 'cpus': specField = 'extractedSpecs.cpu'; break;
          case 'displays': specField = 'extractedSpecs.displayType'; break;
          default: specField = `extractedSpecs.${category}`;
        }

        const affectedBenchmarks = await db.collection('mobileBenchmarks')
          .find({
            [specField]: new RegExp(normalizedName.split(' ').join('.*'), 'i')
          })
          .toArray();

        for (const benchmark of affectedBenchmarks) {
          const currentScores = { ...benchmark.scores };

          if (category === 'chipsets') currentScores.chipset = parseInt(score);
          else if (category === 'gpus') currentScores.gpu = parseInt(score);
          else if (category === 'displays') currentScores.display = parseInt(score);

          const weights = updatedRules.weights || {
            chipset: 0.20, cpu: 0.08, gpu: 0.10, display: 0.12, camera: 0.12,
            battery: 0.10, charger: 0.08, build: 0.10, ram: 0.10
          };

          currentScores.overall = Math.round(
            (currentScores.chipset || 50) * weights.chipset +
            (currentScores.cpu || 50) * weights.cpu +
            (currentScores.gpu || 50) * weights.gpu +
            (currentScores.display || 50) * weights.display +
            (currentScores.camera || 50) * weights.camera +
            (currentScores.battery || 50) * weights.battery +
            (currentScores.charger || 50) * weights.charger +
            (currentScores.build || 50) * weights.build +
            (currentScores.ram || 50) * weights.ram
          );

          await db.collection('mobileBenchmarks').updateOne(
            { _id: benchmark._id },
            {
              $set: {
                scores: currentScores,
                rulesVersion: newVersion,
                recalculatedAt: new Date()
              }
            }
          );
          affectedCount++;
        }
      } catch (err) {
        console.error('Auto-recalculate error:', err);
      }

      return NextResponse.json({
        success: true,
        message: `Updated "${componentName}" score to ${score}. Updated ${affectedCount} benchmarks.`,
        needsRecalculation: false,
        affectedBenchmarks: affectedCount
      });
    }

    // Add nested component (for build category - ipRatings, materials)
    if (action === 'add_nested' || action === 'update_nested') {
      const { subCategory, componentName, score } = body;

      if (!subCategory || !componentName || score === undefined) {
        return NextResponse.json({
          success: false,
          error: 'subCategory, componentName, and score are required'
        }, { status: 400 });
      }

      const normalizedName = componentName.toLowerCase().trim();
      const newVersion = `${new Date().toISOString().split('T')[0]}-${Date.now()}`;

      // Get current rules
      let activeRules = await db.collection('benchmarkRules')
        .findOne({ isActive: true, type: 'scoring_rules' });

      if (!activeRules) {
        return NextResponse.json({
          success: false,
          error: 'No active rules found. Please initialize rules first.'
        }, { status: 400 });
      }

      // Update nested rules
      const updatedRules = { ...activeRules.rules };
      if (!updatedRules.build) updatedRules.build = {};
      if (!updatedRules.build[subCategory]) updatedRules.build[subCategory] = {};

      updatedRules.build[subCategory][normalizedName] = parseInt(score);

      await db.collection('benchmarkRules').updateOne(
        { _id: activeRules._id },
        {
          $set: {
            rules: updatedRules,
            version: newVersion,
            updatedAt: new Date(),
            updatedBy: userData.userId
          }
        }
      );

      return NextResponse.json({
        success: true,
        message: `${action === 'add_nested' ? 'Added' : 'Updated'} "${componentName}" in ${subCategory}`
      });
    }

    // Activate a specific rule set
    if (action === 'activate') {
      if (!ruleId) {
        return NextResponse.json({ success: false, error: 'Rule ID is required' }, { status: 400 });
      }

      // Deactivate all
      await db.collection('benchmarkRules').updateMany(
        { type: 'scoring_rules' },
        { $set: { isActive: false } }
      );

      // Activate selected
      const result = await db.collection('benchmarkRules').updateOne(
        { _id: new ObjectId(ruleId), type: 'scoring_rules' },
        {
          $set: {
            isActive: true,
            updatedAt: new Date(),
            updatedBy: userData.userId
          }
        }
      );

      if (result.matchedCount === 0) {
        return NextResponse.json({ success: false, error: 'Rule set not found' }, { status: 404 });
      }

      return NextResponse.json({
        success: true,
        message: 'Rule set activated successfully'
      });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('PUT rules error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE - Delete a rule set or component
export async function DELETE(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const category = searchParams.get('category');
    const subCategory = searchParams.get('subCategory');
    const componentName = searchParams.get('componentName');

    const db = await connectDB();

    // Delete nested component (build -> ipRatings/materials)
    if (category === 'build' && subCategory && componentName) {
      const activeRules = await db.collection('benchmarkRules')
        .findOne({ isActive: true, type: 'scoring_rules' });

      if (!activeRules) {
        return NextResponse.json({ success: false, error: 'No active rules' }, { status: 400 });
      }

      const updatedRules = { ...activeRules.rules };
      const normalizedName = componentName.toLowerCase().trim();

      if (updatedRules.build?.[subCategory]?.[normalizedName] !== undefined) {
        delete updatedRules.build[subCategory][normalizedName];

        await db.collection('benchmarkRules').updateOne(
          { _id: activeRules._id },
          {
            $set: {
              rules: updatedRules,
              updatedAt: new Date(),
              updatedBy: userData.userId
            }
          }
        );

        return NextResponse.json({
          success: true,
          message: `Deleted "${componentName}" from ${subCategory}`
        });
      }

      return NextResponse.json({ success: false, error: 'Component not found' }, { status: 404 });
    }

    // Delete specific component from rules
    if (category && componentName) {
      const activeRules = await db.collection('benchmarkRules')
        .findOne({ isActive: true, type: 'scoring_rules' });

      if (!activeRules) {
        return NextResponse.json({ success: false, error: 'No active rules' }, { status: 400 });
      }

      const updatedRules = { ...activeRules.rules };
      const normalizedName = componentName.toLowerCase().trim();

      if (updatedRules[category] && updatedRules[category][normalizedName]) {
        delete updatedRules[category][normalizedName];

        await db.collection('benchmarkRules').updateOne(
          { _id: activeRules._id },
          {
            $set: {
              rules: updatedRules,
              updatedAt: new Date(),
              updatedBy: userData.userId
            }
          }
        );

        return NextResponse.json({
          success: true,
          message: `Deleted "${componentName}" from ${category}`
        });
      }

      return NextResponse.json({ success: false, error: 'Component not found' }, { status: 404 });
    }

    // Delete entire rule set
    if (!id) {
      return NextResponse.json({ success: false, error: 'Rule ID is required' }, { status: 400 });
    }

    // Don't delete active rule sets
    const ruleSet = await db.collection('benchmarkRules').findOne({ _id: new ObjectId(id) });
    if (ruleSet?.isActive) {
      return NextResponse.json({
        success: false,
        error: 'Cannot delete active rule set. Activate another rule set first.'
      }, { status: 400 });
    }

    const result = await db.collection('benchmarkRules').deleteOne({
      _id: new ObjectId(id),
      type: 'scoring_rules'
    });

    if (result.deletedCount === 0) {
      return NextResponse.json({ success: false, error: 'Rule set not found' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: 'Rule set deleted successfully'
    });
  } catch (error) {
    console.error('DELETE rules error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// Default benchmark rules - Comprehensive data
function getDefaultBenchmarkRules() {
  return {
    chipsets: {
      // ===== ULTRA FLAGSHIP (2025-2026) =====
      "a19 pro": { score: 118, tier: "ultra-flagship" },
      "apple a19 pro": { score: 118, tier: "ultra-flagship" },
      "snapdragon 8 elite gen 5": { score: 115, tier: "ultra-flagship" },
      "dimensity 9500": { score: 114, tier: "ultra-flagship" },
      "m4": { score: 110, tier: "ultra-flagship" },
      "apple m4": { score: 110, tier: "ultra-flagship" },
      "dimensity 9400": { score: 106, tier: "flagship" },
      "snapdragon 8 elite gen 4": { score: 104, tier: "flagship" },
      "snapdragon 8 elite": { score: 104, tier: "flagship" },
      "a18 pro": { score: 102, tier: "flagship" },
      "apple a18 pro": { score: 102, tier: "flagship" },
      "exynos 2500": { score: 98, tier: "flagship" },
      "tensor g5": { score: 92, tier: "flagship" },

      // ===== QUALCOMM SNAPDRAGON =====
      // Snapdragon 8 Series (Flagship)
      "snapdragon 8 gen 3": { score: 95, tier: "flagship" },
      "snapdragon 8 gen 2": { score: 95, tier: "flagship" },
      "snapdragon 8+ gen 1": { score: 92, tier: "flagship" },
      "snapdragon 8 gen 1": { score: 90, tier: "flagship" },
      "snapdragon 888+": { score: 88, tier: "flagship" },
      "snapdragon 888": { score: 86, tier: "flagship" },
      "snapdragon 870": { score: 84, tier: "flagship" },
      "snapdragon 865+": { score: 82, tier: "flagship" },
      "snapdragon 865": { score: 80, tier: "flagship" },
      "snapdragon 860": { score: 78, tier: "flagship" },
      "snapdragon 855+": { score: 76, tier: "flagship" },
      "snapdragon 855": { score: 74, tier: "flagship" },
      "snapdragon 850": { score: 70, tier: "upper-mid" },
      "snapdragon 845": { score: 68, tier: "upper-mid" },
      "snapdragon 835": { score: 62, tier: "upper-mid" },
      "snapdragon 821": { score: 58, tier: "mid" },
      "snapdragon 820": { score: 55, tier: "mid" },
      "snapdragon 810": { score: 50, tier: "mid" },
      "snapdragon 808": { score: 48, tier: "mid" },

      // Snapdragon 7 Series (Upper-Mid)
      "snapdragon 7+ gen 3": { score: 80, tier: "upper-mid" },
      "snapdragon 7+ gen 2": { score: 78, tier: "upper-mid" },
      "snapdragon 7s gen 3": { score: 75, tier: "upper-mid" },
      "snapdragon 7s gen 2": { score: 73, tier: "upper-mid" },
      "snapdragon 7 gen 3": { score: 74, tier: "upper-mid" },
      "snapdragon 7 gen 1": { score: 70, tier: "upper-mid" },
      "snapdragon 780g": { score: 72, tier: "upper-mid" },
      "snapdragon 778g+": { score: 71, tier: "upper-mid" },
      "snapdragon 778g": { score: 70, tier: "upper-mid" },
      "snapdragon 768g": { score: 68, tier: "upper-mid" },
      "snapdragon 765g": { score: 66, tier: "upper-mid" },
      "snapdragon 765": { score: 64, tier: "upper-mid" },
      "snapdragon 750g": { score: 62, tier: "mid" },
      "snapdragon 732g": { score: 60, tier: "mid" },
      "snapdragon 730g": { score: 58, tier: "mid" },
      "snapdragon 730": { score: 56, tier: "mid" },
      "snapdragon 720g": { score: 55, tier: "mid" },
      "snapdragon 712": { score: 52, tier: "mid" },
      "snapdragon 710": { score: 50, tier: "mid" },

      // Snapdragon 6 Series (Mid)
      "snapdragon 6 gen 3": { score: 62, tier: "mid" },
      "snapdragon 6 gen 1": { score: 58, tier: "mid" },
      "snapdragon 695": { score: 55, tier: "mid" },
      "snapdragon 690": { score: 52, tier: "mid" },
      "snapdragon 685": { score: 50, tier: "mid" },
      "snapdragon 680": { score: 48, tier: "mid" },
      "snapdragon 678": { score: 47, tier: "mid" },
      "snapdragon 675": { score: 46, tier: "mid" },
      "snapdragon 670": { score: 45, tier: "mid" },
      "snapdragon 665": { score: 44, tier: "budget" },
      "snapdragon 662": { score: 43, tier: "budget" },
      "snapdragon 660": { score: 42, tier: "budget" },
      "snapdragon 636": { score: 40, tier: "budget" },
      "snapdragon 632": { score: 38, tier: "budget" },
      "snapdragon 630": { score: 36, tier: "budget" },
      "snapdragon 625": { score: 34, tier: "budget" },
      "snapdragon 617": { score: 32, tier: "budget" },
      "snapdragon 616": { score: 30, tier: "budget" },
      "snapdragon 615": { score: 28, tier: "budget" },
      "snapdragon 610": { score: 26, tier: "budget" },

      // Snapdragon 4 Series (Budget)
      "snapdragon 4 gen 2": { score: 46, tier: "budget" },
      "snapdragon 4 gen 1": { score: 44, tier: "budget" },
      "snapdragon 480+": { score: 42, tier: "budget" },
      "snapdragon 480": { score: 40, tier: "budget" },
      "snapdragon 460": { score: 38, tier: "budget" },
      "snapdragon 450": { score: 35, tier: "budget" },
      "snapdragon 439": { score: 32, tier: "budget" },
      "snapdragon 435": { score: 30, tier: "budget" },
      "snapdragon 430": { score: 28, tier: "budget" },
      "snapdragon 427": { score: 26, tier: "budget" },
      "snapdragon 425": { score: 25, tier: "budget" },

      // Snapdragon 2 Series (Entry)
      "snapdragon 215": { score: 20, tier: "budget" },
      "snapdragon 212": { score: 18, tier: "budget" },

      // ===== MEDIATEK DIMENSITY =====
      // Dimensity 9000 Series (Flagship)
      "dimensity 9500s": { score: 110, tier: "ultra-flagship" },
      "dimensity 9400+": { score: 108, tier: "ultra-flagship" },
      "dimensity 9300+": { score: 95, tier: "flagship" },
      "dimensity 9300": { score: 94, tier: "flagship" },
      "dimensity 9200+": { score: 90, tier: "flagship" },
      "dimensity 9200": { score: 88, tier: "flagship" },
      "dimensity 9000+": { score: 86, tier: "flagship" },
      "dimensity 9000": { score: 85, tier: "flagship" },

      // Dimensity 8000 Series (Upper-Mid to Flagship)
      "dimensity 8400": { score: 85, tier: "flagship" },
      "dimensity 8350": { score: 83, tier: "upper-mid" },
      "dimensity 8300": { score: 82, tier: "upper-mid" },
      "dimensity 8250": { score: 80, tier: "upper-mid" },
      "dimensity 8200": { score: 78, tier: "upper-mid" },
      "dimensity 8100+": { score: 77, tier: "upper-mid" },
      "dimensity 8100": { score: 76, tier: "upper-mid" },
      "dimensity 8050": { score: 74, tier: "upper-mid" },
      "dimensity 8020": { score: 72, tier: "upper-mid" },
      "dimensity 8000": { score: 70, tier: "upper-mid" },

      // Dimensity 7000 Series (Mid to Upper-Mid)
      "dimensity 7350": { score: 70, tier: "upper-mid" },
      "dimensity 7300": { score: 68, tier: "mid" },
      "dimensity 7200": { score: 66, tier: "mid" },
      "dimensity 7050": { score: 64, tier: "mid" },
      "dimensity 7030": { score: 62, tier: "mid" },
      "dimensity 7025": { score: 60, tier: "mid" },
      "dimensity 7020": { score: 58, tier: "mid" },

      // Dimensity 6000 Series (Mid)
      "dimensity 6300": { score: 56, tier: "mid" },
      "dimensity 6100+": { score: 54, tier: "mid" },
      "dimensity 6100": { score: 52, tier: "mid" },
      "dimensity 6080": { score: 50, tier: "mid" },
      "dimensity 6020": { score: 48, tier: "mid" },

      // Dimensity 1000 Series (Legacy Upper-Mid)
      "dimensity 1300": { score: 72, tier: "upper-mid" },
      "dimensity 1200": { score: 70, tier: "upper-mid" },
      "dimensity 1100": { score: 68, tier: "upper-mid" },
      "dimensity 1080": { score: 66, tier: "mid" },
      "dimensity 1050": { score: 64, tier: "mid" },
      "dimensity 1000+": { score: 68, tier: "upper-mid" },
      "dimensity 1000": { score: 66, tier: "upper-mid" },

      // Dimensity 900/800/700 Series (Mid)
      "dimensity 930": { score: 60, tier: "mid" },
      "dimensity 920": { score: 58, tier: "mid" },
      "dimensity 900": { score: 56, tier: "mid" },
      "dimensity 820": { score: 55, tier: "mid" },
      "dimensity 810": { score: 53, tier: "mid" },
      "dimensity 800u": { score: 52, tier: "mid" },
      "dimensity 800": { score: 50, tier: "mid" },
      "dimensity 720": { score: 48, tier: "mid" },
      "dimensity 700": { score: 46, tier: "budget" },

      // ===== MEDIATEK HELIO =====
      // Helio G Series (Gaming Budget)
      "helio g99": { score: 52, tier: "mid" },
      "helio g96": { score: 50, tier: "mid" },
      "helio g95": { score: 52, tier: "mid" },
      "helio g90t": { score: 50, tier: "mid" },
      "helio g90": { score: 48, tier: "mid" },
      "helio g88": { score: 45, tier: "budget" },
      "helio g85": { score: 43, tier: "budget" },
      "helio g80": { score: 42, tier: "budget" },
      "helio g70": { score: 40, tier: "budget" },
      "helio g37": { score: 35, tier: "budget" },
      "helio g36": { score: 34, tier: "budget" },
      "helio g35": { score: 33, tier: "budget" },
      "helio g25": { score: 28, tier: "budget" },

      // Helio P Series (Legacy Mid)
      "helio p99": { score: 48, tier: "mid" },
      "helio p95": { score: 46, tier: "mid" },
      "helio p90": { score: 44, tier: "budget" },
      "helio p70": { score: 40, tier: "budget" },
      "helio p65": { score: 38, tier: "budget" },
      "helio p60": { score: 36, tier: "budget" },
      "helio p35": { score: 30, tier: "budget" },
      "helio p25": { score: 28, tier: "budget" },
      "helio p22": { score: 26, tier: "budget" },
      "helio p20": { score: 25, tier: "budget" },
      "helio p18": { score: 24, tier: "budget" },
      "helio p10": { score: 22, tier: "budget" },

      // Helio A Series (Entry)
      "helio a25": { score: 24, tier: "budget" },
      "helio a22": { score: 22, tier: "budget" },
      "helio a20": { score: 20, tier: "budget" },

      // ===== APPLE =====
      // A Series (iPhone)
      "a18 pro": { score: 100, tier: "flagship" },
      "a18": { score: 98, tier: "flagship" },
      "a17 pro": { score: 97, tier: "flagship" },
      "a16 bionic": { score: 95, tier: "flagship" },
      "a15 bionic": { score: 92, tier: "flagship" },
      "a14 bionic": { score: 88, tier: "flagship" },
      "a13 bionic": { score: 84, tier: "flagship" },
      "a12 bionic": { score: 78, tier: "upper-mid" },
      "a12x bionic": { score: 82, tier: "flagship" },
      "a12z bionic": { score: 82, tier: "flagship" },
      "a11 bionic": { score: 72, tier: "upper-mid" },
      "a10x fusion": { score: 70, tier: "upper-mid" },
      "a10 fusion": { score: 65, tier: "mid" },
      "a9x": { score: 60, tier: "mid" },
      "a9": { score: 55, tier: "mid" },
      "a8x": { score: 48, tier: "mid" },
      "a8": { score: 45, tier: "budget" },
      "a7": { score: 40, tier: "budget" },

      // M Series (iPad/Mac)
      "m4": { score: 100, tier: "flagship" },
      "m3 max": { score: 100, tier: "flagship" },
      "m3 pro": { score: 99, tier: "flagship" },
      "m3": { score: 98, tier: "flagship" },
      "m2 ultra": { score: 100, tier: "flagship" },
      "m2 max": { score: 99, tier: "flagship" },
      "m2 pro": { score: 98, tier: "flagship" },
      "m2": { score: 96, tier: "flagship" },
      "m1 ultra": { score: 98, tier: "flagship" },
      "m1 max": { score: 96, tier: "flagship" },
      "m1 pro": { score: 94, tier: "flagship" },
      "m1": { score: 92, tier: "flagship" },

      // ===== SAMSUNG EXYNOS =====
      "exynos 2500": { score: 98, tier: "flagship" },
      "exynos 2400": { score: 95, tier: "flagship" },
      "exynos 2200": { score: 88, tier: "flagship" },
      "exynos 2100": { score: 86, tier: "flagship" },
      "exynos 990": { score: 82, tier: "flagship" },
      "exynos 9825": { score: 80, tier: "flagship" },
      "exynos 9820": { score: 78, tier: "flagship" },
      "exynos 9810": { score: 74, tier: "upper-mid" },
      "exynos 1480": { score: 72, tier: "upper-mid" },
      "exynos 1380": { score: 68, tier: "upper-mid" },
      "exynos 1330": { score: 65, tier: "mid" },
      "exynos 1280": { score: 62, tier: "mid" },
      "exynos 1080": { score: 75, tier: "upper-mid" },
      "exynos 980": { score: 68, tier: "upper-mid" },
      "exynos 9611": { score: 55, tier: "mid" },
      "exynos 9610": { score: 54, tier: "mid" },
      "exynos 850": { score: 42, tier: "budget" },
      "exynos 7904": { score: 40, tier: "budget" },
      "exynos 7885": { score: 42, tier: "budget" },
      "exynos 7884": { score: 38, tier: "budget" },
      "exynos 7870": { score: 35, tier: "budget" },
      "exynos 7580": { score: 32, tier: "budget" },
      "exynos 7420": { score: 55, tier: "mid" },

      // ===== GOOGLE TENSOR =====
      "tensor g4": { score: 94, tier: "flagship" },
      "tensor g3": { score: 90, tier: "flagship" },
      "tensor g2": { score: 85, tier: "flagship" },
      "google tensor": { score: 80, tier: "flagship" },
      "tensor": { score: 80, tier: "flagship" },

      // ===== HUAWEI KIRIN =====
      "kirin 9010": { score: 94, tier: "flagship" },
      "kirin 9000s": { score: 90, tier: "flagship" },
      "kirin 9000e": { score: 88, tier: "flagship" },
      "kirin 9000": { score: 92, tier: "flagship" },
      "kirin 990 5g": { score: 84, tier: "flagship" },
      "kirin 990": { score: 82, tier: "flagship" },
      "kirin 985": { score: 80, tier: "flagship" },
      "kirin 980": { score: 78, tier: "upper-mid" },
      "kirin 970": { score: 72, tier: "upper-mid" },
      "kirin 960": { score: 68, tier: "upper-mid" },
      "kirin 955": { score: 62, tier: "mid" },
      "kirin 950": { score: 60, tier: "mid" },
      "kirin 820": { score: 70, tier: "upper-mid" },
      "kirin 810": { score: 65, tier: "mid" },
      "kirin 710f": { score: 52, tier: "mid" },
      "kirin 710a": { score: 50, tier: "mid" },
      "kirin 710": { score: 52, tier: "mid" },
      "kirin 659": { score: 40, tier: "budget" },
      "kirin 658": { score: 38, tier: "budget" },
      "kirin 655": { score: 36, tier: "budget" },

      // ===== UNISOC =====
      "unisoc t820": { score: 58, tier: "mid" },
      "unisoc t770": { score: 52, tier: "mid" },
      "unisoc t760": { score: 50, tier: "mid" },
      "unisoc t750": { score: 48, tier: "mid" },
      "unisoc t740": { score: 46, tier: "budget" },
      "unisoc t700": { score: 44, tier: "budget" },
      "unisoc t618": { score: 44, tier: "budget" },
      "unisoc t616": { score: 42, tier: "budget" },
      "unisoc t612": { score: 40, tier: "budget" },
      "unisoc t610": { score: 38, tier: "budget" },
      "unisoc t606": { score: 36, tier: "budget" },
      "unisoc t603": { score: 34, tier: "budget" },
      "unisoc sc9863a": { score: 32, tier: "budget" },
      "unisoc sc7731e": { score: 22, tier: "budget" },
    },

    gpus: {
      // ===== QUALCOMM ADRENO =====
      // Adreno 800 Series (Flagship)
      "adreno 830": { score: 100, tier: "flagship" },

      // Adreno 700 Series (Flagship to Upper-Mid)
      "adreno 750": { score: 98, tier: "flagship" },
      "adreno 740": { score: 96, tier: "flagship" },
      "adreno 735": { score: 85, tier: "flagship" },
      "adreno 730": { score: 94, tier: "flagship" },
      "adreno 725": { score: 82, tier: "upper-mid" },
      "adreno 720": { score: 78, tier: "upper-mid" },
      "adreno 710": { score: 75, tier: "upper-mid" },

      // Adreno 600 Series (Mid to Flagship)
      "adreno 690": { score: 80, tier: "upper-mid" },
      "adreno 685": { score: 78, tier: "upper-mid" },
      "adreno 680": { score: 75, tier: "upper-mid" },
      "adreno 675": { score: 72, tier: "upper-mid" },
      "adreno 670": { score: 70, tier: "upper-mid" },
      "adreno 660": { score: 88, tier: "flagship" },
      "adreno 650": { score: 85, tier: "flagship" },
      "adreno 644": { score: 72, tier: "upper-mid" },
      "adreno 642l": { score: 68, tier: "upper-mid" },
      "adreno 642": { score: 70, tier: "upper-mid" },
      "adreno 640": { score: 78, tier: "upper-mid" },
      "adreno 630": { score: 75, tier: "upper-mid" },
      "adreno 620": { score: 68, tier: "upper-mid" },
      "adreno 619l": { score: 58, tier: "mid" },
      "adreno 619": { score: 60, tier: "mid" },
      "adreno 618": { score: 58, tier: "mid" },
      "adreno 616": { score: 55, tier: "mid" },
      "adreno 615": { score: 52, tier: "mid" },
      "adreno 612": { score: 50, tier: "mid" },
      "adreno 610": { score: 48, tier: "mid" },

      // Adreno 500 Series (Budget to Mid)
      "adreno 540": { score: 65, tier: "mid" },
      "adreno 530": { score: 58, tier: "mid" },
      "adreno 512": { score: 45, tier: "budget" },
      "adreno 509": { score: 42, tier: "budget" },
      "adreno 508": { score: 40, tier: "budget" },
      "adreno 506": { score: 38, tier: "budget" },
      "adreno 505": { score: 35, tier: "budget" },
      "adreno 504": { score: 32, tier: "budget" },

      // Adreno 400/300 Series (Legacy)
      "adreno 430": { score: 45, tier: "budget" },
      "adreno 420": { score: 40, tier: "budget" },
      "adreno 418": { score: 38, tier: "budget" },
      "adreno 405": { score: 30, tier: "budget" },
      "adreno 330": { score: 32, tier: "budget" },
      "adreno 320": { score: 28, tier: "budget" },
      "adreno 308": { score: 22, tier: "budget" },
      "adreno 306": { score: 20, tier: "budget" },
      "adreno 304": { score: 18, tier: "budget" },

      // ===== ARM MALI =====
      // Mali-G900 Series (Flagship)
      "mali-g925": { score: 100, tier: "flagship" },

      // Mali-G700 Series (Flagship)
      "mali-g720": { score: 98, tier: "flagship" },
      "mali-g715": { score: 95, tier: "flagship" },
      "mali-g710": { score: 92, tier: "flagship" },

      // Mali-G600 Series (Upper-Mid)
      "mali-g620": { score: 78, tier: "upper-mid" },
      "mali-g615": { score: 80, tier: "upper-mid" },
      "mali-g610": { score: 78, tier: "upper-mid" },

      // Mali-G78/G77/G76 (Flagship Legacy)
      "mali-g78": { score: 88, tier: "flagship" },
      "mali-g77": { score: 85, tier: "flagship" },
      "mali-g76": { score: 80, tier: "upper-mid" },

      // Mali-G72/G71 (Upper-Mid Legacy)
      "mali-g72": { score: 70, tier: "upper-mid" },
      "mali-g71": { score: 65, tier: "mid" },

      // Mali-G68/G57/G52/G51 (Mid)
      "mali-g68": { score: 62, tier: "mid" },
      "mali-g57": { score: 58, tier: "mid" },
      "mali-g52": { score: 48, tier: "mid" },
      "mali-g51": { score: 45, tier: "budget" },

      // Mali-G31 (Budget)
      "mali-g31": { score: 35, tier: "budget" },

      // Mali T-Series (Legacy)
      "mali-t880": { score: 50, tier: "mid" },
      "mali-t860": { score: 45, tier: "budget" },
      "mali-t830": { score: 40, tier: "budget" },
      "mali-t760": { score: 35, tier: "budget" },
      "mali-t720": { score: 30, tier: "budget" },

      // ===== APPLE GPU =====
      "apple gpu 10-core": { score: 100, tier: "flagship" },
      "apple gpu 8-core": { score: 98, tier: "flagship" },
      "apple gpu 7-core": { score: 96, tier: "flagship" },
      "apple gpu 6-core": { score: 95, tier: "flagship" },
      "apple gpu 5-core": { score: 92, tier: "flagship" },
      "apple gpu 4-core": { score: 88, tier: "flagship" },
      "apple gpu 3-core": { score: 75, tier: "upper-mid" },

      // ===== SAMSUNG XCLIPSE =====
      "xclipse 940": { score: 92, tier: "flagship" },
      "xclipse 920": { score: 88, tier: "flagship" },

      // ===== IMAGINATION POWERVR =====
      "powervr bxm-8-256": { score: 70, tier: "upper-mid" },
      "powervr gm9446": { score: 55, tier: "mid" },
      "powervr ge8320": { score: 38, tier: "budget" },
      "powervr ge8322": { score: 36, tier: "budget" },
      "powervr ge8300": { score: 32, tier: "budget" },
      "powervr ge8100": { score: 28, tier: "budget" },

      // IMG Series
      "img bxm-8-256": { score: 70, tier: "upper-mid" },
      "img axm-8-256": { score: 65, tier: "mid" },
    },

    displays: {
      // ===== PREMIUM OLED =====
      "ltpo amoled": { score: 100, tier: "flagship" },
      "ltpo oled": { score: 98, tier: "flagship" },
      "ltpo3 amoled": { score: 100, tier: "flagship" },
      "ltpo2 amoled": { score: 98, tier: "flagship" },
      "dynamic amoled 2x": { score: 98, tier: "flagship" },
      "dynamic amoled": { score: 95, tier: "flagship" },
      "fluid amoled": { score: 96, tier: "flagship" },
      "super amoled plus": { score: 90, tier: "flagship" },
      "super amoled": { score: 88, tier: "upper-mid" },
      "p-oled": { score: 85, tier: "upper-mid" },
      "flexible amoled": { score: 88, tier: "upper-mid" },
      "amoled": { score: 85, tier: "upper-mid" },
      "oled": { score: 82, tier: "upper-mid" },

      // ===== APPLE DISPLAYS =====
      "super retina xdr": { score: 100, tier: "flagship" },
      "super retina": { score: 95, tier: "flagship" },
      "liquid retina xdr": { score: 98, tier: "flagship" },
      "liquid retina": { score: 85, tier: "upper-mid" },
      "promotion": { score: 95, tier: "flagship" },
      "retina": { score: 78, tier: "upper-mid" },

      // ===== LCD TECHNOLOGIES =====
      "ltps ips lcd": { score: 65, tier: "mid" },
      "ltps lcd": { score: 62, tier: "mid" },
      "ips lcd": { score: 60, tier: "mid" },
      "super lcd": { score: 58, tier: "mid" },
      "s-lcd": { score: 56, tier: "mid" },
      "pls lcd": { score: 58, tier: "mid" },
      "tft lcd": { score: 45, tier: "budget" },
      "tft": { score: 42, tier: "budget" },
      "lcd": { score: 50, tier: "mid" },

      // ===== SPECIAL TYPES =====
      "mini-led": { score: 95, tier: "flagship" },
      "micro-led": { score: 98, tier: "flagship" },
      "e-ink": { score: 40, tier: "budget" },

      // ===== HDR TYPES =====
      "hdr10+": { score: 95, tier: "flagship" },
      "hdr10": { score: 85, tier: "upper-mid" },
      "dolby vision": { score: 95, tier: "flagship" },
      "hlg": { score: 80, tier: "upper-mid" },
    },

    refreshRates: {
      "240": 100,
      "165": 98,
      "144": 95,
      "120": 85,
      "90": 70,
      "60": 50,
      "48": 40,
    },

    ram: {
      "24": 100,
      "18": 98,
      "16": 95,
      "12": 85,
      "8": 70,
      "6": 55,
      "4": 40,
      "3": 30,
      "2": 20,
    },

    battery: {
      ranges: [
        { min: 0, max: 2500, score: 20 },
        { min: 2501, max: 3000, score: 35 },
        { min: 3001, max: 4000, score: 50 },
        { min: 4001, max: 5000, score: 70 },
        { min: 5001, max: 6000, score: 85 },
        { min: 6001, max: 7000, score: 92 },
        { min: 7001, max: 15000, score: 100 }
      ]
    },

    charging: {
      ranges: [
        { min: 0, max: 10, score: 20 },
        { min: 11, max: 18, score: 35 },
        { min: 19, max: 33, score: 50 },
        { min: 34, max: 67, score: 70 },
        { min: 68, max: 100, score: 82 },
        { min: 101, max: 150, score: 90 },
        { min: 151, max: 200, score: 95 },
        { min: 201, max: 300, score: 100 }
      ]
    },

    chargers: {
      // ===== WIRED CHARGING (Watts) =====
      "300w": { score: 100, tier: "flagship" },
      "280w": { score: 99, tier: "flagship" },
      "250w": { score: 98, tier: "flagship" },
      "240w": { score: 98, tier: "flagship" },
      "220w": { score: 97, tier: "flagship" },
      "200w": { score: 96, tier: "flagship" },
      "180w": { score: 95, tier: "flagship" },
      "165w": { score: 94, tier: "flagship" },
      "150w": { score: 93, tier: "flagship" },
      "140w": { score: 92, tier: "flagship" },
      "125w": { score: 91, tier: "flagship" },
      "120w": { score: 90, tier: "flagship" },
      "100w": { score: 88, tier: "flagship" },
      "90w": { score: 85, tier: "upper-mid" },
      "85w": { score: 84, tier: "upper-mid" },
      "80w": { score: 82, tier: "upper-mid" },
      "68w": { score: 79, tier: "upper-mid" },
      "67w": { score: 78, tier: "upper-mid" },
      "66w": { score: 77, tier: "upper-mid" },
      "65w": { score: 76, tier: "upper-mid" },
      "60w": { score: 74, tier: "upper-mid" },
      "55w": { score: 72, tier: "mid" },
      "50w": { score: 70, tier: "mid" },
      "45w": { score: 68, tier: "mid" },
      "44w": { score: 67, tier: "mid" },
      "40w": { score: 65, tier: "mid" },
      "33w": { score: 60, tier: "mid" },
      "30w": { score: 55, tier: "mid" },
      "27w": { score: 52, tier: "mid" },
      "25w": { score: 50, tier: "budget" },
      "22.5w": { score: 48, tier: "budget" },
      "20w": { score: 45, tier: "budget" },
      "18w": { score: 42, tier: "budget" },
      "15w": { score: 38, tier: "budget" },
      "12w": { score: 35, tier: "budget" },
      "10w": { score: 30, tier: "budget" },
      "7.5w": { score: 25, tier: "budget" },
      "5w": { score: 20, tier: "budget" },

      // ===== WIRELESS CHARGING =====
      "80w wireless": { score: 92, tier: "flagship" },
      "50w wireless": { score: 88, tier: "flagship" },
      "30w wireless": { score: 78, tier: "upper-mid" },
      "25w wireless": { score: 72, tier: "upper-mid" },
      "15w wireless": { score: 65, tier: "mid" },
      "10w wireless": { score: 55, tier: "mid" },
      "7.5w wireless": { score: 48, tier: "budget" },
      "5w wireless": { score: 42, tier: "budget" },
      "magsafe 15w": { score: 65, tier: "mid" },
      "magsafe 7.5w": { score: 50, tier: "budget" },

      // ===== PROPRIETARY STANDARDS =====
      // OPPO/OnePlus
      "supervooc 2.0": { score: 95, tier: "flagship" },
      "supervooc": { score: 92, tier: "flagship" },
      "vooc 4.0": { score: 82, tier: "upper-mid" },
      "vooc 3.0": { score: 78, tier: "upper-mid" },
      "vooc": { score: 75, tier: "upper-mid" },
      "airvooc": { score: 80, tier: "upper-mid" },
      "warp charge 65": { score: 85, tier: "flagship" },
      "warp charge 30t": { score: 75, tier: "upper-mid" },
      "warp charge 30": { score: 72, tier: "upper-mid" },
      "warp charge": { score: 70, tier: "upper-mid" },
      "dash charge": { score: 68, tier: "upper-mid" },

      // Xiaomi
      "hypercharge": { score: 95, tier: "flagship" },
      "turbo charge": { score: 85, tier: "upper-mid" },
      "mi turbo charge": { score: 82, tier: "upper-mid" },

      // Samsung
      "super fast charging 2.0": { score: 75, tier: "upper-mid" },
      "super fast charging": { score: 70, tier: "mid" },
      "adaptive fast charging": { score: 60, tier: "mid" },

      // Huawei
      "supercharge 2.0": { score: 85, tier: "upper-mid" },
      "supercharge": { score: 78, tier: "upper-mid" },

      // Vivo
      "flashcharge 2.0": { score: 85, tier: "upper-mid" },
      "flashcharge": { score: 78, tier: "upper-mid" },
      "flash charge": { score: 78, tier: "upper-mid" },

      // Motorola
      "turbopower": { score: 72, tier: "upper-mid" },

      // ===== UNIVERSAL STANDARDS =====
      // Qualcomm Quick Charge
      "quick charge 5.0": { score: 88, tier: "flagship" },
      "quick charge 4.0+": { score: 82, tier: "upper-mid" },
      "quick charge 4.0": { score: 78, tier: "upper-mid" },
      "quick charge 3.0+": { score: 68, tier: "mid" },
      "quick charge 3.0": { score: 65, tier: "mid" },
      "quick charge 2.0": { score: 55, tier: "mid" },

      // USB Power Delivery
      "usb pd 3.1": { score: 85, tier: "upper-mid" },
      "usb pd 3.0": { score: 78, tier: "upper-mid" },
      "pd 3.0": { score: 78, tier: "upper-mid" },
      "usb pd 2.0": { score: 65, tier: "mid" },
      "pd 2.0": { score: 65, tier: "mid" },
      "usb power delivery": { score: 70, tier: "mid" },

      // Programmable Power Supply
      "pps": { score: 75, tier: "upper-mid" },

      // ===== REVERSE CHARGING =====
      "reverse wireless charging": { score: 60, tier: "mid" },
      "wireless powershare": { score: 60, tier: "mid" },
      "battery share": { score: 60, tier: "mid" },
    },

    cpus: {
      // ===== ARM CORTEX-X SERIES (High Performance) =====
      "cortex-x4": { score: 100, tier: "flagship" },
      "cortex-x3": { score: 96, tier: "flagship" },
      "cortex-x2": { score: 92, tier: "flagship" },
      "cortex-x1": { score: 88, tier: "flagship" },

      // ===== ARM CORTEX-A7XX SERIES (Performance) =====
      "cortex-a725": { score: 92, tier: "flagship" },
      "cortex-a720": { score: 90, tier: "flagship" },
      "cortex-a715": { score: 88, tier: "flagship" },
      "cortex-a710": { score: 85, tier: "flagship" },

      // ===== ARM CORTEX-A7X SERIES (Legacy Performance) =====
      "cortex-a79": { score: 80, tier: "upper-mid" },
      "cortex-a78c": { score: 80, tier: "upper-mid" },
      "cortex-a78": { score: 78, tier: "upper-mid" },
      "cortex-a77": { score: 75, tier: "upper-mid" },
      "cortex-a76": { score: 72, tier: "upper-mid" },
      "cortex-a75": { score: 68, tier: "mid" },
      "cortex-a73": { score: 62, tier: "mid" },
      "cortex-a72": { score: 58, tier: "mid" },

      // ===== ARM CORTEX-A5XX SERIES (Efficiency) =====
      "cortex-a525": { score: 72, tier: "mid" },
      "cortex-a520": { score: 70, tier: "mid" },
      "cortex-a510": { score: 65, tier: "mid" },

      // ===== ARM CORTEX-A5X SERIES (Legacy Efficiency) =====
      "cortex-a57": { score: 52, tier: "mid" },
      "cortex-a55": { score: 55, tier: "mid" },
      "cortex-a53": { score: 45, tier: "budget" },
      "cortex-a35": { score: 35, tier: "budget" },

      // ===== APPLE CPU CORES =====
      "apple performance core": { score: 100, tier: "flagship" },
      "apple efficiency core": { score: 75, tier: "mid" },
      "apple p-core": { score: 100, tier: "flagship" },
      "apple e-core": { score: 75, tier: "mid" },

      // ===== QUALCOMM KRYO =====
      "kryo 795": { score: 98, tier: "flagship" },
      "kryo 790": { score: 96, tier: "flagship" },
      "kryo 785": { score: 95, tier: "flagship" },
      "kryo 780": { score: 94, tier: "flagship" },
      "kryo 770": { score: 90, tier: "flagship" },
      "kryo 685": { score: 86, tier: "flagship" },
      "kryo 680": { score: 85, tier: "flagship" },
      "kryo 670": { score: 82, tier: "upper-mid" },
      "kryo 660": { score: 78, tier: "upper-mid" },
      "kryo 585": { score: 76, tier: "upper-mid" },
      "kryo 580": { score: 74, tier: "upper-mid" },
      "kryo 570": { score: 70, tier: "mid" },
      "kryo 560": { score: 68, tier: "mid" },
      "kryo 485": { score: 72, tier: "upper-mid" },
      "kryo 470": { score: 65, tier: "mid" },
      "kryo 465": { score: 62, tier: "mid" },
      "kryo 460": { score: 60, tier: "mid" },
      "kryo 385": { score: 58, tier: "mid" },
      "kryo 360": { score: 55, tier: "mid" },
      "kryo 280": { score: 52, tier: "mid" },
      "kryo 265": { score: 48, tier: "budget" },
      "kryo 260": { score: 45, tier: "budget" },
      "kryo 250": { score: 42, tier: "budget" },
      "kryo 240": { score: 40, tier: "budget" },

      // ===== SAMSUNG EXYNOS CORES =====
      "exynos m5": { score: 78, tier: "upper-mid" },
      "exynos m4": { score: 72, tier: "upper-mid" },
      "exynos m3": { score: 68, tier: "mid" },
      "exynos m2": { score: 60, tier: "mid" },
      "exynos m1": { score: 55, tier: "mid" },
      "mongoose m5": { score: 78, tier: "upper-mid" },
      "mongoose m4": { score: 72, tier: "upper-mid" },
      "mongoose m3": { score: 68, tier: "mid" },

      // ===== CPU CONFIGURATIONS =====
      "octa-core": { score: 75, tier: "mid" },
      "hexa-core": { score: 60, tier: "mid" },
      "quad-core": { score: 45, tier: "budget" },
      "dual-core": { score: 30, tier: "budget" },

      // ===== CLOCK SPEEDS =====
      "3.5ghz": { score: 100, tier: "flagship" },
      "3.4ghz": { score: 98, tier: "flagship" },
      "3.3ghz": { score: 96, tier: "flagship" },
      "3.2ghz": { score: 94, tier: "flagship" },
      "3.1ghz": { score: 92, tier: "flagship" },
      "3.0ghz": { score: 90, tier: "flagship" },
      "2.9ghz": { score: 86, tier: "flagship" },
      "2.8ghz": { score: 84, tier: "upper-mid" },
      "2.7ghz": { score: 80, tier: "upper-mid" },
      "2.6ghz": { score: 76, tier: "upper-mid" },
      "2.5ghz": { score: 72, tier: "upper-mid" },
      "2.4ghz": { score: 68, tier: "mid" },
      "2.3ghz": { score: 65, tier: "mid" },
      "2.2ghz": { score: 62, tier: "mid" },
      "2.1ghz": { score: 58, tier: "mid" },
      "2.0ghz": { score: 55, tier: "mid" },
      "1.9ghz": { score: 52, tier: "mid" },
      "1.8ghz": { score: 48, tier: "budget" },
      "1.7ghz": { score: 45, tier: "budget" },
      "1.6ghz": { score: 42, tier: "budget" },
      "1.5ghz": { score: 38, tier: "budget" },
      "1.4ghz": { score: 35, tier: "budget" },
    },

    camera: {
      ranges: [
        { min: 0, max: 8, score: 20 },
        { min: 9, max: 12, score: 35 },
        { min: 13, max: 24, score: 50 },
        { min: 25, max: 48, score: 65 },
        { min: 49, max: 64, score: 75 },
        { min: 65, max: 108, score: 85 },
        { min: 109, max: 200, score: 92 },
        { min: 201, max: 500, score: 100 }
      ]
    },

    build: {
      ipRatings: {
        "ip69": 100,
        "ip69k": 100,
        "ip68": 95,
        "ip67": 85,
        "ip66": 80,
        "ip65": 75,
        "ip64": 65,
        "ip55": 60,
        "ip54": 55,
        "ip53": 50,
        "ip52": 45,
        "ipx8": 88,
        "ipx7": 78,
        "ipx5": 55,
        "ipx4": 45,
        "ipx2": 35,
        "splash resistant": 40,
        "water resistant": 50,
        "none": 25
      },
      materials: {
        "titanium": 100,
        "ceramic": 95,
        "gorilla glass victus 2": 92,
        "gorilla glass victus+": { score: 90, tier: "flagship" },
        "gorilla glass victus": 88,
        "gorilla glass 7i": 85,
        "gorilla glass 7": 86,
        "gorilla glass 6": 82,
        "gorilla glass 5": 78,
        "gorilla glass 4": 72,
        "gorilla glass 3": 65,
        "corning gorilla glass": 75,
        "dragontrail glass": 72,
        "panda glass": 65,
        "glass": 70,
        "tempered glass": 68,
        "stainless steel": 85,
        "aluminum": 75,
        "aluminium": 75,
        "metal": 70,
        "metal frame": 70,
        "polycarbonate": 50,
        "plastic": 45,
        "glasstic": 55
      }
    },

    weights: {
      chipset: 0.20,
      cpu: 0.08,
      gpu: 0.10,
      display: 0.12,
      camera: 0.12,
      battery: 0.10,
      charger: 0.08,
      build: 0.10,
      ram: 0.10
    }
  };
}
