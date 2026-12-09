import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';

// GET /ClientApi/openapi/benchmarks
// Get benchmarks with filters, search, and sorting
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);

    // Check for filters action
    const action = searchParams.get('action');
    if (action === 'filters') {
      return GET_FILTERS();
    }

    // Query parameters
    const search = searchParams.get('search') || '';
    const deviceType = searchParams.get('deviceType') || '';
    const cpu = searchParams.get('cpu') || '';
    const gpu = searchParams.get('gpu') || '';
    const chipset = searchParams.get('chipset') || '';
    const battery = searchParams.get('battery') || ''; // min-max
    const storage = searchParams.get('storage') || ''; // min-max
    const sortBy = searchParams.get('sortBy') || 'score';
    const sortOrder = searchParams.get('sortOrder') || 'desc';
    const limit = Math.min(parseInt(searchParams.get('limit')) || 50, 10000);
    const page = Math.max(1, parseInt(searchParams.get('page')) || 1);
    const skip = (page - 1) * limit;

    const db = await connectDB();

    // Build filter object
    const filter = {};

    // Text search on mobile name
    if (search) {
      filter.$or = [
        { 'mobile.brand': { $regex: search, $options: 'i' } },
        { 'mobile.model': { $regex: search, $options: 'i' } },
        { 'mobileSlug': { $regex: search, $options: 'i' } },
        { 'extractedSpecs.chipset': { $regex: search, $options: 'i' } },
        { 'extractedSpecs.cpu': { $regex: search, $options: 'i' } },
        { 'extractedSpecs.gpu': { $regex: search, $options: 'i' } }
      ];
    }

    // Device type filter
    if (deviceType) {
      filter.deviceType = deviceType;
    }

    // CPU filter
    if (cpu) {
      filter['extractedSpecs.cpu'] = { $regex: cpu, $options: 'i' };
    }

    // GPU filter
    if (gpu) {
      filter['extractedSpecs.gpu'] = { $regex: gpu, $options: 'i' };
    }

    // Chipset filter
    if (chipset) {
      filter['extractedSpecs.chipset'] = { $regex: chipset, $options: 'i' };
    }

    // Battery filter (min-max) - using batteryCapacity field
    if (battery) {
      const [min, max] = battery.split('-').map(Number);
      if (!isNaN(min) && !isNaN(max)) {
        filter['extractedSpecs.batteryCapacity'] = { $gte: min, $lte: max };
      }
    }

    // Storage filter (min-max) - using maxStorage field
    if (storage) {
      const [min, max] = storage.split('-').map(Number);
      if (!isNaN(min) && !isNaN(max)) {
        filter['extractedSpecs.maxStorage'] = { $gte: min, $lte: max };
      }
    }

    // Build sort object - always by score
    const sortObj = { 'scores.overall': -1 };

    // Get total count for pagination
    const total = await db.collection('mobileBenchmarks').countDocuments(filter);

    // Fetch benchmarks
    const benchmarks = await db.collection('mobileBenchmarks')
      .find(filter)
      .sort(sortObj)
      .skip(skip)
      .limit(limit)
      .toArray();

    // Format response
    const benchmarksFormatted = benchmarks.map(b => ({
      ...b,
      lastUpdate: b.analyzedAt || b.updatedAt,
      lastUpdateFormatted: new Date(b.analyzedAt || b.updatedAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      })
    }));

    return NextResponse.json({
      success: true,
      data: {
        benchmarks: benchmarksFormatted,
        pagination: {
          total,
          page,
          limit,
          pages: Math.ceil(total / limit),
          hasMore: skip + limit < total
        }
      }
    }, {
      headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=7200' }
    });
  } catch (error) {
    console.error('Benchmark API error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}

// Get available filter options
async function GET_FILTERS() {
  try {
    const db = await connectDB();

    // Get distinct values for filters
    const [deviceTypes, cpus, gpus, chipsets] = await Promise.all([
      db.collection('mobileBenchmarks').distinct('deviceType'),
      db.collection('mobileBenchmarks').distinct('extractedSpecs.cpu'),
      db.collection('mobileBenchmarks').distinct('extractedSpecs.gpu'),
      db.collection('mobileBenchmarks').distinct('extractedSpecs.chipset')
    ]);

    // Get battery and storage ranges
    const specs = await db.collection('mobileBenchmarks')
      .find({})
      .project({
        'extractedSpecs.batteryCapacity': 1,
        'extractedSpecs.maxStorage': 1
      })
      .toArray();

    const batteries = specs.map(s => s.extractedSpecs?.batteryCapacity).filter(Boolean);
    const storages = specs.map(s => s.extractedSpecs?.maxStorage).filter(Boolean);

    const batteryMin = batteries.length > 0 ? Math.min(...batteries) : 0;
    const batteryMax = batteries.length > 0 ? Math.max(...batteries) : 6000;
    const storageMin = storages.length > 0 ? Math.min(...storages) : 0;
    const storageMax = storages.length > 0 ? Math.max(...storages) : 1000;

    return NextResponse.json({
      success: true,
      data: {
        deviceTypes: deviceTypes.filter(Boolean).sort(),
        cpus: cpus.filter(Boolean).sort(),
        gpus: gpus.filter(Boolean).sort(),
        chipsets: chipsets.filter(Boolean).sort(),
        batteryRange: { min: batteryMin, max: batteryMax },
        storageRange: { min: storageMin, max: storageMax }
      }
    });
  } catch (error) {
    console.error('Filters API error:', error);
    return NextResponse.json(
      { success: false, error: error.message },
      { status: 500 }
    );
  }
}
