// api/dashboard/user-activities/route.js
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { verify } from 'jsonwebtoken';

// Helper function to verify token and get user data
async function verifyToken(request) {
  const token = request.cookies.get('token')?.value;
  if (!token) return null;
  
  try {
    const decoded = verify(token, process.env.JWT_SECRET);
    return {
      userId: decoded.userId,
      email: decoded.email
    };
  } catch (error) {
    return null;
  }
}

// Helper function to get date filter
function getDateFilter(filter) {
  const now = new Date();
  switch (filter) {
    case 'today':
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      return { $gte: today };
    case 'week':
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      return { $gte: weekAgo };
    case 'month':
      const monthAgo = new Date(now.getFullYear(), now.getMonth() - 1, now.getDate());
      return { $gte: monthAgo };
    case 'year':
      const yearAgo = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
      return { $gte: yearAgo };
    default:
      return {};
  }
}

export async function GET(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    if (action === 'listUsers') {
      try {
        // Get all client users with activity stats
        const users = await db.collection('clientuser')
          .find({})
          .sort({ lastActive: -1, createdAt: -1 })
          .toArray();

        // Calculate activity counts for each user
        const usersWithActivity = await Promise.all(users.map(async (user) => {
          const userId = user._id;
          
          try {
            const activityStats = {
              comments: await db.collection('comments').countDocuments({ userId: new ObjectId(userId) }),
              reviews: await db.collection('reviews').countDocuments({ userId: new ObjectId(userId) }),
              favorites: await db.collection('favorites').countDocuments({ userId: new ObjectId(userId) }),
              commentLikes: await db.collection('commentLikes').countDocuments({ userId: new ObjectId(userId) }),
              notifications: await db.collection('notifications').countDocuments({ userId: new ObjectId(userId) }),
              // Content creation stats
              articlesCreated: await db.collection('articles').countDocuments({ createdBy: new ObjectId(userId) }),
              newsCreated: await db.collection('news').countDocuments({ createdBy: new ObjectId(userId) }),
              gadgetsCreated: await db.collection('gadgets').countDocuments({ createdBy: new ObjectId(userId) }),
              // View stats for content created by this user
              articleViews: (await db.collection('articles').aggregate([
                { $match: { createdBy: new ObjectId(userId) } },
                { $group: { _id: null, total: { $sum: { $ifNull: ['$views', 0] } } } }
              ]).toArray())[0]?.total || 0,
              newsViews: (await db.collection('news').aggregate([
                { $match: { createdBy: new ObjectId(userId) } },
                { $group: { _id: null, total: { $sum: { $ifNull: ['$views.default', 0] } } } }
              ]).toArray())[0]?.total || 0,
              gadgetViews: (await db.collection('gadgets').aggregate([
                { $match: { createdBy: new ObjectId(userId) } },
                { $group: { _id: null, total: { $sum: { $ifNull: ['$views.default', 0] } } } }
              ]).toArray())[0]?.total || 0
            };
            
            const totalActivity = Object.values(activityStats).reduce((a, b) => a + b, 0);
            
            return {
              ...user,
              activityStats,
              totalActivity,
              // Ensure required fields exist with defaults
              avatar: user.avatar || '/default-avatar.png',
              name: user.name || 'Unknown User',
              email: user.email || 'no-email@example.com',
              country: user.country || 'Unknown',
              createdAt: user.createdAt || new Date(),
              lastActive: user.lastActive || null
            };
          } catch (error) {
            console.error(`Error calculating stats for user ${userId}:`, error);
            return {
              ...user,
              activityStats: {
                comments: 0,
                reviews: 0,
                favorites: 0,
                commentLikes: 0,
                notifications: 0
              },
              totalActivity: 0,
              avatar: user.avatar || '/default-avatar.png',
              name: user.name || 'Unknown User',
              email: user.email || 'no-email@example.com',
              country: user.country || 'Unknown',
              createdAt: user.createdAt || new Date(),
              lastActive: user.lastActive || null
            };
          }
        }));

        // Sort by total activity
        usersWithActivity.sort((a, b) => b.totalActivity - a.totalActivity);

        return NextResponse.json({ success: true, users: usersWithActivity });
      } catch (error) {
        console.error('Error fetching users:', error);
        return NextResponse.json({ success: false, error: 'Failed to fetch users', users: [] });
      }
    }

    if (action === 'getUserActivities') {
      const userId = searchParams.get('userId');
      const activityFilter = searchParams.get('filter') || 'all';
      const dateFilter = searchParams.get('dateFilter') || 'all';

      if (!userId) {
        return NextResponse.json({ success: false, error: 'User ID is required' }, { status: 400 });
      }

      const dateQuery = getDateFilter(dateFilter);
      const activities = [];

      try {
        // Get comments
        if (activityFilter === 'all' || activityFilter === 'comment') {
          const comments = await db.collection('comments')
            .find({ 
              userId: new ObjectId(userId),
              ...(Object.keys(dateQuery).length > 0 && { createdAt: dateQuery })
            })
            .sort({ createdAt: -1 })
            .toArray();

          for (const comment of comments) {
            // Get mobile info
            let mobileInfo = null;
            if (comment.slug) {
              mobileInfo = await db.collection('mobiles')
                .findOne({ slug: comment.slug }, { projection: { brand: 1, model: 1, slug: 1 } });
            }

            // Get comment likes count
            const likesCount = await db.collection('commentLikes').countDocuments({ commentId: comment._id });

            // Get replies count
            const repliesCount = await db.collection('comments').countDocuments({ parentId: comment._id });

            activities.push({
              _id: comment._id,
              type: 'comment',
              description: `Commented on ${mobileInfo ? `${mobileInfo.brand} ${mobileInfo.model}` : comment.slug}`,
              content: comment.content,
              createdAt: comment.createdAt,
              metadata: {
                slug: comment.slug,
                contentType: comment.contentType,
                parentId: comment.parentId ? 'Reply' : 'Original',
                likes: likesCount,
                replies: repliesCount
              }
            });
          }
        }

        // Get reviews
        if (activityFilter === 'all' || activityFilter === 'review') {
          const reviews = await db.collection('reviews')
            .find({ 
              userId: new ObjectId(userId),
              ...(Object.keys(dateQuery).length > 0 && { createdAt: dateQuery })
            })
            .sort({ createdAt: -1 })
            .toArray();

          for (const review of reviews) {
            // Get mobile info
            let mobileInfo = null;
            if (review.mobileSlug) {
              mobileInfo = await db.collection('mobiles')
                .findOne({ slug: review.mobileSlug }, { projection: { brand: 1, model: 1, slug: 1 } });
            }

            activities.push({
              _id: review._id,
              type: 'review',
              description: `Reviewed ${mobileInfo ? `${mobileInfo.brand} ${mobileInfo.model}` : review.mobileSlug}`,
              content: review.comment || 'No comment provided',
              createdAt: review.createdAt,
              metadata: {
                overall: review.overall,
                slug: review.mobileSlug,
                hasRatings: !!review.ratings,
                ratingsCount: review.ratings ? Object.keys(review.ratings).length : 0
              }
            });
          }
        }

        // Get favorites
        if (activityFilter === 'all' || activityFilter === 'favorite') {
          const favorites = await db.collection('favorites')
            .find({ 
              userId: new ObjectId(userId),
              ...(Object.keys(dateQuery).length > 0 && { createdAt: dateQuery })
            })
            .sort({ createdAt: -1 })
            .toArray();

          for (const favorite of favorites) {
            // Get mobile info
            let mobileInfo = null;
            if (favorite.mobileId) {
              mobileInfo = await db.collection('mobiles')
                .findOne({ _id: new ObjectId(favorite.mobileId) }, { projection: { brand: 1, model: 1, slug: 1 } });
            }

            activities.push({
              _id: favorite._id,
              type: 'favorite',
              description: `Added ${mobileInfo ? `${mobileInfo.brand} ${mobileInfo.model}` : 'Unknown mobile'} to favorites`,
              content: null,
              createdAt: favorite.createdAt,
              metadata: {
                mobileId: favorite.mobileId,
                slug: mobileInfo?.slug
              }
            });
          }
        }

        // Get comment likes
        if (activityFilter === 'all' || activityFilter === 'commentLike') {
          const commentLikes = await db.collection('commentLikes')
            .find({ 
              userId: new ObjectId(userId),
              ...(Object.keys(dateQuery).length > 0 && { createdAt: dateQuery })
            })
            .sort({ createdAt: -1 })
            .toArray();

          for (const like of commentLikes) {
            // Get comment info
            let commentInfo = null;
            if (like.commentId) {
              commentInfo = await db.collection('comments')
                .findOne({ _id: new ObjectId(like.commentId) }, { projection: { content: 1, slug: 1, userId: 1 } });
            }

            // Get comment author info
            let authorInfo = null;
            if (commentInfo?.userId) {
              authorInfo = await db.collection('clientuser')
                .findOne({ _id: new ObjectId(commentInfo.userId) }, { projection: { name: 1 } });
            }

            activities.push({
              _id: like._id,
              type: 'commentLike',
              description: `Liked a comment${authorInfo ? ` by ${authorInfo.name}` : ''}${commentInfo?.slug ? ` on ${commentInfo.slug}` : ''}`,
              content: commentInfo?.content?.substring(0, 100) + (commentInfo?.content?.length > 100 ? '...' : ''),
              createdAt: like.createdAt,
              metadata: {
                commentId: like.commentId,
                slug: commentInfo?.slug,
                author: authorInfo?.name
              }
            });
          }
        }

        // Get notifications
        if (activityFilter === 'all' || activityFilter === 'notification') {
          const notifications = await db.collection('notifications')
            .find({ 
              userId: new ObjectId(userId),
              ...(Object.keys(dateQuery).length > 0 && { createdAt: dateQuery })
            })
            .sort({ createdAt: -1 })
            .toArray();

          for (const notification of notifications) {
            // Get the user who triggered the notification
            let triggerUser = null;
            if (notification.user?.id) {
              triggerUser = await db.collection('clientuser')
                .findOne({ _id: new ObjectId(notification.user.id) }, { projection: { name: 1 } });
            }

            activities.push({
              _id: notification._id,
              type: 'notification',
              description: `Received ${notification.type} notification${triggerUser ? ` from ${triggerUser.name}` : ''}`,
              content: `${notification.contentType} on ${notification.contentSlug}`,
              createdAt: notification.createdAt,
              metadata: {
                type: notification.type,
                contentSlug: notification.contentSlug,
                contentType: notification.contentType,
                read: notification.read,
                triggerUser: triggerUser?.name
              }
            });
          }
        }

        // Sort all activities by date
        activities.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

        return NextResponse.json({ success: true, activities });
      } catch (error) {
        console.error('Error fetching activities:', error);
        return NextResponse.json({ success: false, error: 'Failed to fetch activities', activities: [] });
      }
    }

    if (action === 'getTopUsers') {
      const limit = parseInt(searchParams.get('limit')) || 10;
      const dateFilter = searchParams.get('dateFilter') || 'all';
      const dateQuery = getDateFilter(dateFilter);

      try {
        // Aggregate top users by activity
        const pipeline = [
          {
            $lookup: {
              from: 'comments',
              let: { userId: '$_id' },
              pipeline: [
                { $match: { 
                  $expr: { $eq: ['$userId', '$$userId'] },
                  ...(Object.keys(dateQuery).length > 0 && { createdAt: dateQuery })
                }},
                { $count: 'count' }
              ],
              as: 'comments'
            }
          },
          {
            $lookup: {
              from: 'reviews',
              let: { userId: '$_id' },
              pipeline: [
                { $match: { 
                  $expr: { $eq: ['$userId', '$$userId'] },
                  ...(Object.keys(dateQuery).length > 0 && { createdAt: dateQuery })
                }},
                { $count: 'count' }
              ],
              as: 'reviews'
            }
          },
          {
            $lookup: {
              from: 'favorites',
              let: { userId: '$_id' },
              pipeline: [
                { $match: { 
                  $expr: { $eq: ['$userId', '$$userId'] },
                  ...(Object.keys(dateQuery).length > 0 && { createdAt: dateQuery })
                }},
                { $count: 'count' }
              ],
              as: 'favorites'
            }
          },
          {
            $lookup: {
              from: 'commentLikes',
              let: { userId: '$_id' },
              pipeline: [
                { $match: { 
                  $expr: { $eq: ['$userId', '$$userId'] },
                  ...(Object.keys(dateQuery).length > 0 && { createdAt: dateQuery })
                }},
                { $count: 'count' }
              ],
              as: 'commentLikes'
            }
          },
          {
            $addFields: {
              commentsCount: { $ifNull: [{ $arrayElemAt: ['$comments.count', 0] }, 0] },
              reviewsCount: { $ifNull: [{ $arrayElemAt: ['$reviews.count', 0] }, 0] },
              favoritesCount: { $ifNull: [{ $arrayElemAt: ['$favorites.count', 0] }, 0] },
              commentLikesCount: { $ifNull: [{ $arrayElemAt: ['$commentLikes.count', 0] }, 0] }
            }
          },
          {
            $addFields: {
              totalActivity: { 
                $add: ['$commentsCount', '$reviewsCount', '$favoritesCount', '$commentLikesCount'] 
              }
            }
          },
          { $match: { totalActivity: { $gt: 0 } } },
          { $sort: { totalActivity: -1 } },
          { $limit: limit },
          {
            $project: {
              name: 1,
              email: 1,
              avatar: 1,
              country: 1,
              createdAt: 1,
              lastActive: 1,
              commentsCount: 1,
              reviewsCount: 1,
              favoritesCount: 1,
              commentLikesCount: 1,
              totalActivity: 1
            }
          }
        ];

        const topUsers = await db.collection('clientuser').aggregate(pipeline).toArray();

        return NextResponse.json({ success: true, topUsers });
      } catch (error) {
        console.error('Error fetching top users:', error);
        return NextResponse.json({ success: false, error: 'Failed to fetch top users', topUsers: [] });
      }
    }

    if (action === 'getActivityStats') {
      const dateFilter = searchParams.get('dateFilter') || 'month';
      const dateQuery = getDateFilter(dateFilter);

      try {
        // Get activity statistics
        const stats = {
          comments: await db.collection('comments').countDocuments(Object.keys(dateQuery).length > 0 ? { createdAt: dateQuery } : {}),
          reviews: await db.collection('reviews').countDocuments(Object.keys(dateQuery).length > 0 ? { createdAt: dateQuery } : {}),
          favorites: await db.collection('favorites').countDocuments(Object.keys(dateQuery).length > 0 ? { createdAt: dateQuery } : {}),
          commentLikes: await db.collection('commentLikes').countDocuments(Object.keys(dateQuery).length > 0 ? { createdAt: dateQuery } : {}),
          notifications: await db.collection('notifications').countDocuments(Object.keys(dateQuery).length > 0 ? { createdAt: dateQuery } : {})
        };

        // Get daily activity for the past 30 days
        const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
        
        // Create date range array for last 30 days
        const dateRange = [];
        for (let i = 29; i >= 0; i--) {
          const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
          const dateStr = date.toISOString().split('T')[0];
          dateRange.push({
            date: dateStr,
            comments: 0,
            reviews: 0,
            favorites: 0,
            commentLikes: 0
          });
        }

        // Get comments data
        const dailyComments = await db.collection('comments').aggregate([
          { $match: { createdAt: { $gte: thirtyDaysAgo } } },
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
              },
              count: { $sum: 1 }
            }
          }
        ]).toArray();

        // Get reviews data
        const dailyReviews = await db.collection('reviews').aggregate([
          { $match: { createdAt: { $gte: thirtyDaysAgo } } },
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
              },
              count: { $sum: 1 }
            }
          }
        ]).toArray();

        // Get favorites data
        const dailyFavorites = await db.collection('favorites').aggregate([
          { $match: { createdAt: { $gte: thirtyDaysAgo } } },
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
              },
              count: { $sum: 1 }
            }
          }
        ]).toArray();

        // Get comment likes data
        const dailyCommentLikes = await db.collection('commentLikes').aggregate([
          { $match: { createdAt: { $gte: thirtyDaysAgo } } },
          {
            $group: {
              _id: {
                $dateToString: { format: '%Y-%m-%d', date: '$createdAt' }
              },
              count: { $sum: 1 }
            }
          }
        ]).toArray();

        // Merge all data into the date range
        const dataMap = new Map();
        
        dailyComments.forEach(item => {
          if (!dataMap.has(item._id)) dataMap.set(item._id, { comments: 0, reviews: 0, favorites: 0, commentLikes: 0 });
          dataMap.get(item._id).comments = item.count;
        });
        
        dailyReviews.forEach(item => {
          if (!dataMap.has(item._id)) dataMap.set(item._id, { comments: 0, reviews: 0, favorites: 0, commentLikes: 0 });
          dataMap.get(item._id).reviews = item.count;
        });
        
        dailyFavorites.forEach(item => {
          if (!dataMap.has(item._id)) dataMap.set(item._id, { comments: 0, reviews: 0, favorites: 0, commentLikes: 0 });
          dataMap.get(item._id).favorites = item.count;
        });
        
        dailyCommentLikes.forEach(item => {
          if (!dataMap.has(item._id)) dataMap.set(item._id, { comments: 0, reviews: 0, favorites: 0, commentLikes: 0 });
          dataMap.get(item._id).commentLikes = item.count;
        });

        // Fill in the data
        const chartData = dateRange.map(day => {
          const data = dataMap.get(day.date);
          return {
            date: day.date,
            comments: data?.comments || 0,
            reviews: data?.reviews || 0,
            favorites: data?.favorites || 0,
            commentLikes: data?.commentLikes || 0
          };
        });

        return NextResponse.json({ 
          success: true, 
          stats, 
          chartData
        });
      } catch (error) {
        console.error('Error fetching activity stats:', error);
        return NextResponse.json({ 
          success: false, 
          error: 'Failed to fetch activity stats',
          stats: {
            comments: 0,
            reviews: 0,
            favorites: 0,
            commentLikes: 0,
            notifications: 0
          },
          chartData: []
        });
      }
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Database operation failed',
        details: process.env.NODE_ENV === 'development' ? error.message : undefined 
      }, 
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    const data = await request.json();
    const { action } = data;

    switch (action) {
      case 'getUserStats': {
        const { userId } = data;

        if (!userId) {
          return NextResponse.json({ success: false, error: 'User ID is required' }, { status: 400 });
        }

        // Get user statistics
        const stats = {};

        // Count comments
        stats.totalComments = await db.collection('comments')
          .countDocuments({ userId: new ObjectId(userId) });

        // Count reviews
        stats.totalReviews = await db.collection('reviews')
          .countDocuments({ userId: new ObjectId(userId) });

        // Count favorites
        stats.totalFavorites = await db.collection('favorites')
          .countDocuments({ userId: new ObjectId(userId) });

        // Count comment likes
        stats.totalCommentLikes = await db.collection('commentLikes')
          .countDocuments({ userId: new ObjectId(userId) });

        // Count notifications
        stats.totalNotifications = await db.collection('notifications')
          .countDocuments({ userId: new ObjectId(userId) });

        // Get recent activity count (last 7 days)
        const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
        
        stats.recentComments = await db.collection('comments')
          .countDocuments({ userId: new ObjectId(userId), createdAt: { $gte: weekAgo } });
        
        stats.recentReviews = await db.collection('reviews')
          .countDocuments({ userId: new ObjectId(userId), createdAt: { $gte: weekAgo } });
        
        stats.recentFavorites = await db.collection('favorites')
          .countDocuments({ userId: new ObjectId(userId), createdAt: { $gte: weekAgo } });

        return NextResponse.json({ success: true, stats });
      }

      case 'replyToComment': {
        const { commentId, reply } = data;

        if (!commentId || !reply) {
          return NextResponse.json(
            { success: false, error: 'Missing required parameters' },
            { status: 400 }
          );
        }

        // Get the original comment to get context
        const originalComment = await db.collection('comments').findOne({ _id: new ObjectId(commentId) });
        if (!originalComment) {
          return NextResponse.json({ success: false, error: 'Comment not found' }, { status: 404 });
        }

        // Get the original comment author's name for @mention
        let originalAuthorName = 'User';
        if (originalComment.userId) {
          const originalAuthor = await db.collection('clientuser').findOne(
            { _id: new ObjectId(originalComment.userId) },
            { projection: { name: 1 } }
          );
          if (originalAuthor) {
            originalAuthorName = originalAuthor.name;
          }
        }

        // Create admin reply with @mention
        const adminReply = {
          userId: new ObjectId('68b20be0effe84586728503b'), // Device Decode admin ID
          slug: originalComment.slug,
          contentType: originalComment.contentType,
          content: `@${originalAuthorName} ${reply}`, // Add @mention before reply
          parentId: new ObjectId(commentId),
          createdAt: new Date()
        };

        const result = await db.collection('comments').insertOne(adminReply);

        // Create notification for the original commenter
        if (originalComment.userId) {
          await db.collection('notifications').insertOne({
            userId: originalComment.userId,
            type: 'admin_reply',
            commentId: result.insertedId,
            contentSlug: originalComment.slug,
            contentType: originalComment.contentType,
            createdAt: new Date(),
            read: false,
            user: {
              id: '68b20be0effe84586728503b',
              name: 'Device Decode'
            }
          });
        }

        return NextResponse.json({
          success: true,
          message: 'Admin reply posted successfully',
          replyId: result.insertedId
        });
      }

      case 'likeComment': {
        const { commentId } = data;

        if (!commentId) {
          return NextResponse.json(
            { success: false, error: 'Comment ID is required' },
            { status: 400 }
          );
        }

        // Get the comment to get context
        const comment = await db.collection('comments').findOne({ _id: new ObjectId(commentId) });
        if (!comment) {
          return NextResponse.json({ success: false, error: 'Comment not found' }, { status: 404 });
        }

        // Check if admin already liked this comment
        const existingLike = await db.collection('commentLikes').findOne({
          commentId: new ObjectId(commentId),
          userId: new ObjectId('68b20be0effe84586728503b')
        });

        if (existingLike) {
          return NextResponse.json({ success: false, error: 'Already liked by admin' }, { status: 400 });
        }

        // Create admin like
        const adminLike = {
          userId: new ObjectId('68b20be0effe84586728503b'), // Device Decode admin ID
          commentId: new ObjectId(commentId),
          createdAt: new Date()
        };

        await db.collection('commentLikes').insertOne(adminLike);

        // Create notification for the comment author
        if (comment.userId) {
          await db.collection('notifications').insertOne({
            userId: comment.userId,
            type: 'commentlike',
            commentId: new ObjectId(commentId),
            contentSlug: comment.slug,
            contentType: comment.contentType,
            createdAt: new Date(),
            read: false,
            user: {
              id: '68b20be0effe84586728503b',
              name: 'Device Decode'
            }
          });
        }

        return NextResponse.json({
          success: true,
          message: 'Comment liked by admin successfully'
        });
      }

      case 'deleteUserActivity': {
        const { userId, activityType, activityId } = data;

        if (!userId || !activityType || !activityId) {
          return NextResponse.json(
            { success: false, error: 'Missing required parameters' },
            { status: 400 }
          );
        }

        let result;
        switch (activityType) {
          case 'comment':
            result = await db.collection('comments').deleteOne({
              _id: new ObjectId(activityId),
              userId: new ObjectId(userId)
            });
            // Also delete related comment likes and notifications
            await db.collection('commentLikes').deleteMany({ commentId: new ObjectId(activityId) });
            await db.collection('notifications').deleteMany({ commentId: new ObjectId(activityId) });
            break;
          case 'review':
            result = await db.collection('reviews').deleteOne({
              _id: new ObjectId(activityId),
              userId: new ObjectId(userId)
            });
            break;
          case 'favorite':
            result = await db.collection('favorites').deleteOne({
              _id: new ObjectId(activityId),
              userId: new ObjectId(userId)
            });
            break;
          case 'commentLike':
            result = await db.collection('commentLikes').deleteOne({
              _id: new ObjectId(activityId),
              userId: new ObjectId(userId)
            });
            break;
          case 'notification':
            result = await db.collection('notifications').deleteOne({
              _id: new ObjectId(activityId),
              userId: new ObjectId(userId)
            });
            break;
          default:
                    return NextResponse.json(
                      { success: false, error: 'Invalid activity type' },
                      { status: 400 }
                    );
                }
        
                if (!result.deletedCount) {
                  return NextResponse.json(
                    { success: false, error: 'Activity not found or already deleted' },
                    { status: 404 }
                  );
                }
        
                return NextResponse.json({
                  success: true,
                  message: 'Activity deleted successfully'
                });
              }
        
              default:
                return NextResponse.json(
                  { success: false, error: 'Invalid action' },
                  { status: 400 }
                );
            }
          } catch (error) {
            console.error('POST error:', error);
            return NextResponse.json(
              { success: false, error: 'Server error' },
              { status: 500 }
            );
          }
        }