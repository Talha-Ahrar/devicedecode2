// Exports every unique chipset/CPU/GPU/display/RAM/build value used by mobiles,
// together with its current score, so scores can be reviewed or produced externally.
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verify } from 'jsonwebtoken';
import { extractBenchmarkSpecs, normalizeBenchmarkName } from '@/lib/benchmarkScoring';

function verifyToken(request) {
  const token = request.cookies.get('token')?.value;
  if (!token) return null;
  try {
    return verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

function lookup(map, name) {
  if (!map) return null;
  const key = normalizeBenchmarkName(name);
  for (const [ruleName, data] of Object.entries(map)) {
    if (normalizeBenchmarkName(ruleName) === key) {
      const score = typeof data === 'number' ? data : data?.score;
      return score == null ? null : Number(score);
    }
  }
  return null;
}

function mergeMaps(...maps) {
  return Object.assign({}, ...maps.filter(Boolean));
}

export async function GET(request) {
  try {
    if (!verifyToken(request)) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    const rulesDoc = await db.collection('benchmarkRules').findOne({ isActive: true, type: 'scoring_rules' });
    const rules = rulesDoc?.rules || {};

    const categories = {
      chipsets: new Map(),
      cpus: new Map(),
      gpus: new Map(),
      displays: new Map(),
      ram: new Map(),
      ipRatings: new Map(),
      materials: new Map()
    };
    const add = (cat, name) => {
      const value = String(name ?? '').trim();
      if (!value || value === '0') return;
      categories[cat].set(value, (categories[cat].get(value) || 0) + 1);
    };

    const cursor = db.collection('mobiles')
      .find({ isActive: true }, { projection: { sections: 1, ramStorage: 1, slug: 1, brand: 1, model: 1 } });
    let totalMobiles = 0;
    for await (const mobile of cursor) {
      totalMobiles++;
      const specs = extractBenchmarkSpecs(mobile);
      add('chipsets', specs.chipset);
      add('cpus', specs.cpu);
      add('gpus', specs.gpu);
      add('displays', specs.displayType);
      add('ram', specs.maxRam);
      add('ipRatings', specs.ipRating);
      add('materials', specs.buildMaterial);
    }

    const ruleMaps = {
      chipsets: mergeMaps(rules.chipsets),
      cpus: mergeMaps(rules.cpus, rules.cpu),
      gpus: mergeMaps(rules.gpus, rules.gpu),
      displays: mergeMaps(rules.display, rules.displays)
    };

    const toItems = (cat, scoreOf) =>
      [...categories[cat].entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([name, usedBy]) => ({ name, usedBy, currentScore: scoreOf(name) }));

    const items = {
      chipsets: toItems('chipsets', n => lookup(ruleMaps.chipsets, n)),
      cpus: toItems('cpus', n => lookup(ruleMaps.cpus, n)),
      gpus: toItems('gpus', n => lookup(ruleMaps.gpus, n)),
      displays: toItems('displays', n => lookup(ruleMaps.displays, n)),
      ram: toItems('ram', n => (rules.ram?.[n] != null ? Number(rules.ram[n]) : null)),
      ipRatings: toItems('ipRatings', n => lookup(rules.build?.ipRatings, n)),
      materials: toItems('materials', n => lookup(rules.build?.materials, n))
    };

    const counts = Object.fromEntries(Object.entries(items).map(([k, v]) => [k, v.length]));
    const missing = Object.fromEntries(
      Object.entries(items).map(([k, v]) => [k, v.filter(i => i.currentScore == null).length])
    );

    return NextResponse.json({
      success: true,
      data: { totalMobiles, counts, missing, items }
    });
  } catch (error) {
    console.error('Benchmark export error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
