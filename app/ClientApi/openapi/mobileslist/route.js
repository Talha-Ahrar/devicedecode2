import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';

const corsHeaders = {
  'Content-Type': 'application/json',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, User-Agent, Accept',
};

export async function GET(request) {
  const startTime = Date.now();

  try {
    const { searchParams } = new URL(request.url);

    // Default params
    const page = Math.max(1, parseInt(searchParams.get('page')) || 1);
    const limit = Math.min(parseInt(searchParams.get('limit')) || 10, 50);
    const sortBy = searchParams.get('sort') || 'latest';
    
    // Get current date for "Coming Soon" calculation
    const today = new Date().toISOString().split('T')[0];

    const db = await connectDB();
    const collection = db.collection('mobiles');

    // --- QUERY CONSTRUCTION ---
    let baseQuery = { isActive: true };
    let searchQuery = null;
    let releaseStatusQuery = null;

    // 1. Brand Filter (FIXED: Uses Regex to ignore spaces/case)
    const brand = searchParams.get('brand');
    if (brand) {
      baseQuery.brand = { $regex: brand.trim(), $options: 'i' };
    }

    // 2. RAM Filter
    const ram = searchParams.get('ram');
    if (ram) {
      baseQuery['ramStorage.ram'] = parseInt(ram.replace(/\D/g, ''));
    }

    // 3. Storage Filter
    const storage = searchParams.get('storage');
    if (storage) {
      baseQuery['ramStorage.storage'] = parseInt(storage.replace(/\D/g, ''));
    }

    // 4. Year Filter
    const year = searchParams.get('year');
    if (year) {
      baseQuery.$or = [
        { releaseDate: { $regex: `^${year}` } },
        { expectedReleaseDate: { $regex: `^${year}` } }
      ];
    }

    // 5. Release Status Logic
    const releaseStatus = searchParams.get('releaseStatus');
    
    if (releaseStatus === 'coming-soon') {
      releaseStatusQuery = {
        $or: [
          { releaseDate: 'Coming Soon' }, // Explicit Label
          { expectedReleaseDate: { $nin: ['', null] } }, // Has Expected Date
          { releaseDate: { $gt: today } } // Future Release Date
        ]
      };
    } else if (releaseStatus === 'released') {
      releaseStatusQuery = {
        $and: [
          { releaseDate: { $ne: 'Coming Soon', $exists: true } },
          { releaseDate: { $lte: today } }, // Past or Today
          { 
            $or: [
              { expectedReleaseDate: '' },
              { expectedReleaseDate: { $exists: false } },
              { expectedReleaseDate: null }
            ]
          }
        ]
      };
    }

    // 6. Search Bar
    const search = searchParams.get('search');
    if (search) {
      const searchClean = search.trim();
      searchQuery = {
        $or: [
          { brand: { $regex: searchClean, $options: 'i' } },
          { model: { $regex: searchClean, $options: 'i' } },
          { seoTitle: { $regex: searchClean, $options: 'i' } } 
        ]
      };
    }

    // --- COMBINE ALL CONDITIONS ---
    let finalQuery = baseQuery;
    const additionalConditions = [];

    if (releaseStatusQuery) additionalConditions.push(releaseStatusQuery);
    if (searchQuery) additionalConditions.push(searchQuery);

    if (additionalConditions.length > 0) {
      finalQuery = {
        $and: [
          baseQuery,
          ...additionalConditions
        ]
      };
    }

    // --- PRICE FILTER CHECK ---
    const priceRange = searchParams.get('priceRange');
    let priceMin = null;
    let priceMax = null;

    if (priceRange) {
      [priceMin, priceMax] = priceRange.split('-').map(Number);
    }

    // --- OPTIMIZED EXECUTION ---
    
    // We create promises for Count and Data to run them in parallel
    const promises = [];

    // 1. COUNT QUERY (Fastest Possible Method)
    if (priceMin !== null && priceMax !== null) {
      // SLOW PATH: If filtering by price, we MUST run aggregation to convert strings to numbers
      const countPipeline = [
        { $match: finalQuery },
        { $project: { Price: 1 } }, // Only fetch Price field
        {
          $addFields: {
            priceNumeric: {
              $map: {
                input: { $ifNull: ['$Price', []] },
                as: 'priceItem',
                in: { $toDouble: '$$priceItem.price' }
              }
            }
          }
        },
        {
           $match: {
              priceNumeric: { $elemMatch: { $gte: priceMin, $lte: priceMax } }
           }
        },
        { $count: 'total' }
      ];
      promises.push(collection.aggregate(countPipeline).toArray());
    } else {
      // FAST PATH: Standard MongoDB count (Instant)
      promises.push(collection.countDocuments(finalQuery));
    }

    // 2. DATA QUERY (Main Pipeline)
    const pipeline = [
      { $match: finalQuery },
      {
        $addFields: {
          // Normalize Dates for Sorting
          releaseDateConverted: {
            $cond: {
              if: {
                 $and: [
                   { $ne: ['$releaseDate', 'Coming Soon'] },
                   { $ne: ['$releaseDate', null] }
                 ] 
              },
              then: { $dateFromString: { dateString: '$releaseDate', onError: null, onNull: null } },
              else: null
            }
          },
          expectedReleaseDateConverted: {
            $cond: {
              if: { $and: [{ $ne: ['$expectedReleaseDate', ''] }, { $ne: ['$expectedReleaseDate', null] }] },
              then: { $dateFromString: { dateString: '$expectedReleaseDate', onError: null, onNull: null } },
              else: null
            }
          },
          // Normalize Price for Filtering
          priceNumeric: {
            $map: {
              input: { $ifNull: ['$Price', []] },
              as: 'priceItem',
              in: { $toDouble: '$$priceItem.price' }
            }
          }
        }
      },
      {
        $addFields: {
          combinedSortDate: {
            $ifNull: ['$releaseDateConverted', '$expectedReleaseDateConverted', new Date(0)]
          }
        }
      }
    ];

    // Apply Price Filter to Data Pipeline if exists
    if (priceMin !== null && priceMax !== null) {
      pipeline.push({
        $match: {
          priceNumeric: {
            $elemMatch: { $gte: priceMin, $lte: priceMax }
          }
        }
      });
    }

    // Sorting
    let sortStage = {};
    switch (sortBy) {
      case 'views':
        sortStage = { 'views.default': -1, combinedSortDate: -1 };
        break;
      case 'favorites':
        sortStage = { 'favorites.default': -1, combinedSortDate: -1 };
        break;
      case 'price-asc':
        sortStage = { 'priceNumeric': 1, combinedSortDate: -1 };
        break;
      case 'price-desc':
        sortStage = { 'priceNumeric': -1, combinedSortDate: -1 };
        break;
      case 'coming-soon':
        sortStage = {
          expectedReleaseDateConverted: 1, 
          releaseDateConverted: -1,
          _id: -1 
        };
        break;
      case 'latest':
      default:
        sortStage = { combinedSortDate: -1, _id: -1 };
        break;
    }

    pipeline.push({ $sort: sortStage });
    
    // Pagination
    pipeline.push({ $skip: (page - 1) * limit });
    pipeline.push({ $limit: limit });

    // Add Data Promise
    promises.push(collection.aggregate(pipeline).toArray());

    // EXECUTE PARALLEL
    const [countResult, mobiles] = await Promise.all(promises);

    // Resolve Total Count based on method used
    let totalResult = 0;
    if (priceMin !== null && priceMax !== null) {
       // Aggregation result is an array [{total: 50}]
       totalResult = Array.isArray(countResult) && countResult[0] ? countResult[0].total : 0;
    } else {
       // countDocuments result is a number
       totalResult = countResult;
    }

    // Transform Data
    const transformedMobiles = mobiles.map(mobile => ({
      _id: mobile._id.toString(),
      brand: mobile.brand,
      model: mobile.model,
      name: `${mobile.brand} ${mobile.model}`,
      slug: mobile.slug,
      headerImage: mobile.headerImage,
      specs: {
        ram: mobile.ramStorage?.[0]?.ram ? `${mobile.ramStorage[0].ram}GB` : 'N/A',
        storage: mobile.ramStorage?.[0]?.storage ? `${mobile.ramStorage[0].storage}GB` : 'N/A'
      },
      price: mobile.Price?.[0]?.price || '0',
      prices: mobile.Price || [],
      releaseDate: mobile.releaseDate || 'Coming Soon',
      expectedReleaseDate: mobile.expectedReleaseDate || '',
    }));

    return NextResponse.json({
      success: true,
      data: transformedMobiles,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalResult / limit),
        totalItems: totalResult,
        itemsPerPage: limit
      },
      meta: { responseTime: Date.now() - startTime }
    }, {
      headers: { ...corsHeaders, 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' }
    });

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({
      success: false,
      message: 'Server Error',
      error: error.message,
      data: []
    }, { status: 500, headers: corsHeaders });
  }
}

export async function OPTIONS() {
  return NextResponse.json({ message: 'OK' }, { headers: corsHeaders });
}