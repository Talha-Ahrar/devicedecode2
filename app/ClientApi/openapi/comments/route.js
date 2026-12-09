// app/ClientApi/openapi/comments/route.js
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET;

// Helper function to get token from cookies
function getTokenFromCookies(request) {
  const cookieHeader = request.headers.get('cookie');
  if (!cookieHeader) return null;
  
  const cookies = cookieHeader.split(';').reduce((acc, cookie) => {
    const [key, value] = cookie.trim().split('=');
    acc[key] = value;
    return acc;
  }, {});
  
  return cookies.token;
}

// Get comments for any content type
// Updated GET function in /ClientApi/openapi/comments/route.js
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get('slug');
    const contentType = searchParams.get('contentType') || 'default';
    const sortBy = searchParams.get('sort') || 'recent';
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 20;
    const skip = (page - 1) * limit;
    
    if (!slug) {
      return NextResponse.json({ 
        success: false, 
        message: 'Content slug is required' 
      }, { 
        status: 400 
      });
    }

    const db = await connectDB();

    // Get user ID from token if available
    let userId = null;
    const token = getTokenFromCookies(request);
    if (token) {
      try {
        const decoded = jwt.verify(token, JWT_SECRET);
        userId = decoded.userId;
      } catch (error) {
        // Invalid token, continue without user authentication
      }
    }

    // Count total TOP-LEVEL comments for pagination
    const totalComments = await db.collection('comments').countDocuments({ 
      slug, 
      contentType,
      parentId: null 
    });

    const hasMore = totalComments > skip + limit;

    // First, get top-level comments
    let topLevelComments = await db.collection('comments')
      .aggregate([
        { 
          $match: { 
            slug,
            contentType,
            parentId: null
          } 
        },
        {
          $lookup: {
            from: 'clientuser',
            localField: 'userId',
            foreignField: '_id',
            as: 'user'
          }
        },
        {
          $lookup: {
            from: 'commentLikes',
            localField: '_id',
            foreignField: 'commentId',
            as: 'likes'
          }
        },
        {
          $addFields: {
            likesCount: { $size: '$likes' },
            isLiked: userId ? {
              $in: [new ObjectId(userId), '$likes.userId']
            } : false,
            user: { $arrayElemAt: ['$user', 0] },
            timeAgo: {
              $cond: {
                if: { $lt: [{ $subtract: [new Date(), '$createdAt'] }, 60000] },
                then: 'Just now',
                else: {
                  $cond: {
                    if: { $lt: [{ $subtract: [new Date(), '$createdAt'] }, 3600000] },
                    then: { $concat: [{ $toString: { $floor: { $divide: [{ $subtract: [new Date(), '$createdAt'] }, 60000] } } }, 'm ago'] },
                    else: {
                      $cond: {
                        if: { $lt: [{ $subtract: [new Date(), '$createdAt'] }, 86400000] },
                        then: { $concat: [{ $toString: { $floor: { $divide: [{ $subtract: [new Date(), '$createdAt'] }, 3600000] } } }, 'h ago'] },
                        else: {
                          $cond: {
                            if: { $lt: [{ $subtract: [new Date(), '$createdAt'] }, 2592000000] },
                            then: { $concat: [{ $toString: { $floor: { $divide: [{ $subtract: [new Date(), '$createdAt'] }, 86400000] } } }, 'd ago'] },
                            else: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        },
        {
          $project: {
            _id: 1,
            content: 1,
            createdAt: 1,
            timeAgo: 1,
            likesCount: 1,
            isLiked: 1,
            contentType: 1,
            slug: 1,
            parentId: 1,
            user: {
              _id: '$user._id',
              name: '$user.name',
              avatar: '$user.avatar',
              country: { $ifNull: ['$user.country', 'Unknown'] }
            }
          }
        },
        {
          $sort: sortBy === 'likes' 
            ? { likesCount: -1, createdAt: -1 }
            : { createdAt: -1 }
        },
        {
          $skip: skip
        },
        {
          $limit: limit
        }
      ])
      .toArray();

    // Now get replies for these top-level comments
    const parentIds = topLevelComments.map(comment => comment._id);
    
    let replies = [];
    if (parentIds.length > 0) {
      replies = await db.collection('comments')
        .aggregate([
          { 
            $match: { 
              slug,
              contentType,
              parentId: { $in: parentIds }
            } 
          },
          {
            $lookup: {
              from: 'clientuser',
              localField: 'userId',
              foreignField: '_id',
              as: 'user'
            }
          },
          {
            $lookup: {
              from: 'commentLikes',
              localField: '_id',
              foreignField: 'commentId',
              as: 'likes'
            }
          },
          {
            $addFields: {
              likesCount: { $size: '$likes' },
              isLiked: userId ? {
                $in: [new ObjectId(userId), '$likes.userId']
              } : false,
              user: { $arrayElemAt: ['$user', 0] },
              timeAgo: {
                $cond: {
                  if: { $lt: [{ $subtract: [new Date(), '$createdAt'] }, 60000] },
                  then: 'Just now',
                  else: {
                    $cond: {
                      if: { $lt: [{ $subtract: [new Date(), '$createdAt'] }, 3600000] },
                      then: { $concat: [{ $toString: { $floor: { $divide: [{ $subtract: [new Date(), '$createdAt'] }, 60000] } } }, 'm ago'] },
                      else: {
                        $cond: {
                          if: { $lt: [{ $subtract: [new Date(), '$createdAt'] }, 86400000] },
                          then: { $concat: [{ $toString: { $floor: { $divide: [{ $subtract: [new Date(), '$createdAt'] }, 3600000] } } }, 'h ago'] },
                          else: {
                            $cond: {
                              if: { $lt: [{ $subtract: [new Date(), '$createdAt'] }, 2592000000] },
                              then: { $concat: [{ $toString: { $floor: { $divide: [{ $subtract: [new Date(), '$createdAt'] }, 86400000] } } }, 'd ago'] },
                              else: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }
                            }
                          }
                        }
                      }
                    }
                  }
                }
              }
            }
          },
          {
            $project: {
              _id: 1,
              content: 1,
              createdAt: 1,
              timeAgo: 1,
              likesCount: 1,
              isLiked: 1,
              contentType: 1,
              slug: 1,
              parentId: 1,
              user: {
                _id: '$user._id',
                name: '$user.name',
                avatar: '$user.avatar',
                country: { $ifNull: ['$user.country', 'Unknown'] }
              }
            }
          },
          {
            $sort: { createdAt: 1 } // Replies sorted by creation time (oldest first)
          }
        ])
        .toArray();
    }

    // Combine top-level comments with their replies
    const commentsWithReplies = topLevelComments.map(comment => {
      const commentReplies = replies.filter(reply => 
        reply.parentId.toString() === comment._id.toString()
      );
      
      return {
        ...comment,
        replies: commentReplies
      };
    });

    // Flatten all comments (top-level + replies) for backwards compatibility
    const allComments = [];
    commentsWithReplies.forEach(comment => {
      allComments.push(comment);
      if (comment.replies && comment.replies.length > 0) {
        allComments.push(...comment.replies);
      }
    });

    return NextResponse.json({ 
      success: true, 
      comments: allComments, // Return flattened list for current UI
      commentsWithReplies, // Also provide structured data if needed later
      pagination: {
        page,
        limit,
        total: totalComments,
        hasMore
      }
    });

  } catch (error) {
    console.error('Error fetching comments:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Failed to fetch comments' 
    }, { 
      status: 500 
    });
  }
}

// Create a new comment
export async function POST(request) {
  try {
    const token = getTokenFromCookies(request);

    if (!token) {
      return NextResponse.json({ 
        success: false, 
        message: 'Authentication required' 
      }, { 
        status: 401 
      });
    }

    const { slug, contentType = 'default', content, parentId } = await request.json();
    
    if (!slug) {
      return NextResponse.json({ 
        success: false, 
        message: 'Content slug is required' 
      }, { 
        status: 400 
      });
    }
    
    if (!content?.trim()) {
      return NextResponse.json({ 
        success: false, 
        message: 'Comment content is required' 
      }, { 
        status: 400 
      });
    }

    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (error) {
      return NextResponse.json({ 
        success: false, 
        message: 'Invalid authentication token' 
      }, { 
        status: 401 
      });
    }

    const db = await connectDB();

    // Get user data for response
    const user = await db.collection('clientuser').findOne(
      { _id: new ObjectId(decoded.userId) },
      { projection: { name: 1, avatar: 1, country: 1 } }
    );

    if (!user) {
      return NextResponse.json({ 
        success: false, 
        message: 'User not found' 
      }, { 
        status: 404 
      });
    }

    // Create comment with proper structure
    const comment = {
      userId: new ObjectId(decoded.userId),
      slug,
      contentType,
      content: content.trim(),
      parentId: parentId ? new ObjectId(parentId) : null, // Fixed: properly handle parentId
      createdAt: new Date()
    };

    const result = await db.collection('comments').insertOne(comment);
    const commentId = result.insertedId;

    // If this is a reply, notify the parent comment's author
    if (parentId) {
      const parentComment = await db.collection('comments').findOne({
        _id: new ObjectId(parentId)
      });

      if (parentComment && parentComment.userId.toString() !== decoded.userId) {
        await db.collection('notifications').insertOne({
          userId: parentComment.userId,
          type: 'comment_reply',
          commentId: commentId,
          contentSlug: slug,
          contentType,
          createdAt: new Date(),
          read: false,
          user: { id: decoded.userId, name: user.name } // Fixed: use proper structure
        });
      }
    }

    // Format the response to match the GET response format
    const commentResponse = {
      _id: commentId,
      content: content.trim(),
      createdAt: new Date(),
      timeAgo: 'Just now',
      likesCount: 0,
      isLiked: false,
      contentType,
      slug,
      parentId: parentId ? new ObjectId(parentId) : null, // Fixed: include parentId in response
      user: {
        _id: user._id,
        name: user.name,
        avatar: user.avatar,
        country: user.country || 'Unknown'
      }
    };

    return NextResponse.json({ 
      success: true, 
      comment: commentResponse
    });

  } catch (error) {
    console.error('Error creating comment:', error);
    return NextResponse.json({ 
      success: false, 
      message: 'Failed to create comment' 
    }, { 
      status: 500 
    });
  }
}
