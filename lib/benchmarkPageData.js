import { connectDB } from '@/lib/mongodb';

// Slim, serializable benchmark rows for the public /benchmark page.
// Called from an ISR page, so the database is queried at most once per revalidate window.
export async function getBenchmarkPageData() {
  const db = await connectDB();
  const docs = await db.collection('mobileBenchmarks')
    .find({})
    .project({
      mobileSlug: 1,
      deviceType: 1,
      scores: 1,
      'mobile.brand': 1,
      'mobile.model': 1,
      'mobile.ramStorage': 1,
      'extractedSpecs.chipset': 1,
      'extractedSpecs.cpu': 1,
      'extractedSpecs.gpu': 1,
      'extractedSpecs.maxRam': 1,
      recalculatedAt: 1,
      analyzedAt: 1,
      updatedAt: 1,
      createdAt: 1
    })
    .sort({ 'scores.overall': -1 })
    .toArray();

  let lastUpdated = 0;
  const chipsets = new Set();
  const cpus = new Set();
  const gpus = new Set();

  const benchmarks = docs.map(doc => {
    const times = [doc.recalculatedAt, doc.analyzedAt, doc.updatedAt, doc.createdAt]
      .map(value => (value ? new Date(value).getTime() : 0));
    lastUpdated = Math.max(lastUpdated, ...times);

    const specs = doc.extractedSpecs || {};
    if (specs.chipset) chipsets.add(specs.chipset);
    if (specs.cpu) cpus.add(specs.cpu);
    if (specs.gpu) gpus.add(specs.gpu);

    const ramStorage = doc.mobile?.ramStorage;
    const lastRam = Array.isArray(ramStorage) && ramStorage.length
      ? [{ ram: ramStorage[ramStorage.length - 1]?.ram }]
      : [];

    return {
      _id: String(doc._id),
      mobileSlug: doc.mobileSlug,
      deviceType: doc.deviceType,
      scores: doc.scores || {},
      mobile: { brand: doc.mobile?.brand, model: doc.mobile?.model, ramStorage: lastRam },
      extractedSpecs: {
        chipset: specs.chipset,
        cpu: specs.cpu,
        gpu: specs.gpu,
        maxRam: specs.maxRam
      }
    };
  });

  const sorted = set => [...set].sort();
  return {
    benchmarks,
    filters: { chipsets: sorted(chipsets), cpus: sorted(cpus), gpus: sorted(gpus) },
    lastUpdated: lastUpdated ? new Date(lastUpdated).toISOString() : null
  };
}
