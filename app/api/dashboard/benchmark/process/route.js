// app/api/dashboard/benchmark/process/route.js
// API for processing mobiles one-by-one with Gemini AI
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verify } from 'jsonwebtoken';
import { ObjectId } from 'mongodb';
import {
  calculateBenchmarkScores,
  detectBenchmarkDeviceType,
  extractBenchmarkSpecs
} from '@/lib/benchmarkScoring';

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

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

// Call Gemini API
async function callGemini(prompt, apiKey, model = 'gemini-1.5-flash') {
  try {
    const response = await fetch(`${GEMINI_API_URL}/${model}:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.1,
          maxOutputTokens: 2048,
        },
        safetySettings: [
          { category: 'HARM_CATEGORY_HARASSMENT', threshold: 'BLOCK_ONLY_HIGH' },
          { category: 'HARM_CATEGORY_HATE_SPEECH', threshold: 'BLOCK_ONLY_HIGH' },
          { category: 'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold: 'BLOCK_ONLY_HIGH' },
          { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_ONLY_HIGH' }
        ]
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error?.message || `Gemini error: ${response.status}`);
    }

    const data = await response.json();
    const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return { success: true, text, model };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// Extract specs from mobile data
function extractSpecs(mobile) {
  const specs = {
    chipset: '',
    cpu: '',
    gpu: '',
    displayType: '',
    refreshRate: 60,
    batteryCapacity: 0,
    chargingSpeed: 0,
    mainCamera: 0,
    maxRam: 0,
    maxStorage: 0,
    ipRating: 'none',
    buildMaterial: 'plastic'
  };

  const sections = mobile.sections || {};

  // Extract from PLATFORM section
  const platform = sections.PLATFORM || [];
  for (const item of platform) {
    const title = (item.title || '').toLowerCase();
    const desc = item.description || '';

    if (title.includes('chipset') || title.includes('chip')) {
      specs.chipset = desc;
    }
    if (title.includes('cpu')) {
      specs.cpu = desc;
    }
    if (title.includes('gpu')) {
      specs.gpu = desc;
    }
  }

  // Extract from DISPLAY section
  const display = sections.DISPLAY || [];
  for (const item of display) {
    const title = (item.title || '').toLowerCase();
    const desc = item.description || '';

    if (title.includes('type')) {
      specs.displayType = desc;
      // Extract refresh rate
      const hzMatch = desc.match(/(\d+)\s*Hz/i);
      if (hzMatch) specs.refreshRate = parseInt(hzMatch[1]);
    }
  }

  // Extract from BATTERY section
  const battery = sections.BATTERY || [];
  for (const item of battery) {
    const title = (item.title || '').toLowerCase();
    const desc = item.description || '';

    if (title.includes('type')) {
      const mahMatch = desc.match(/(\d+)\s*mAh/i);
      if (mahMatch) specs.batteryCapacity = parseInt(mahMatch[1]);
    }
    if (title.includes('charg')) {
      const wattMatch = desc.match(/(\d+)\s*W/i);
      if (wattMatch) specs.chargingSpeed = parseInt(wattMatch[1]);
    }
  }

  // Extract from MAIN CAMERA section
  const camera = sections['MAIN CAMERA'] || [];
  for (const item of camera) {
    const desc = item.description || '';
    const mpMatch = desc.match(/(\d+)\s*MP/i);
    if (mpMatch) {
      const mp = parseInt(mpMatch[1]);
      if (mp > specs.mainCamera) specs.mainCamera = mp;
    }
  }

  // Extract from BODY section
  const body = sections.BODY || [];
  for (const item of body) {
    const title = (item.title || '').toLowerCase();
    const desc = (item.description || '').toLowerCase();

    if (title.includes('build') || title.includes('sim')) {
      // IP Rating
      const ipMatch = desc.match(/ip(\d{2})/i);
      if (ipMatch) specs.ipRating = `ip${ipMatch[1]}`;

      // Material
      if (desc.includes('titanium')) specs.buildMaterial = 'titanium';
      else if (desc.includes('ceramic')) specs.buildMaterial = 'ceramic';
      else if (desc.includes('glass')) specs.buildMaterial = 'glass';
      else if (desc.includes('aluminum') || desc.includes('aluminium')) specs.buildMaterial = 'aluminum';
    }
  }

  // RAM/Storage from ramStorage array
  if (mobile.ramStorage?.length > 0) {
    specs.maxRam = Math.max(...mobile.ramStorage.map(r => r.ram || 0));
    specs.maxStorage = Math.max(...mobile.ramStorage.map(r => r.storage || 0));
  }

  return specs;
}

// Normalize chipset name for matching
function normalizeChipsetName(name) {
  if (!name) return '';

  let normalized = name.toLowerCase()
    .replace(/qualcomm\s*/gi, '')
    .replace(/mediatek\s*/gi, '')
    .replace(/samsung\s*/gi, '')
    .replace(/apple\s*/gi, '')
    .replace(/google\s*/gi, '')
    .replace(/huawei\s*/gi, '')
    .replace(/hisilicon\s*/gi, '')
    .replace(/\([^)]*\)/g, '') // Remove parentheses content
    .replace(/5g/gi, '')
    .replace(/4g/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  // Common normalizations
  const mappings = {
    'sm8650': 'snapdragon 8 gen 3',
    'sm8550': 'snapdragon 8 gen 2',
    'sm8475': 'snapdragon 8+ gen 1',
    'sm8450': 'snapdragon 8 gen 1',
    'sm8350': 'snapdragon 888',
    'mt6989': 'dimensity 9300',
    'mt6985': 'dimensity 9200',
  };

  for (const [code, name] of Object.entries(mappings)) {
    if (normalized.includes(code)) return name;
  }

  return normalized;
}

// Find best match in rules
function findBestMatch(value, rulesCategory) {
  if (!value || !rulesCategory) return null;

  const normalized = normalizeChipsetName(value);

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

  // Word-based match
  const words = normalized.split(' ').filter(w => w.length > 2);
  for (const [key, data] of Object.entries(rulesCategory)) {
    const keyWords = key.split(' ');
    const matchCount = words.filter(w => keyWords.some(kw => kw.includes(w) || w.includes(kw))).length;
    if (matchCount >= 2) {
      return { key, ...data };
    }
  }

  return null;
}

// Calculate benchmark scores (removed battery, camera, charger)
function calculateScores(specs, rules) {
  const scores = {
    chipset: 50,
    cpu: 50,
    gpu: 50,
    display: 50,
    build: 50,
    ram: 50,
    overall: 50
  };

  const mismatches = [];

  // Chipset score
  const chipsetMatch = findBestMatch(specs.chipset, rules.chipsets);
  if (chipsetMatch) {
    scores.chipset = chipsetMatch.score;
  } else if (specs.chipset) {
    mismatches.push({
      category: 'chipsets',
      original: specs.chipset,
      normalized: normalizeChipsetName(specs.chipset),
      reason: 'Not found in rules'
    });
  }

  // CPU score - match against cpus rules
  const cpuMatch = findBestMatch(specs.cpu, rules.cpus);
  if (cpuMatch) {
    scores.cpu = cpuMatch.score;
  } else if (specs.cpu) {
    mismatches.push({
      category: 'cpus',
      original: specs.cpu,
      normalized: normalizeChipsetName(specs.cpu),
      reason: 'Not found in rules'
    });
  }

  // GPU score
  const gpuMatch = findBestMatch(specs.gpu, rules.gpus);
  if (gpuMatch) {
    scores.gpu = gpuMatch.score;
  } else if (specs.gpu) {
    mismatches.push({
      category: 'gpus',
      original: specs.gpu,
      normalized: normalizeChipsetName(specs.gpu),
      reason: 'Not found in rules'
    });
  }

  // Display score
  const displayMatch = findBestMatch(specs.displayType, rules.displays);
  if (displayMatch) {
    scores.display = displayMatch.score;
  } else if (specs.displayType) {
    mismatches.push({
      category: 'displays',
      original: specs.displayType,
      normalized: normalizeChipsetName(specs.displayType),
      reason: 'Not found in rules'
    });
  }

  // Add refresh rate bonus
  const refreshScore = rules.refreshRates?.[specs.refreshRate?.toString()] || 50;
  scores.display = Math.round((scores.display + refreshScore) / 2);

  // Build score
  const ipScore = rules.build?.ipRatings?.[specs.ipRating?.toLowerCase()] || 30;
  const materialScore = rules.build?.materials?.[specs.buildMaterial?.toLowerCase()] || 50;
  scores.build = Math.round((ipScore + materialScore) / 2);

  // RAM score - use maximum RAM variant
  scores.ram = rules.ram?.[specs.maxRam?.toString()] || 50;

  // Calculate overall using new weights (without battery, camera, charger)
  const weights = {
    chipset: 0.29,
    cpu: 0.11,
    gpu: 0.14,
    display: 0.17,
    build: 0.14,
    ram: 0.15
  };

  scores.overall = Math.round(
    scores.chipset * weights.chipset +
    scores.cpu * weights.cpu +
    scores.gpu * weights.gpu +
    scores.display * weights.display +
    scores.build * weights.build +
    scores.ram * weights.ram
  );

  return { scores, mismatches };
}

// Detect device type
function detectDeviceType(mobile) {
  const slug = (mobile.slug || '').toLowerCase();
  const brand = (mobile.brand || '').toLowerCase();
  const model = (mobile.model || '').toLowerCase();

  if (brand === 'apple' || slug.includes('iphone')) {
    if (slug.includes('ipad') || model.includes('ipad')) return 'tablet';
    return 'apple';
  }

  const tabletKeywords = ['tab', 'pad', 'tablet', 'fold', 'flip', 'mate-x'];
  for (const keyword of tabletKeywords) {
    if (slug.includes(keyword) || model.includes(keyword)) return 'tablet';
  }

  return 'android';
}

// GET - Get processing status and stats
export async function GET(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    // Get pending mobiles (not yet processed)
    if (action === 'pending') {
      const page = parseInt(searchParams.get('page')) || 1;
      const limit = parseInt(searchParams.get('limit')) || 20;
      const search = searchParams.get('search') || '';
      const brand = searchParams.get('brand') || '';

      // Get all processed mobile IDs
      const processedIds = await db.collection('mobileBenchmarks')
        .find({}, { projection: { mobileId: 1 } })
        .toArray();
      const processedIdSet = new Set(processedIds.map(p => p.mobileId.toString()));

      // Build query for unprocessed mobiles
      let query = { isActive: true };
      if (search) {
        query.$or = [
          { brand: new RegExp(search, 'i') },
          { model: new RegExp(search, 'i') }
        ];
      }
      if (brand) {
        query.brand = new RegExp(`^${brand}$`, 'i');
      }

      const allMobiles = await db.collection('mobiles')
        .find(query)
        .project({ _id: 1, brand: 1, model: 1, slug: 1, releaseDate: 1, sections: 1 })
        .toArray();

      // Filter out already processed
      const pendingMobiles = allMobiles.filter(m => !processedIdSet.has(m._id.toString()));

      // Paginate
      const total = pendingMobiles.length;
      const paginatedMobiles = pendingMobiles.slice((page - 1) * limit, page * limit);

      // Get unique brands for filter
      const brands = [...new Set(pendingMobiles.map(m => m.brand))].sort();

      return NextResponse.json({
        success: true,
        data: {
          mobiles: paginatedMobiles,
          pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
          },
          brands
        }
      });
    }

    // Get processed mobiles list
    if (action === 'processed') {
      const page = parseInt(searchParams.get('page')) || 1;
      const limit = parseInt(searchParams.get('limit')) || 20;
      const search = searchParams.get('search') || '';

      // Build query
      let query = {};
      if (search) {
        query.$or = [
          { 'mobile.brand': new RegExp(search, 'i') },
          { 'mobile.model': new RegExp(search, 'i') },
          { mobileSlug: new RegExp(search, 'i') }
        ];
      }

      const total = await db.collection('mobileBenchmarks').countDocuments(query);
      const benchmarks = await db.collection('mobileBenchmarks')
        .find(query)
        .sort({ 'scores.overall': -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .toArray();

      return NextResponse.json({
        success: true,
        data: {
          benchmarks,
          pagination: {
            total,
            page,
            limit,
            totalPages: Math.ceil(total / limit)
          }
        }
      });
    }

    // Get processed mobiles with mismatches
    if (action === 'mismatches') {
      // Get current rules to filter out already-resolved mismatches
      const rulesDoc = await db.collection('benchmarkRules')
        .findOne({ isActive: true, type: 'scoring_rules' });
      const rules = rulesDoc?.rules || {};

      const benchmarks = await db.collection('mobileBenchmarks')
        .find({ 'mismatches.0': { $exists: true } })
        .sort({ analyzedAt: -1 })
        .limit(100)
        .toArray();

      // Filter mismatches: remove any that now exist in rules
      const filteredBenchmarks = benchmarks.map(b => {
        const validMismatches = (b.mismatches || []).filter(m => {
          const category = m.category;
          const normalized = m.normalized?.toLowerCase();

          // Check if this mismatch now has a matching rule
          if (rules[category]) {
            // Direct match
            if (rules[category][normalized]) return false;

            // Partial match check
            for (const ruleKey of Object.keys(rules[category])) {
              if (normalized?.includes(ruleKey) || ruleKey.includes(normalized)) {
                return false;
              }
            }
          }
          return true; // Still a valid mismatch
        });

        return { ...b, mismatches: validMismatches };
      }).filter(b => b.mismatches.length > 0); // Only return benchmarks with remaining mismatches

      return NextResponse.json({
        success: true,
        data: { benchmarks: filteredBenchmarks }
      });
    }

    // Get overall stats
    const [totalMobiles, totalBenchmarks, withMismatches] = await Promise.all([
      db.collection('mobiles').countDocuments({ isActive: true }),
      db.collection('mobileBenchmarks').countDocuments({}),
      db.collection('mobileBenchmarks').countDocuments({ 'mismatches.0': { $exists: true } })
    ]);

    // Get processing stats by device type
    const deviceStats = await db.collection('mobileBenchmarks').aggregate([
      { $group: { _id: '$deviceType', count: { $sum: 1 }, avgScore: { $avg: '$scores.overall' } } }
    ]).toArray();

    return NextResponse.json({
      success: true,
      data: {
        totalMobiles,
        totalBenchmarks,
        pending: totalMobiles - totalBenchmarks,
        withMismatches,
        deviceStats
      }
    });
  } catch (error) {
    console.error('GET process error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// POST - Process mobiles
export async function POST(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { action, mobileId, mobileIds } = body;

    const db = await connectDB();

    // Get active rules
    const rulesDoc = await db.collection('benchmarkRules')
      .findOne({ isActive: true, type: 'scoring_rules' });

    if (!rulesDoc) {
      return NextResponse.json({
        success: false,
        error: 'No active benchmark rules. Please initialize rules first.'
      }, { status: 400 });
    }

    const rules = rulesDoc.rules;

    // Process single mobile
    if (action === 'process_single' && mobileId) {
      const mobile = await db.collection('mobiles').findOne({ _id: new ObjectId(mobileId) });

      if (!mobile) {
        return NextResponse.json({ success: false, error: 'Mobile not found' }, { status: 404 });
      }

      // Extract specs
      const specs = extractBenchmarkSpecs(mobile);

      // Calculate scores
      let result;
      result = calculateBenchmarkScores(specs, rules, detectBenchmarkDeviceType(mobile));

      // Save benchmark
      const benchmarkDoc = {
        mobileId: mobile._id,
        mobileSlug: mobile.slug,
        deviceType: detectBenchmarkDeviceType(mobile),
        mobile: {
          brand: mobile.brand,
          model: mobile.model,
          releaseDate: mobile.releaseDate,
          ramStorage: mobile.ramStorage
        },
        extractedSpecs: specs,
        scores: result.scores,
        mismatches: result.mismatches || [],
        rulesVersion: rulesDoc.version,
        analyzedAt: new Date(),
        analyzedBy: userData.userId,
        useAI: false
      };

      await db.collection('mobileBenchmarks').updateOne(
        { mobileId: mobile._id },
        { $set: benchmarkDoc },
        { upsert: true }
      );

      return NextResponse.json({
        success: true,
        data: {
          mobile: { brand: mobile.brand, model: mobile.model },
          scores: result.scores,
          mismatches: result.mismatches,
          specs
        }
      });
    }

    // Process multiple mobiles (batch)
    if (action === 'process_batch' && mobileIds?.length > 0) {
      // Keep legacy batch requests bounded to one item as well.
      const batchIds = mobileIds.slice(0, 1);
      const results = {
        total: batchIds.length,
        success: 0,
        failed: 0,
        processed: []
      };

      for (const id of batchIds) {
        try {
          const mobile = await db.collection('mobiles').findOne({ _id: new ObjectId(id) });
          if (!mobile) {
            results.failed++;
            results.processed.push({ id, status: 'not_found' });
            continue;
          }

          const specs = extractBenchmarkSpecs(mobile);
          let result;

          result = calculateBenchmarkScores(specs, rules, detectBenchmarkDeviceType(mobile));

          const benchmarkDoc = {
            mobileId: mobile._id,
            mobileSlug: mobile.slug,
            deviceType: detectBenchmarkDeviceType(mobile),
            mobile: {
              brand: mobile.brand,
              model: mobile.model,
                            releaseDate: mobile.releaseDate,
              ramStorage: mobile.ramStorage
            },
            extractedSpecs: specs,
            scores: result.scores,
            mismatches: result.mismatches || [],
            rulesVersion: rulesDoc.version,
            analyzedAt: new Date(),
            analyzedBy: userData.userId,
            useAI: false
          };

          await db.collection('mobileBenchmarks').updateOne(
            { mobileId: mobile._id },
            { $set: benchmarkDoc },
            { upsert: true }
          );

          results.success++;
          results.processed.push({
            id,
            brand: mobile.brand,
            model: mobile.model,
            status: 'success',
            scores: result.scores,
            hasMismatches: result.mismatches?.length > 0
          });
        } catch (err) {
          results.failed++;
          results.processed.push({ id, status: 'error', error: err.message });
        }
      }

      return NextResponse.json({ success: true, data: results });
    }

    // Process all pending
    if (action === 'process_all_pending') {
      // One item per invocation keeps AI batch work bounded and avoids billed idle time.
      const limit = 1;
      const offset = 0;

      // Get processed IDs
      const processedIds = await db.collection('mobileBenchmarks')
        .find({}, { projection: { mobileId: 1 } })
        .toArray();
      const processedIdSet = new Set(processedIds.map(p => p.mobileId.toString()));

      // Get ALL active mobiles (no limit on initial query)
      const allMobiles = await db.collection('mobiles')
        .find({ isActive: true })
        .project({ _id: 1, brand: 1, model: 1, slug: 1, sections: 1, releaseDate: 1, ramStorage: 1 })
        .toArray();

      // Filter to get pending mobiles
      const allPendingMobiles = allMobiles.filter(m => !processedIdSet.has(m._id.toString()));

      // Get slice for this batch
      const batchMobiles = allPendingMobiles.slice(offset, offset + limit);

      const results = {
        total: allPendingMobiles.length, // Total pending
        processed: batchMobiles.length,  // This batch size
        success: 0,
        failed: 0,
        errors: [],
        processed: []
      };

      // Process batch
      for (const mobile of batchMobiles) {
        try {
          const specs = extractBenchmarkSpecs(mobile);
          let result;

          result = calculateBenchmarkScores(specs, rules, detectBenchmarkDeviceType(mobile));

          const benchmarkDoc = {
            mobileId: mobile._id,
            mobileSlug: mobile.slug,
            deviceType: detectBenchmarkDeviceType(mobile),
            mobile: {
              brand: mobile.brand,
              model: mobile.model,
                            releaseDate: mobile.releaseDate,
              ramStorage: mobile.ramStorage
            },
            extractedSpecs: specs,
            scores: result.scores,
            mismatches: result.mismatches || [],
            rulesVersion: rulesDoc.version,
            analyzedAt: new Date(),
            analyzedBy: userData.userId,
            useAI: false
          };

          await db.collection('mobileBenchmarks').updateOne(
            { mobileId: mobile._id },
            { $set: benchmarkDoc },
            { upsert: true }
          );

          results.success++;
          results.processed.push({
            id: mobile._id,
            brand: mobile.brand,
            model: mobile.model,
            status: 'success',
            scores: result.scores
          });
        } catch (err) {
          results.failed++;
          results.errors.push({
            mobile: `${mobile.brand} ${mobile.model}`,
            error: err.message
          });
          results.processed.push({
            id: mobile._id,
            brand: mobile.brand,
            model: mobile.model,
            status: 'error',
            error: err.message
          });
        }
      }

      // Return info for next batch
      const hasMore = results.success + results.failed < allPendingMobiles.length;

      return NextResponse.json({
        success: true,
        data: {
          ...results,
          pagination: {
            offset: offset,
            limit: limit,
            // Rebuild the pending set on the next request; processed items disappear.
            nextOffset: hasMore ? 0 : null,
            hasMore: hasMore,
            totalPending: allPendingMobiles.length,
            processedSoFar: offset + results.success
          }
        }
      });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('POST process error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// Process with Gemini AI for more accurate specs extraction
async function processWithGemini(mobile, rules, apiKey) {
  const prompt = `Analyze this mobile phone and extract specifications.

MOBILE: ${mobile.brand} ${mobile.model}
DATA: ${JSON.stringify(mobile.sections, null, 2)}

Extract and return JSON only (no markdown):
{
  "chipset": "exact chipset name",
  "gpu": "exact GPU name",
  "displayType": "display technology",
  "refreshRate": number,
  "batteryCapacity": number in mAh,
  "chargingSpeed": number in watts,
  "mainCamera": main camera MP number,
  "ipRating": "ip rating or none",
  "buildMaterial": "main material"
}`;

  const geminiResult = await callGemini(prompt, apiKey);

  if (geminiResult.success) {
    try {
      // Extract JSON from response
      let jsonStr = geminiResult.text;
      const jsonMatch = jsonStr.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const aiSpecs = JSON.parse(jsonMatch[0]);
        // Merge with extracted specs
        const specs = extractBenchmarkSpecs(mobile);
        const mergedSpecs = { ...specs, ...aiSpecs };
        return calculateBenchmarkScores(mergedSpecs, rules, detectBenchmarkDeviceType(mobile));
      }
    } catch (e) {
      console.error('Gemini parse error:', e);
    }
  }

  // Fallback to rule-based
  const specs = extractBenchmarkSpecs(mobile);
  return calculateBenchmarkScores(specs, rules, detectBenchmarkDeviceType(mobile));
}

// PUT - Update benchmark manually
export async function PUT(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { benchmarkId, scores, resolveMismatch } = body;

    const db = await connectDB();

    if (resolveMismatch) {
      // Remove specific mismatch and optionally add to rules
      const { category, componentName, score, tier, addToRules } = resolveMismatch;
      const normalizedName = componentName.toLowerCase();

      if (addToRules && score !== undefined) {
        // Add to active rules
        const activeRules = await db.collection('benchmarkRules')
          .findOne({ isActive: true, type: 'scoring_rules' });

        if (activeRules) {
          const updatedRules = { ...activeRules.rules };
          if (!updatedRules[category]) updatedRules[category] = {};
          updatedRules[category][normalizedName] = {
            score: parseInt(score),
            tier: tier || 'mid',
            addedAt: new Date().toISOString()
          };

          await db.collection('benchmarkRules').updateOne(
            { _id: activeRules._id },
            { $set: { rules: updatedRules, updatedAt: new Date() } }
          );
        }
      }

      // Remove mismatch from the current benchmark
      await db.collection('mobileBenchmarks').updateOne(
        { _id: new ObjectId(benchmarkId) },
        {
          $pull: { mismatches: { category, original: resolveMismatch.original } },
          $set: { updatedAt: new Date(), updatedBy: userData.userId }
        }
      );

      // IMPORTANT: Also remove this mismatch from ALL other benchmarks that have the same normalized name
      // This fixes the issue where adding a rule only cleared one device's mismatch
      const clearResult = await db.collection('mobileBenchmarks').updateMany(
        {
          'mismatches.category': category,
          'mismatches.normalized': normalizedName
        },
        {
          $pull: { mismatches: { category, normalized: normalizedName } },
          $set: { updatedAt: new Date() }
        }
      );

      return NextResponse.json({
        success: true,
        message: `Mismatch resolved. Cleared from ${clearResult.modifiedCount + 1} benchmarks.`
      });
    }

    // Direct score update
    if (benchmarkId && scores) {
      await db.collection('mobileBenchmarks').updateOne(
        { _id: new ObjectId(benchmarkId) },
        {
          $set: {
            scores,
            manualOverride: true,
            updatedAt: new Date(),
            updatedBy: userData.userId
          }
        }
      );

      return NextResponse.json({ success: true, message: 'Scores updated' });
    }

    return NextResponse.json({ success: false, error: 'Invalid request' }, { status: 400 });
  } catch (error) {
    console.error('PUT process error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

// DELETE - Remove benchmark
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
      return NextResponse.json({ success: true, message: 'Benchmark deleted' });
    }

    return NextResponse.json({ success: false, error: 'No ID provided' }, { status: 400 });
  } catch (error) {
    console.error('DELETE process error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
