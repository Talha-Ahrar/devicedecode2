import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET;

export async function GET(request) {
  try {
    if (!JWT_SECRET) {
      return NextResponse.json({ error: 'JWT_SECRET is not defined' }, { status: 500 });
    }

    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const db = await connectDB();

    // Parse query parameters
    const url = new URL(request.url);
    const page = parseInt(url.searchParams.get('page')) || 1;
    const limit = Math.min(parseInt(url.searchParams.get('limit')) || 20, 100); 
    const search = url.searchParams.get('search');
    const status = url.searchParams.get('status');
    const viewsMin = url.searchParams.get('viewsMin');
    const viewsMax = url.searchParams.get('viewsMax');
    const isFavorite = url.searchParams.get('isFavorite') === 'true';

    // Build optimized match query
    const matchQuery = { createdBy: decoded.userId };

    if (search) {
      matchQuery.$or = [
        { title: { $regex: search, $options: 'i' } },
        // Removed content search to speed up query if not indexed properly, 
        // or keep it if strictly necessary. 
        // { content: { $regex: search, $options: 'i' } } 
      ];
    }

    if (status === 'active') matchQuery.isActive = true;
    else if (status === 'inactive') matchQuery.isActive = false;

    if (viewsMin || viewsMax) {
      matchQuery['views.default'] = {};
      if (viewsMin) matchQuery['views.default'].$gte = parseInt(viewsMin);
      if (viewsMax) matchQuery['views.default'].$lte = parseInt(viewsMax);
    }

    if (isFavorite) {
      matchQuery['favorites.default'] = { $gt: 0 };
    }

    // Optimized aggregation pipeline
    const pipeline = [
      { $match: matchQuery },
      { $sort: { createdAt: -1 } },
      {
        $facet: {
          metadata: [{ $count: 'total' }],
          articles: [
            { $skip: (page - 1) * limit },
            { $limit: limit },
            {
              $lookup: {
                from: 'articlecategories',
                let: { 
                  ctId: {
                    $cond: {
                      if: { $eq: [{ $type: "$contentType" }, "string"] },
                      then: {
                        $convert: {
                          input: "$contentType",
                          to: "objectId",
                          onError: null,
                          onNull: null
                        }
                      },
                      else: "$contentType"
                    }
                  }
                },
                pipeline: [
                  { $match: { $expr: { $eq: ['$_id', '$$ctId'] } } },
                  { $project: { title: 1, name: 1 } }
                ],
                as: 'contentTypeData'
              }
            },
            {
              // --- OPTIMIZATION HERE: ONLY SELECT LIGHTWEIGHT FIELDS ---
              $project: {
                _id: 1,
                title: 1,
                // content: 0,  <-- REMOVED (Heavy)
                // headerImage: 0, <-- REMOVED (Heavy)
                // tags: 0, <-- REMOVED
                updatedAt: 1,
                isActive: 1,
                isApproved: { $ifNull: ["$isApproved", false] },
                approvalStatus: 1, // Added for Guest Users
                remarks: 1,        // Added for Guest Users
                createdAt: 1,
                views: 1,
                contentType: {
                  $ifNull: [
                    { $arrayElemAt: ['$contentTypeData.title', 0] },
                    { $arrayElemAt: ['$contentTypeData.name', 0] },
                    "$categoryName",
                    'N/A'
                  ]
                }
              }
            }
          ]
        }
      }
    ];

    const result = await db.collection('articles').aggregate(pipeline).toArray();
    
    const total = result[0]?.metadata[0]?.total || 0;
    const articles = result[0]?.articles || [];

    return NextResponse.json({
      articles,
      total,
      page,
      totalPages: Math.ceil(total / limit)
    }, {
      headers: {
        'Cache-Control': 'private, no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0'
      }
    });

  } catch (error) {
    console.error('Error:', error);
    if (error.name === 'JsonWebTokenError') {
      return NextResponse.json({ message: 'Invalid token' }, { status: 401 });
    }
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
