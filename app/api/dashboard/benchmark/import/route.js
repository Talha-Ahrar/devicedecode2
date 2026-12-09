// Imports a scores file (produced externally) and merges it into the active rule set.
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verify } from 'jsonwebtoken';

function verifyToken(request) {
  const token = request.cookies.get('token')?.value;
  if (!token) return null;
  try {
    return verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

function tierFor(score) {
  if (score >= 100) return 'ultra-flagship';
  if (score >= 85) return 'flagship';
  if (score >= 70) return 'upper-mid';
  if (score >= 50) return 'mid';
  return 'budget';
}

// Rule categories can exist under alias keys; write to every alias that exists
// (or the primary key if none do) so no stale alias overrides the imported value.
const ALIASES = {
  chipsets: ['chipsets'],
  cpus: ['cpus', 'cpu'],
  gpus: ['gpus', 'gpu'],
  displays: ['displays', 'display']
};

function parseScore(value) {
  const raw = typeof value === 'object' && value !== null ? value.score : value;
  const score = Number(raw);
  return Number.isFinite(score) ? score : null;
}

export async function POST(request) {
  try {
    const user = verifyToken(request);
    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { data } = await request.json();
    if (!data || typeof data !== 'object') {
      return NextResponse.json({ success: false, error: 'Invalid file: JSON object expected' }, { status: 400 });
    }

    const db = await connectDB();
    const activeRules = await db.collection('benchmarkRules').findOne({ isActive: true, type: 'scoring_rules' });
    if (!activeRules) {
      return NextResponse.json({ success: false, error: 'No active rule set. Initialize default rules first.' }, { status: 400 });
    }

    const rules = { ...activeRules.rules };
    const now = new Date().toISOString();
    const summary = {};
    const skipped = [];

    for (const [category, aliases] of Object.entries(ALIASES)) {
      const incoming = data[category];
      if (!incoming || typeof incoming !== 'object') continue;
      const targets = aliases.filter(a => rules[a]);
      if (!targets.length) targets.push(aliases[0]);
      for (const target of targets) rules[target] = { ...(rules[target] || {}) };

      let count = 0;
      for (const [name, value] of Object.entries(incoming)) {
        const score = parseScore(value);
        const key = name.toLowerCase().trim();
        if (!key || score == null) {
          skipped.push(`${category}: ${name}`);
          continue;
        }
        for (const target of targets) {
          rules[target][key] = { score, tier: tierFor(score), addedAt: now, addedBy: user.email || 'import' };
        }
        count++;
      }
      summary[category] = count;
    }

    if (data.ram && typeof data.ram === 'object') {
      rules.ram = { ...(rules.ram || {}) };
      let count = 0;
      for (const [gb, value] of Object.entries(data.ram)) {
        const score = parseScore(value);
        if (score == null) { skipped.push(`ram: ${gb}`); continue; }
        rules.ram[String(gb).trim()] = score;
        count++;
      }
      summary.ram = count;
    }

    if (data.build && typeof data.build === 'object') {
      rules.build = {
        ...(rules.build || {}),
        ipRatings: { ...(rules.build?.ipRatings || {}) },
        materials: { ...(rules.build?.materials || {}) }
      };
      let count = 0;
      for (const group of ['ipRatings', 'materials']) {
        for (const [name, value] of Object.entries(data.build[group] || {})) {
          const score = parseScore(value);
          if (score == null) { skipped.push(`build.${group}: ${name}`); continue; }
          rules.build[group][name.toLowerCase().trim()] = score;
          count++;
        }
      }
      summary.build = count;
    }

    const imported = Object.values(summary).reduce((a, b) => a + b, 0);
    if (!imported) {
      return NextResponse.json({ success: false, error: 'No valid scores found in file' }, { status: 400 });
    }

    const version = `${now.split('T')[0]}-${Date.now()}`;
    await db.collection('benchmarkRules').updateOne(
      { _id: activeRules._id },
      { $set: { rules, version, updatedAt: new Date(), updatedBy: user.userId } }
    );

    return NextResponse.json({ success: true, data: { imported, summary, skipped, version } });
  } catch (error) {
    console.error('Benchmark import error:', error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
