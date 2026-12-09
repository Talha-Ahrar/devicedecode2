function toText(value) {
  return String(value || '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
}

export function normalizeBenchmarkName(value) {
  return toText(value)
    .toLowerCase()
    .replace(/\b(qualcomm|mediatek|samsung|apple|google|huawei|hisilicon|arm|broadcom)\b/g, ' ')
    .replace(/\b(5g|4g|bionic|soc)\b/g, ' ')
    .replace(/[,_+./:-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractBenchmarkSpecs(mobile) {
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

  const sections = mobile?.sections || {};
  const getDescription = (section, titlePattern) => {
    const row = (sections[section] || []).find(item =>
      titlePattern.test(toText(item.title))
    );
    return row ? toText(row.description) : '';
  };

  specs.chipset = getDescription('PLATFORM', /\b(chipset|chip)\b/i);
  specs.cpu = getDescription('PLATFORM', /\bcpu\b/i);
  specs.gpu = getDescription('PLATFORM', /\bgpu\b/i);

  const display = getDescription('DISPLAY', /\b(type|technology)\b/i);
  specs.displayType = display;
  const hz = display.match(/(\d+(?:\.\d+)?)\s*(?:hz|hz refresh)/i);
  if (hz) specs.refreshRate = parseInt(hz[1], 10);

  const refreshRow = getDescription('DISPLAY', /refresh/i);
  const refreshMatch = refreshRow.match(/(\d+(?:\.\d+)?)\s*hz/i);
  if (refreshMatch) specs.refreshRate = parseInt(refreshMatch[1], 10);

  const batteryText = getDescription('BATTERY', /\b(type|battery)\b/i);
  const batteryMatch = batteryText.match(/(\d[\d,.]*)\s*(?:mah|mwh)/i);
  if (batteryMatch) specs.batteryCapacity = parseInt(batteryMatch[1].replace(/[, ]/g, ''), 10);

  const chargingText = (sections.BATTERY || [])
    .filter(item => /\bcharg/i.test(toText(item.title)))
    .map(item => toText(item.description))
    .join(' ');
  const chargingMatch = chargingText.match(/(\d+(?:\.\d+)?)\s*w\b/i);
  if (chargingMatch) specs.chargingSpeed = parseFloat(chargingMatch[1]);

  const cameraTexts = (sections['MAIN CAMERA'] || []).map(item => toText(item.description));
  for (const text of cameraTexts) {
    for (const match of text.matchAll(/(\d+(?:\.\d+)?)\s*mp/gi)) {
      specs.mainCamera = Math.max(specs.mainCamera, parseFloat(match[1]));
    }
  }

  const bodyText = (sections.BODY || []).map(item =>
    `${toText(item.title)} ${toText(item.description)}`
  ).join(' ').toLowerCase();
  const ipMatch = bodyText.match(/\bip(\d{2})\b/i);
  specs.ipRating = ipMatch ? `ip${ipMatch[1]}` : 'none';
  if (bodyText.includes('titanium')) specs.buildMaterial = 'titanium';
  else if (bodyText.includes('ceramic')) specs.buildMaterial = 'ceramic';
  else if (bodyText.includes('gorilla glass') || bodyText.includes('glass')) specs.buildMaterial = 'glass';
  else if (bodyText.includes('aluminum') || bodyText.includes('aluminium')) specs.buildMaterial = 'aluminum';
  else if (bodyText.includes('plastic') || bodyText.includes('polycarbonate')) specs.buildMaterial = 'plastic';

  if (Array.isArray(mobile?.ramStorage) && mobile.ramStorage.length) {
    specs.maxRam = Math.max(...mobile.ramStorage.map(item => Number(item.ram) || 0));
    specs.maxStorage = Math.max(...mobile.ramStorage.map(item => Number(item.storage) || 0));
  }

  return specs;
}

export function detectBenchmarkDeviceType(mobile) {
  const slug = toText(mobile?.slug).toLowerCase();
  const brand = toText(mobile?.brand).toLowerCase();
  const model = toText(mobile?.model).toLowerCase();

  if (brand === 'apple' || slug.includes('iphone') || slug.includes('apple')) {
    if (slug.includes('ipad') || model.includes('ipad')) return 'tablet';
    return 'ios';
  }

  if (/(tab|pad|tablet|fold|flip|mate x)/i.test(`${slug} ${model}`)) return 'tablet';
  return 'android';
}

function getDeviceRules(rules, deviceType) {
  if (!rules) return {};
  const deviceRules = rules[deviceType];
  if (!deviceRules) return rules;

  return {
    ...rules,
    ...deviceRules,
    chipsets: { ...(rules.chipsets || {}), ...(deviceRules.chipsets || {}) },
    cpus: { ...(rules.cpus || {}), ...(rules.cpu || {}), ...(deviceRules.cpus || {}), ...(deviceRules.cpu || {}) },
    cpu: { ...(rules.cpus || {}), ...(rules.cpu || {}), ...(deviceRules.cpus || {}), ...(deviceRules.cpu || {}) },
    gpus: { ...(rules.gpus || {}), ...(rules.gpu || {}), ...(deviceRules.gpus || {}), ...(deviceRules.gpu || {}) },
    gpu: { ...(rules.gpus || {}), ...(rules.gpu || {}), ...(deviceRules.gpus || {}), ...(deviceRules.gpu || {}) },
    display: { ...(rules.display || {}), ...(rules.displays || {}), ...(deviceRules.display || {}), ...(deviceRules.displays || {}) },
    displays: { ...(rules.display || {}), ...(rules.displays || {}), ...(deviceRules.display || {}), ...(deviceRules.displays || {}) },
    build: {
      ...(rules.build || {}),
      ...(deviceRules.build || {}),
      ipRatings: {
        ...(rules.build?.ipRatings || {}),
        ...(deviceRules.build?.ipRatings || {})
      },
      materials: {
        ...(rules.build?.materials || {}),
        ...(deviceRules.build?.materials || {})
      }
    }
  };
}

function findRule(value, categoryRules) {
  if (!value || !categoryRules || typeof categoryRules !== 'object') return null;

  const normalizedValue = normalizeBenchmarkName(value);
  if (!normalizedValue) return null;

  const entries = Object.entries(categoryRules);
  for (const [key, data] of entries) {
    if (normalizeBenchmarkName(key) === normalizedValue) {
      return { key, data };
    }
  }

  let best = null;
  let bestCoverage = 0;

  for (const [key, data] of entries) {
    const normalizedKey = normalizeBenchmarkName(key);
    if (!normalizedKey) continue;

    if (normalizedValue.includes(normalizedKey) || normalizedKey.includes(normalizedValue)) {
      const shorter = Math.min(normalizedKey.length, normalizedValue.length);
      const longer = Math.max(normalizedKey.length, normalizedValue.length);
      const coverage = shorter / longer;
      if (coverage >= 0.55 && coverage > bestCoverage) {
        best = { key, data };
        bestCoverage = coverage;
      }
    }
  }

  return best;
}

function scoreFromRule(value, categoryRules) {
  const match = findRule(value, categoryRules);
  if (!match) return { score: null, match: null };
  const score = typeof match.data === 'number' ? match.data : match.data?.score;
  return { score: score == null ? null : Number(score), match };
}

function scoreCpu(specs, rules) {
  const text = `${toText(specs.cpu)} ${toText(specs.chipset)}`;
  const cpuRules = rules.cpus || rules.cpu || {};

  // Full CPU descriptions must win over generic clock/core fallbacks.
  const exact = scoreFromRule(specs.cpu, cpuRules);
  if (exact.score != null) return exact.score;

  const corePatterns = [
    ['cortex x4', 100], ['cortex x3', 96], ['cortex x2', 91],
    ['cortex x1', 86], ['cortex a720', 88], ['cortex a715', 82],
    ['cortex a710', 78], ['cortex a78', 75], ['cortex a77', 72],
    ['cortex a76', 70], ['cortex a75', 65], ['cortex a73', 58],
    ['cortex a520', 65], ['cortex a510', 60], ['cortex a55', 50],
    ['cortex a53', 40], ['cortex a35', 30]
  ];

  const normalized = normalizeBenchmarkName(text);
  for (const [core, fallbackScore] of corePatterns) {
    if (normalized.includes(core)) {
      const match = scoreFromRule(core, cpuRules);
      return match.score == null ? fallbackScore : match.score;
    }
  }

  const appleMatch = normalized.match(/hexa core|octa core|apple.*efficiency|apple.*performance/i);
  if (appleMatch) {
    const hexa = scoreFromRule('hexa-core', cpuRules);
    if (hexa.score != null) return hexa.score;
  }

  return null;
}

function scoreRam(ram, ramRules) {
  if (!ram) return null;
  if (!ramRules || typeof ramRules !== 'object') return null;
  if (ramRules[ram.toString()] != null) return Number(ramRules[ram.toString()]);

  if (ram >= 24) return 100;
  if (ram >= 18) return 100;
  if (ram >= 16) return 95;
  if (ram >= 12) return 85;
  if (ram >= 8) return 70;
  if (ram >= 6) return 55;
  if (ram >= 4) return 40;
  if (ram >= 3) return 30;
  return 20;
}

function scoreRange(value, ranges) {
  if (!value || !Array.isArray(ranges)) return null;
  const match = ranges.find(range => value >= range.min && value <= range.max);
  return match ? Number(match.score) : null;
}

export function calculateBenchmarkScores(specs, allRules, deviceType = 'android') {
  const rules = getDeviceRules(allRules, deviceType);
  const mismatches = [];

  const chipsetResult = scoreFromRule(specs.chipset, rules.chipsets);
  const gpuResult = scoreFromRule(specs.gpu, rules.gpus || rules.gpu);
  const displayResult = scoreFromRule(
    specs.displayType,
    rules.display || rules.displays
  );
  const cpuScore = scoreCpu(specs, rules);
  const ramScore = scoreRam(specs.maxRam, rules.ram);

  const addMismatch = (category, original, reason) => {
    if (!toText(original)) return;
    mismatches.push({
      category,
      original: toText(original),
      normalized: normalizeBenchmarkName(original),
      reason
    });
  };

  if (chipsetResult.score == null) addMismatch('chipsets', specs.chipset, 'Not found in rules');
  if (cpuScore == null) addMismatch('cpus', specs.cpu, 'Not found in rules');
  if (gpuResult.score == null) addMismatch('gpus', specs.gpu, 'Not found in rules');
  if (displayResult.score == null) addMismatch('displays', specs.displayType, 'Not found in rules');

  let displayScore = displayResult.score;
  if (displayScore == null) displayScore = 50;

  const refreshScore = rules.refreshRates?.[String(specs.refreshRate)]
    ?? rules.refreshRate?.[String(specs.refreshRate)]
    ?? null;
  if (refreshScore != null) {
    displayScore = Math.round((displayScore + Number(refreshScore)) / 2);
  }

  const ipScore = rules.build?.ipRatings?.[String(specs.ipRating).toUpperCase()]
    ?? rules.build?.ipRatings?.[String(specs.ipRating).toLowerCase()]
    ?? null;
  const materialScore = rules.build?.materials
    ? Object.entries(rules.build.materials).find(([name]) =>
        normalizeBenchmarkName(name) === normalizeBenchmarkName(specs.buildMaterial)
      )?.[1] ?? null
    : null;
  const buildScore = ipScore != null || materialScore != null
    ? Math.round(((ipScore ?? 30) + (materialScore ?? 50)) / 2)
    : 50;

  const scores = {
    chipset: chipsetResult.score == null ? 50 : chipsetResult.score,
    cpu: cpuScore == null ? 50 : cpuScore,
    gpu: gpuResult.score == null ? 50 : gpuResult.score,
    display: displayScore,
    build: buildScore,
    ram: ramScore == null ? 50 : ramScore,
    overall: 50
  };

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

  return { scores, mismatches, specs };
}
