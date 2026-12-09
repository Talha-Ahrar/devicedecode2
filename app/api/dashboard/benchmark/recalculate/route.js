// app/api/dashboard/benchmark/recalculate/route.js
// API for auto-recalculating benchmark scores when rules change
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verify } from 'jsonwebtoken';
import { ObjectId } from 'mongodb';
import {
  calculateBenchmarkScores,
  detectBenchmarkDeviceType
} from '@/lib/benchmarkScoring';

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

// Find best match in rules
function findBestMatch(value, rulesCategory) {
  if (!value || !rulesCategory) return null;

  const normalized = normalizeComponentName(value);

  // Direct match
  if (rulesCategory[normalized]) {
    return { key: normalized, ...rulesCategory[normalized] };
  }

  // Partial match
  for (const [key, data] of Object.entries(rulesCategory)) {
    if (normalized.includes(key) || key.includes(normalized)) {
      return { key, ...data };
    }
  }

  return null;
}

// Normalize component name
function normalizeComponentName(name) {
  if (!name) return '';

  return name.toLowerCase()
    .replace(/qualcomm\s*/gi, '')
    .replace(/mediatek\s*/gi, '')
    .replace(/samsung\s*/gi, '')
    .replace(/apple\s*/gi, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/5g/gi, '')
    .replace(/4g/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

// Recalculate scores for a benchmark using current rules (removed battery, camera, charger)
function recalculateScores(benchmark, rules) {
  const deviceType = benchmark.deviceType || 'android';
  const result = calculateBenchmarkScores(
    benchmark.extractedSpecs || {},
    rules,
    deviceType
  );
  return { scores: result.scores, mismatches: result.mismatches };
}

// GET - Get recalculation status
export async function GET(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();

    // Get current rules version
    const currentRules = await db.collection('benchmarkRules')
      .findOne({ isActive: true, type: 'scoring_rules' });

    if (!currentRules) {
      return NextResponse.json({
        success: true,
        data: { needsRecalculation: false, reason: 'No active rules' }
      });
    }

    // Count benchmarks with different rules version
    const outdatedCount = await db.collection('mobileBenchmarks')
      .countDocuments({ rulesVersion: { $ne: currentRules.version } });

    const totalBenchmarks = await db.collection('mobileBenchmarks').countDocuments({});

    return NextResponse.json({
      success: true,
      data: {
        currentRulesVersion: currentRules.version,
        totalBenchmarks,
        outdatedBenchmarks: outdatedCount,
        needsRecalculation: outdatedCount > 0,
        lastRulesUpdate: currentRules.updatedAt
      }
    });
  } catch (error) {
    console.error('GET recalculate error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST - Trigger recalculation
export async function POST(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { action, benchmarkIds, recalculateAll, forceAll, batchSize = 100 } = body;

    const db = await connectDB();

    // Get current rules
    const rulesDoc = await db.collection('benchmarkRules')
      .findOne({ isActive: true, type: 'scoring_rules' });

    if (!rulesDoc) {
      return NextResponse.json({
        success: false,
        error: 'No active benchmark rules'
      }, { status: 400 });
    }

    const rules = rulesDoc.rules;

    // Recalculate specific benchmarks
    if (action === 'recalculate_selected' && benchmarkIds?.length > 0) {
      const results = {
        total: benchmarkIds.length,
        updated: 0,
        unchanged: 0,
        errors: []
      };

      for (const id of benchmarkIds) {
        try {
          const benchmark = await db.collection('mobileBenchmarks')
            .findOne({ _id: new ObjectId(id) });

          if (!benchmark) {
            results.errors.push({ id, error: 'Not found' });
            continue;
          }

          // Skip manually overridden unless forced
          if (benchmark.manualOverride && !forceAll) {
            results.unchanged++;
            continue;
          }

          const { scores, mismatches } = recalculateScores(benchmark, rules);

          // Check if scores changed
          const oldOverall = benchmark.scores?.overall || 0;
          const changed = Math.abs(scores.overall - oldOverall) > 0.5;

          await db.collection('mobileBenchmarks').updateOne(
            { _id: new ObjectId(id) },
            {
              $set: {
                scores,
                mismatches,
                rulesVersion: rulesDoc.version,
                recalculatedAt: new Date(),
                recalculatedBy: userData.userId,
                previousScores: changed ? benchmark.scores : undefined
              }
            }
          );

          if (changed) {
            results.updated++;
          } else {
            results.unchanged++;
          }
        } catch (err) {
          results.errors.push({ id, error: err.message });
        }
      }

      return NextResponse.json({ success: true, data: results });
    }

    // Recalculate all outdated benchmarks
    if (action === 'recalculate_outdated' || recalculateAll) {
      let query = {};

      if (!forceAll) {
        // Only recalculate benchmarks with different rules version
        query.rulesVersion = { $ne: rulesDoc.version };
        // And not manually overridden
        query.manualOverride = { $ne: true };
      }

      const benchmarks = await db.collection('mobileBenchmarks')
        .find(query)
        .limit(batchSize)
        .toArray();

      const results = {
        total: benchmarks.length,
        updated: 0,
        unchanged: 0,
        scoreChanges: [],
        errors: []
      };

      for (const benchmark of benchmarks) {
        try {
          const { scores, mismatches } = recalculateScores(benchmark, rules);

          const oldOverall = benchmark.scores?.overall || 0;
          const change = scores.overall - oldOverall;
          const changed = Math.abs(change) > 0.5;

          await db.collection('mobileBenchmarks').updateOne(
            { _id: benchmark._id },
            {
              $set: {
                scores,
                mismatches,
                rulesVersion: rulesDoc.version,
                recalculatedAt: new Date(),
                recalculatedBy: userData.userId,
                previousScores: changed ? benchmark.scores : undefined
              }
            }
          );

          if (changed) {
            results.updated++;
            results.scoreChanges.push({
              mobile: `${benchmark.mobile?.brand} ${benchmark.mobile?.model}`,
              oldScore: oldOverall,
              newScore: scores.overall,
              change: change > 0 ? `+${change.toFixed(1)}` : change.toFixed(1)
            });
          } else {
            results.unchanged++;
          }
        } catch (err) {
          results.errors.push({
            mobile: `${benchmark.mobile?.brand} ${benchmark.mobile?.model}`,
            error: err.message
          });
        }
      }

      // Check if more need processing
      const remainingCount = await db.collection('mobileBenchmarks')
        .countDocuments(query);

      results.remaining = Math.max(0, remainingCount);
      results.hasMore = remainingCount > 0;

      return NextResponse.json({ success: true, data: results });
    }

    // Recalculate benchmarks affected by a specific component change
    if (action === 'recalculate_affected') {
      const { category, componentName } = body;

      if (!category || !componentName) {
        return NextResponse.json({
          success: false,
          error: 'Category and componentName required'
        }, { status: 400 });
      }

      const normalizedName = normalizeComponentName(componentName);

      // Find benchmarks that have this component in their specs
      let specField = '';
      switch (category) {
        case 'chipsets': specField = 'extractedSpecs.chipset'; break;
        case 'gpus': specField = 'extractedSpecs.gpu'; break;
        case 'displays': specField = 'extractedSpecs.displayType'; break;
        default: specField = `extractedSpecs.${category}`;
      }

      const benchmarks = await db.collection('mobileBenchmarks')
        .find({
          [specField]: new RegExp(normalizedName.split(' ').join('.*'), 'i')
        })
        .toArray();

      const results = {
        total: benchmarks.length,
        updated: 0,
        scoreChanges: []
      };

      for (const benchmark of benchmarks) {
        const { scores, mismatches } = recalculateScores(benchmark, rules);

        const oldOverall = benchmark.scores?.overall || 0;
        const change = scores.overall - oldOverall;

        await db.collection('mobileBenchmarks').updateOne(
          { _id: benchmark._id },
          {
            $set: {
              scores,
              mismatches,
              rulesVersion: rulesDoc.version,
              recalculatedAt: new Date(),
              recalculatedBy: userData.userId
            }
          }
        );

        if (Math.abs(change) > 0.5) {
          results.updated++;
          results.scoreChanges.push({
            mobile: `${benchmark.mobile?.brand} ${benchmark.mobile?.model}`,
            oldScore: oldOverall,
            newScore: scores.overall,
            change: change > 0 ? `+${change.toFixed(1)}` : change.toFixed(1)
          });
        }
      }

      return NextResponse.json({ success: true, data: results });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('POST recalculate error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
