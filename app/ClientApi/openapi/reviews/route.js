import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET;

const errorResponse = (message, status = 500) => {
  return NextResponse.json(
    { success: false, message },
    { 
      status,
      headers: { 'Content-Type': 'application/json' }
    }
  );
};

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const mobileSlug = searchParams.get('mobileSlug');
    
    if (!mobileSlug) {
      return errorResponse('Mobile slug is required', 400);
    }

    const db = await connectDB();
    
    // Get user ID from token if logged in (Optional for GET)
    let userId = null;
    const cookieStore = await cookies();
    const token = cookieStore.get('token');

    if (token) {
      try {
        const decoded = jwt.verify(token.value, JWT_SECRET);
        userId = decoded.userId;
      } catch (error) {
        console.error('Token verification failed:', error);
        // Continue without user ID - don't return error
      }
    }

    // Fetch all reviews for the mobile first
    const reviews = await db.collection('reviews')
      .aggregate([
        { 
          $match: { mobileSlug }
        },
        {
          $lookup: {
            from: 'clientuser',
            let: { userId: '$userId' },
            pipeline: [
              {
                $match: {
                  $expr: { $eq: ['$_id', '$$userId'] }
                }
              }
            ],
            as: 'userInfo'
          }
        },
        {
          $addFields: {
            userData: { $arrayElemAt: ['$userInfo', 0] },
            timeDiff: {
              $subtract: [new Date(), '$createdAt']
            }
          }
        },
        {
          $project: {
            _id: 1,
            userId: 1,
            ratings: 1,
            overall: 1,
            comment: 1,
            createdAt: 1,
            user: {
              _id: '$userData._id',
              name: '$userData.name',
              avatar: { $ifNull: ['$userData.avatar', '/default-avatar.jpg'] },
              country: { $ifNull: ['$userData.country', 'Unknown'] }
            },
            timeAgo: {
              $switch: {
                branches: [
                  {
                    case: { $lt: ['$timeDiff', 60000] },
                    then: 'Just now'
                  },
                  {
                    case: { $lt: ['$timeDiff', 3600000] },
                    then: {
                      $concat: [
                        { $toString: { $trunc: { $divide: ['$timeDiff', 60000] } } },
                        'm ago'
                      ]
                    }
                  },
                  {
                    case: { $lt: ['$timeDiff', 86400000] },
                    then: {
                      $concat: [
                        { $toString: { $trunc: { $divide: ['$timeDiff', 3600000] } } },
                        'h ago'
                      ]
                    }
                  },
                  {
                    case: { $lt: ['$timeDiff', 604800000] },
                    then: {
                      $concat: [
                        { $toString: { $trunc: { $divide: ['$timeDiff', 86400000] } } },
                        'd ago'
                      ]
                    }
                  }
                ],
                default: {
                  $dateToString: {
                    date: '$createdAt',
                    format: '%Y-%m-%d'
                  }
                }
              }
            }
          }
        },
        {
          $sort: { createdAt: -1 }
        }
      ])
      .toArray();

    // Calculate average ratings
    const ratingAspects = [
      'processor', 'gaming', 'multitasking', 'appLoading',
      'displayQuality', 'brightness', 'colorAccuracy', 'viewingAngles',
      'batteryLife', 'chargingSpeed', 'batteryDrain',
      'buildQuality', 'design', 'durability',
      'mainCamera', 'lowLight', 'selfieCamera', 'videoQuality',
      'userInterface', 'smoothness', 'updates'
    ];

    const averageRatings = {
      overall: 0
    };

    ratingAspects.forEach(aspect => {
      averageRatings[aspect] = 0;
    });

    if (reviews.length > 0) {
      reviews.forEach(review => {
        averageRatings.overall += review.overall || 0;
        ratingAspects.forEach(aspect => {
          if (review.ratings && review.ratings[aspect]) {
            averageRatings[aspect] += review.ratings[aspect];
          }
        });
      });

      // Calculate averages
      averageRatings.overall = reviews.length > 0 ? averageRatings.overall / reviews.length : 0;
      ratingAspects.forEach(aspect => {
        averageRatings[aspect] = reviews.length > 0 ? averageRatings[aspect] / reviews.length : 0;
      });
    }

    // Get user's review if they're logged in
    let userReview = null;
    if (userId) {
      userReview = reviews.find(review => 
        review.userId && review.userId.toString() === userId.toString()
      ) || null;
    }

    return NextResponse.json({ 
      success: true, 
      reviews,
      averageRatings,
      userReview,
      isAuthenticated: !!userId
    });

  } catch (error) {
    console.error('Error fetching reviews:', error);
    return errorResponse('Failed to fetch reviews');
  }
}

