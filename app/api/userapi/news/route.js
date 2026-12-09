import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';

const JWT_SECRET = process.env.JWT_SECRET;

// GET all News (Optimized)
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
        // { content: { $regex: search, $options: 'i' } } // Comment out if slow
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

    // Optimized aggregation with $facet
    const pipeline = [
      { $match: matchQuery },
      { $sort: { createdAt: -1 } },
      {
        $facet: {
          metadata: [{ $count: 'total' }],
          news: [
            { $skip: (page - 1) * limit },
            { $limit: limit },
            {
              $lookup: {
                from: 'newscategories',
                let: { 
                  ctId: {
                    $cond: {
                      if: { $eq: [{ $type: "$NewsType" }, "string"] },
                      then: {
                        $convert: {
                          input: "$NewsType",
                          to: "objectId",
                          onError: null,
                          onNull: null
                        }
                      },
                      else: "$NewsType"
                    }
                  }
                },
                pipeline: [
                  { $match: { $expr: { $eq: ['$_id', '$$ctId'] } } },
                  { $project: { title: 1, name: 1 } }
                ],
                as: 'newsTypeData'
              }
            },
            {
              $project: {
                _id: 1,
                title: 1,
                isActive: 1,
                isApproved: { $ifNull: ["$isApproved", false] }, // For Guest Logic
                remarks: 1, // For Guest Logic
                createdAt: 1,
                updatedAt: 1,
                views: 1,
                favorites: 1,
                NewsType: {
                  $ifNull: [
                    { $arrayElemAt: ['$newsTypeData.title', 0] },
                    { $arrayElemAt: ['$newsTypeData.name', 0] },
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

    const result = await db.collection('news').aggregate(pipeline).toArray();
    
    const total = result[0]?.metadata[0]?.total || 0;
    const news = result[0]?.news || [];

    return NextResponse.json({
      news, // specific key expected by frontend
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

// POST a new News (With Guest Quota)
export async function POST(request) {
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
    const data = await request.json();

    // 1. Fetch User details
    const user = await db.collection('usersadmin').findOne({ _id: new ObjectId(decoded.userId) });

    if (!user) {
        return NextResponse.json({ message: 'User not found' }, { status: 404 });
    }

    let isApproved = true; 
    let isActive = data.isActive !== undefined ? data.isActive : true;

    // 2. GUEST POST LOGIC
    if (user.isGuestPost) {
        // A. FORCE STATUS
        isApproved = false; 
        isActive = false;   

        // B. QUOTA CHECK (Strict Real-Time)
        // Check quota specific for 'news'
        const allowedLimit = user.articleQuota?.news?.allowed || 0;
        
        // Count how many news this user has ALREADY created
        const currentUsage = await db.collection('news').countDocuments({ 
            createdBy: decoded.userId 
        });

        // Check if limit is reached
        if (currentUsage >= allowedLimit) {
            return NextResponse.json(
                { 
                  message: `Quota Exceeded. You have used ${currentUsage} of ${allowedLimit} news posts. Please upgrade your package.` 
                }, 
                { status: 403 }
            );
        }
    }

    const newsItem = {
      ...data,
      createdBy: decoded.userId,
      createdAt: new Date(),
      updatedAt: new Date(),
      views: 0,
      favorites: 0,
      isApproved: isApproved,
      isActive: isActive
    };

    const result = await db.collection('news').insertOne(newsItem);

    return NextResponse.json({
      message: user.isGuestPost ? 'News submitted for approval' : 'News created successfully',
      NewsId: result.insertedId,
      isApproved: isApproved
    }, { status: 201 });

  } catch (error) {
    console.error('Error:', error);
    if (error.name === 'JsonWebTokenError') {
      return NextResponse.json({ message: 'Invalid token' }, { status: 401 });
    }
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