export async function POST(request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token');

    if (!token) {
      return errorResponse('Authentication required', 401);
    }

    let userId;
    try {
      const decoded = jwt.verify(token.value, JWT_SECRET);
      userId = decoded.userId;
    } catch (error) {
      return errorResponse('Invalid token', 401);
    }

    const body = await request.json();
    const { mobileSlug, ratings, comment, overall } = body;
    
    if (!mobileSlug) {
      return errorResponse('Mobile slug is required', 400);
    }

    if (!ratings || Object.keys(ratings).length === 0) {
      return errorResponse('Ratings are required', 400);
    }

    const db = await connectDB();

    // Check if user has already reviewed this mobile
    const existingReview = await db.collection('reviews').findOne({
      mobileSlug,
      userId: new ObjectId(userId)
    });

    if (existingReview) {
      return errorResponse('You have already reviewed this mobile', 400);
    }

    // Create new review
    const newReview = {
      userId: new ObjectId(userId),
      mobileSlug,
      ratings,
      overall,
      comment: comment?.trim() || '',
      createdAt: new Date()
    };

    const result = await db.collection('reviews').insertOne(newReview);

    // Update mobile's rating stats
    const allReviews = await db.collection('reviews')
      .find({ mobileSlug })
      .toArray();

    const totalRating = allReviews.reduce((sum, review) => sum + review.overall, 0);
    const averageRating = totalRating / allReviews.length;

    await db.collection('mobiles').updateOne(
      { slug: mobileSlug },
      {
        $set: {
          totalRating,
          averageRating,
          totalReviews: allReviews.length,
          updatedAt: new Date()
        }
      }
    );

    // Get complete review with user info
    const completeReview = await db.collection('reviews')
      .aggregate([
        {
          $match: { _id: result.insertedId }
        },
        {
          $lookup: {
            from: 'clientuser',
            localField: 'userId',
            foreignField: '_id',
            as: 'userInfo'
          }
        },
        {
          $addFields: {
            userData: { $arrayElemAt: ['$userInfo', 0] }
          }
        },
        {
          $project: {
            _id: 1,
            ratings: 1,
            overall: 1,
            comment: 1,
            createdAt: 1,
            user: {
              _id: '$userData._id',
              name: '$userData.name',
              avatar: { $ifNull: ['$userData.avatar', '/default-avatar.jpg'] },
              country: { $ifNull: ['$userData.country', 'Unknown'] }
            }
          }
        }
      ])
      .toArray()
      .then(reviews => reviews[0]);

    return NextResponse.json({ 
      success: true,
      review: completeReview
    });

  } catch (error) {
    console.error('Error creating review:', error);
    return errorResponse('Failed to create review');
  }
}

// Rest of the PUT and DELETE methods remain the same
export async function DELETE(request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token');

    if (!token) {
      return errorResponse('Authentication required', 401);
    }

    let userId;
    try {
      const decoded = jwt.verify(token.value, JWT_SECRET);
      userId = decoded.userId;
    } catch (error) {
      return errorResponse('Invalid token', 401);
    }

    const { searchParams } = new URL(request.url);
    const reviewId = searchParams.get('reviewId');

    if (!reviewId) {
      return errorResponse('Review ID is required', 400);
    }

    const db = await connectDB();

    // Verify the review belongs to the user
    const review = await db.collection('reviews').findOne({
      _id: new ObjectId(reviewId),
      userId: new ObjectId(userId)
    });

    if (!review) {
      return errorResponse('Review not found or unauthorized', 404);
    }

    // Delete the review
    await db.collection('reviews').deleteOne({
      _id: new ObjectId(reviewId)
    });

    // Update mobile's average ratings
    const mobileSlug = review.mobileSlug;
    const remainingReviews = await db.collection('reviews')
      .find({ mobileSlug })
      .toArray();

    const totalRating = remainingReviews.reduce((sum, review) => sum + review.overall, 0);
    const averageRating = remainingReviews.length > 0 ? totalRating / remainingReviews.length : 0;

    await db.collection('mobiles').updateOne(
      { slug: mobileSlug },
      {
        $set: {
          totalRating,
          averageRating,
          totalReviews: remainingReviews.length
        }
      }
    );

    // Update user's lastActive
    await db.collection('clientuser').updateOne(
      { _id: new ObjectId(userId) },
      { $set: { lastActive: new Date() } }
    );

    return NextResponse.json({ 
      success: true
    });

  } catch (error) {
    console.error('Error deleting review:', error);
    return errorResponse('Failed to delete review');
  }
}

export async function PUT(request) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('token');

    if (!token) {
      return errorResponse('Authentication required', 401);
    }

    let userId;
    try {
      const decoded = jwt.verify(token.value, JWT_SECRET);
      userId = decoded.userId;
    } catch (error) {
      return errorResponse('Invalid token', 401);
    }

    const { reviewId, ratings, comment, overall } = await request.json();
    
    if (!reviewId) {
      return errorResponse('Review ID is required', 400);
    }

    if (!ratings || Object.keys(ratings).length === 0) {
      return errorResponse('Ratings are required', 400);
    }

    const db = await connectDB();

    // Verify the review belongs to the user
    const existingReview = await db.collection('reviews').findOne({
      _id: new ObjectId(reviewId),
      userId: new ObjectId(userId)
    });

    if (!existingReview) {
      return errorResponse('Review not found or unauthorized', 404);
    }

    // Update the review
    await db.collection('reviews').updateOne(
      { _id: new ObjectId(reviewId) },
      {
        $set: {
          ratings,
          overall,
          comment: comment?.trim() || '',
          updatedAt: new Date()
        }
      }
    );

    // Update mobile's average ratings
    const mobileSlug = existingReview.mobileSlug;
    const allReviews = await db.collection('reviews')
      .find({ mobileSlug })
      .toArray();

    const totalRating = allReviews.reduce((sum, review) => sum + review.overall, 0);
    const averageRating = totalRating / allReviews.length;

    await db.collection('mobiles').updateOne(
      { slug: mobileSlug },
      {
        $set: {
          totalRating,
          averageRating,
          totalReviews: allReviews.length
        }
      }
    );

    // Update user's lastActive
    await db.collection('clientuser').updateOne(
      { _id: new ObjectId(userId) },
      { $set: { lastActive: new Date() } }
    );

    // Get updated review with user info
    const updatedReview = await db.collection('reviews')
      .aggregate([
        {
          $match: { _id: new ObjectId(reviewId) }
        },
        {
          $lookup: {
            from: 'clientuser',
            localField: 'userId',
            foreignField: '_id',
            as: 'userInfo'
          }
        },
        {
          $addFields: {
            userData: { $arrayElemAt: ['$userInfo', 0] }
          }
        },
        {
          $project: {
            _id: 1,
            ratings: 1,
            overall: 1,
            comment: 1,
            createdAt: 1,
            updatedAt: 1,
            user: {
              _id: '$userData._id',
              name: '$userData.name',
              avatar: { $ifNull: ['$userData.avatar', '/default-avatar.jpg'] },
              country: { $ifNull: ['$userData.country', 'Unknown'] }
            },
            timeAgo: {
              $let: {
                vars: {
                  diff: { $subtract: [new Date(), '$createdAt'] }
                },
                in: {
                  $switch: {
                    branches: [
                      {
                        case: { $lt: ['$$diff', 60000] },
                        then: 'Just now'
                      },
                      {
                        case: { $lt: ['$$diff', 3600000] },
                        then: {
                          $concat: [
                            { $toString: { $trunc: { $divide: ['$$diff', 60000] } } },
                            'm ago'
                          ]
                        }
                      },
                      {
                        case: { $lt: ['$$diff', 86400000] },
                        then: {
                          $concat: [
                            { $toString: { $trunc: { $divide: ['$$diff', 3600000] } } },
                            'h ago'
                          ]
                        }
                      }
                    ],
                    default: {
                      $dateToString: {
                        date: '$createdAt',
                        format: '%d/%m/%y %H:%M'
                      }
                    }
                  }
                }
              }
            }
          }
        }
      ])
      .toArray()
      .then(reviews => reviews[0]);

    return NextResponse.json({ 
      success: true,
      review: updatedReview
    });

  } catch (error) {
    console.error('Error updating review:', error);
    return errorResponse('Failed to update review');
  }
}