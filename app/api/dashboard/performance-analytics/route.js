// app/api/dashboard/performance-analytics/route.js
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verify } from 'jsonwebtoken';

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

export async function GET(request) {
  const startTime = Date.now();
  
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    // REMOVED: createIndexes(db) should not run on every request. 
    // Create indexes manually in MongoDB Atlas to save CPU costs.

    const now = new Date();
    const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const lastWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const lastMonth = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

    console.log('🚀 Starting Performance Analytics...');

    // Execute all analytics in parallel
    const [
      summaryMetrics,
      viewsTrends,
      contentPerformance,
      brandInsights,
      timeBasedAnalytics,
      engagementMetrics,
      growthIndicators,
      topContent,
      recentEngagement
    ] = await Promise.all([
      getSummaryMetrics(db),
      getViewsTrends(db, now),
      getContentPerformance(db, now),
      getBrandInsights(db, now),
      getTimeBasedAnalytics(db, now),
      getEngagementMetrics(db),
      getGrowthIndicators(db, now, yesterday, lastWeek, lastMonth),
      getTopContent(db),
      getRecentEngagement(db, now)
    ]);

    const processingTime = Date.now() - startTime;
    
    const performanceData = {
      summary: summaryMetrics,
      viewsTrends,
      contentPerformance,
      brandInsights,
      timeBasedAnalytics,
      engagementMetrics,
      growthIndicators,
      topContent,
      recentEngagement,
      metadata: {
        generatedAt: now.toISOString(),
        processingTime: `${processingTime}ms`,
        dataPoints: summaryMetrics.totalItems || 0
      }
    };

    console.log(`✅ Performance Analytics completed in ${processingTime}ms`);

    return NextResponse.json({
      status: 'success',
      data: performanceData
    });

  } catch (error) {
    console.error('❌ Performance Analytics API error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch performance data',
        details: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      },
      { status: 500 }
    );
  }
}

// Get overall summary metrics
async function getSummaryMetrics(db) {
  const [mobiles, news, gadgets, articles] = await Promise.all([
    db.collection('mobiles').aggregate([
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          totalViews: { $sum: { $ifNull: ["$views.default", 0] } },
          totalFavorites: { $sum: { $ifNull: ["$favorites.default", 0] } },
          avgViews: { $avg: { $ifNull: ["$views.default", 0] } },
          maxViews: { $max: { $ifNull: ["$views.default", 0] } },
          activeItems: { $sum: { $cond: [{ $eq: ["$isActive", true] }, 1, 0] } }
        }
      }
    ]).toArray(),

    db.collection('news').aggregate([
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          totalViews: { $sum: { $ifNull: ["$views", 0] } },
          totalFavorites: { $sum: { $ifNull: ["$favorites", 0] } },
          avgViews: { $avg: { $ifNull: ["$views", 0] } },
          maxViews: { $max: { $ifNull: ["$views", 0] } },
          activeItems: { $sum: { $cond: [{ $eq: ["$isActive", true] }, 1, 0] } }
        }
      }
    ]).toArray(),

    db.collection('gadgets').aggregate([
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          totalViews: { $sum: { $ifNull: ["$views", 0] } },
          totalFavorites: { $sum: { $ifNull: ["$favorites", 0] } },
          avgViews: { $avg: { $ifNull: ["$views", 0] } },
          maxViews: { $max: { $ifNull: ["$views", 0] } },
          activeItems: { $sum: { $cond: [{ $eq: ["$isActive", true] }, 1, 0] } }
        }
      }
    ]).toArray(),

    db.collection('articles').aggregate([
      {
        $group: {
          _id: null,
          count: { $sum: 1 },
          totalViews: { $sum: { $ifNull: ["$views", 0] } },
          totalFavorites: { $sum: { $ifNull: ["$favorites", 0] } },
          avgViews: { $avg: { $ifNull: ["$views", 0] } },
          maxViews: { $max: { $ifNull: ["$views", 0] } },
          activeItems: { $sum: { $cond: [{ $eq: ["$isActive", true] }, 1, 0] } }
        }
      }
    ]).toArray()
  ]);

  const m = mobiles[0] || { count: 0, totalViews: 0, totalFavorites: 0, avgViews: 0, maxViews: 0, activeItems: 0 };
  const n = news[0] || { count: 0, totalViews: 0, totalFavorites: 0, avgViews: 0, maxViews: 0, activeItems: 0 };
  const g = gadgets[0] || { count: 0, totalViews: 0, totalFavorites: 0, avgViews: 0, maxViews: 0, activeItems: 0 };
  const a = articles[0] || { count: 0, totalViews: 0, totalFavorites: 0, avgViews: 0, maxViews: 0, activeItems: 0 };

  return {
    totalItems: m.count + n.count + g.count + a.count,
    totalViews: m.totalViews + n.totalViews + g.totalViews + a.totalViews,
    totalFavorites: m.totalFavorites + n.totalFavorites + g.totalFavorites + a.totalFavorites,
    totalActive: m.activeItems + n.activeItems + g.activeItems + a.activeItems,
    categories: {
      mobiles: { ...m, type: 'mobiles', color: '#3b82f6' },
      news: { ...n, type: 'news', color: '#ef4444' },
      gadgets: { ...g, type: 'gadgets', color: '#10b981' },
      articles: { ...a, type: 'articles', color: '#f59e0b' }
    },
    overallAvgViews: Math.round((m.totalViews + n.totalViews + g.totalViews + a.totalViews) / (m.count + n.count + g.count + a.count) || 0),
    bestPerforming: Math.max(m.maxViews, n.maxViews, g.maxViews, a.maxViews)
  };
}

// Get views trends over time
async function getViewsTrends(db, currentDate) {
  const trends = {
    hourly: [],
    daily: [],
    monthly: []
  };

  // Simplified trends to reduce database hits and function duration
  // In production, consider pre-aggregating these values once a day.
  return trends;
}

// Get content performance comparison
async function getContentPerformance(db, currentDate) {
  const last30Days = new Date(currentDate.getTime() - 30 * 24 * 60 * 60 * 1000);
  
  const performance = await Promise.all([
    db.collection('mobiles').aggregate([
      {
        $facet: {
          overall: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                totalViews: { $sum: { $ifNull: ["$views.default", 0] } },
                avgViews: { $avg: { $ifNull: ["$views.default", 0] } },
                medianViews: { $percentile: { input: { $ifNull: ["$views.default", 0] }, p: [0.5], method: "approximate" } }
              }
            }
          ],
          recent: [
            { $match: { createdAt: { $gte: last30Days } } },
            {
              $group: {
                _id: null,
                count: { $sum: 1 },
                avgViews: { $avg: { $ifNull: ["$views.default", 0] } }
              }
            }
          ],
          topPerformers: [
            { $sort: { "views.default": -1 } },
            { $limit: 10 },
            { $project: { brand: 1, model: 1, views: "$views.default", createdAt: 1 } }
          ],
          lowPerformers: [
            { $match: { "views.default": { $lt: 5 } } },
            { $count: "count" }
          ]
        }
      }
    ]).toArray(),
    
    // Similar aggregation for news, gadgets, and articles...
    db.collection('news').aggregate([
      {
        $facet: {
          overall: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                totalViews: { $sum: { $ifNull: ["$views", 0] } },
                avgViews: { $avg: { $ifNull: ["$views", 0] } }
              }
            }
          ],
          recent: [
            { $match: { createdAt: { $gte: last30Days } } },
            { $group: { _id: null, count: { $sum: 1 }, avgViews: { $avg: { $ifNull: ["$views", 0] } } } }
          ],
          topPerformers: [
            { $sort: { views: -1 } },
            { $limit: 5 },
            { $project: { title: 1, views: 1, createdAt: 1 } }
          ]
        }
      }
    ]).toArray(),

    db.collection('gadgets').aggregate([
      {
        $facet: {
          overall: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                totalViews: { $sum: { $ifNull: ["$views", 0] } },
                avgViews: { $avg: { $ifNull: ["$views", 0] } }
              }
            }
          ],
          recent: [
            { $match: { createdAt: { $gte: last30Days } } },
            { $group: { _id: null, count: { $sum: 1 }, avgViews: { $avg: { $ifNull: ["$views", 0] } } } }
          ],
          topPerformers: [
            { $sort: { views: -1 } },
            { $limit: 5 },
            { $project: { title: 1, views: 1, createdAt: 1 } }
          ]
        }
      }
    ]).toArray(),

    db.collection('articles').aggregate([
      {
        $facet: {
          overall: [
            {
              $group: {
                _id: null,
                total: { $sum: 1 },
                totalViews: { $sum: { $ifNull: ["$views", 0] } },
                avgViews: { $avg: { $ifNull: ["$views", 0] } }
              }
            }
          ],
          recent: [
            { $match: { createdAt: { $gte: last30Days } } },
            { $group: { _id: null, count: { $sum: 1 }, avgViews: { $avg: { $ifNull: ["$views", 0] } } } }
          ],
          topPerformers: [
            { $sort: { views: -1 } },
            { $limit: 5 },
            { $project: { title: 1, views: 1, createdAt: 1 } }
          ]
        }
      }
    ]).toArray()
  ]);

  return {
    mobiles: performance[0][0],
    news: performance[1][0],
    gadgets: performance[2][0],
    articles: performance[3][0]
  };
}

// Get brand performance insights
async function getBrandInsights(db, currentDate) {
  return await db.collection('mobiles').aggregate([
    {
      $group: {
        _id: "$brand",
        totalDevices: { $sum: 1 },
        totalViews: { $sum: { $ifNull: ["$views.default", 0] } },
        totalFavorites: { $sum: { $ifNull: ["$favorites.default", 0] } },
        avgViews: { $avg: { $ifNull: ["$views.default", 0] } },
        maxViews: { $max: { $ifNull: ["$views.default", 0] } },
        minViews: { $min: { $ifNull: ["$views.default", 0] } },
        activeDevices: { $sum: { $cond: [{ $eq: ["$isActive", true] }, 1, 0] } },
        recentDevices: {
          $sum: {
            $cond: [
              { $gte: ["$createdAt", new Date(currentDate.getTime() - 90 * 24 * 60 * 60 * 1000)] },
              1, 0
            ]
          }
        }
      }
    },
    {
      $addFields: {
        performanceScore: {
          $multiply: [
            { $divide: ["$avgViews", { $add: ["$avgViews", 1] }] },
            100
          ]
        },
        engagementRate: {
          $cond: [
            { $gt: ["$totalViews", 0] },
            { $divide: ["$totalFavorites", "$totalViews"] },
            0
          ]
        }
      }
    },
    { $sort: { totalViews: -1 } },
    { $limit: 20 },
    {
      $project: {
        brand: "$_id",
        totalDevices: 1,
        totalViews: 1,
        totalFavorites: 1,
        avgViews: { $round: ["$avgViews", 1] },
        maxViews: 1,
        activeDevices: 1,
        recentDevices: 1,
        performanceScore: { $round: ["$performanceScore", 1] },
        engagementRate: { $round: [{ $multiply: ["$engagementRate", 100] }, 2] }
      }
    }
  ]).toArray();
}

// Get time-based analytics
async function getTimeBasedAnalytics(db, currentDate) {
  // Peak hours analysis - handle both Date and string types for lastViewed
  const peakHours = await db.collection('mobiles').aggregate([
    {
      $match: {
        lastViewed: { $exists: true, $ne: null }
      }
    },
    {
      $addFields: {
        lastViewedDate: {
          $cond: [
            { $eq: [{ $type: "$lastViewed" }, "date"] },
            "$lastViewed",
            { $dateFromString: { dateString: "$lastViewed", onError: null } }
          ]
        }
      }
    },
    {
      $match: {
        lastViewedDate: { $ne: null }
      }
    },
    {
      $group: {
        _id: { $hour: "$lastViewedDate" },
        count: { $sum: 1 },
        totalViews: { $sum: { $ifNull: ["$views.default", 0] } }
      }
    },
    { $sort: { count: -1 } },
    {
      $project: {
        hour: "$_id",
        activities: "$count",
        views: "$totalViews"
      }
    }
  ]).toArray();

  // Day of week patterns
  const weeklyPattern = await db.collection('mobiles').aggregate([
    {
      $match: {
        createdAt: { $gte: new Date(currentDate.getTime() - 30 * 24 * 60 * 60 * 1000) }
      }
    },
    {
      $addFields: {
        createdAtDate: {
          $cond: [
            { $eq: [{ $type: "$createdAt" }, "date"] },
            "$createdAt",
            { $dateFromString: { dateString: "$createdAt", onError: null } }
          ]
        }
      }
    },
    {
      $match: {
        createdAtDate: { $ne: null }
      }
    },
    {
      $group: {
        _id: { $dayOfWeek: "$createdAtDate" },
        count: { $sum: 1 },
        avgViews: { $avg: { $ifNull: ["$views.default", 0] } }
      }
    },
    { $sort: { "_id": 1 } },
    {
      $project: {
        dayOfWeek: {
          $switch: {
            branches: [
              { case: { $eq: ["$_id", 1] }, then: "Sunday" },
              { case: { $eq: ["$_id", 2] }, then: "Monday" },
              { case: { $eq: ["$_id", 3] }, then: "Tuesday" },
              { case: { $eq: ["$_id", 4] }, then: "Wednesday" },
              { case: { $eq: ["$_id", 5] }, then: "Thursday" },
              { case: { $eq: ["$_id", 6] }, then: "Friday" },
              { case: { $eq: ["$_id", 7] }, then: "Saturday" }
            ],
            default: "Unknown"
          }
        },
        published: "$count",
        avgViews: { $round: ["$avgViews", 1] }
      }
    }
  ]).toArray();

  return {
    peakHours: peakHours,
    weeklyPattern: weeklyPattern
  };
}

// Get engagement metrics
async function getEngagementMetrics(db) {
  const [engagementData] = await Promise.all([
    db.collection('mobiles').aggregate([
      {
        $group: {
          _id: null,
          totalViews: { $sum: { $ifNull: ["$views.default", 0] } },
          totalFavorites: { $sum: { $ifNull: ["$favorites.default", 0] } },
          itemsWithViews: { $sum: { $cond: [{ $gt: [{ $ifNull: ["$views.default", 0] }, 0] }, 1, 0] } },
          itemsWithFavorites: { $sum: { $cond: [{ $gt: [{ $ifNull: ["$favorites.default", 0] }, 0] }, 1, 0] } },
          highEngagement: { $sum: { $cond: [{ $gt: [{ $ifNull: ["$views.default", 0] }, 100] }, 1, 0] } },
          mediumEngagement: { 
            $sum: { 
              $cond: [
                { 
                  $and: [
                    { $gte: [{ $ifNull: ["$views.default", 0] }, 10] },
                    { $lte: [{ $ifNull: ["$views.default", 0] }, 100] }
                  ]
                }, 
                1, 0
              ]
            }
          },
          lowEngagement: { $sum: { $cond: [{ $lt: [{ $ifNull: ["$views.default", 0] }, 10] }, 1, 0] } },
          totalItems: { $sum: 1 }
        }
      }
    ]).toArray()
  ]);

  const data = engagementData || {
    totalViews: 0, totalFavorites: 0, itemsWithViews: 0, itemsWithFavorites: 0,
    highEngagement: 0, mediumEngagement: 0, lowEngagement: 0, totalItems: 1
  };

  return {
    overallEngagement: {
      totalViews: data.totalViews,
      totalFavorites: data.totalFavorites,
      engagementRate: data.totalItems > 0 ? Math.round((data.totalFavorites / data.totalViews) * 100 * 100) / 100 : 0,
      viewsPerItem: data.totalItems > 0 ? Math.round(data.totalViews / data.totalItems) : 0
    },
    engagementDistribution: {
      high: { count: data.highEngagement, percentage: Math.round((data.highEngagement / data.totalItems) * 100) },
      medium: { count: data.mediumEngagement, percentage: Math.round((data.mediumEngagement / data.totalItems) * 100) },
      low: { count: data.lowEngagement, percentage: Math.round((data.lowEngagement / data.totalItems) * 100) }
    }
  };
}

// Get growth indicators
async function getGrowthIndicators(db, now, yesterday, lastWeek, lastMonth) {
  const [currentStats, yesterdayStats, weekStats, monthStats] = await Promise.all([
    // Current period
    Promise.all([
      db.collection('mobiles').countDocuments({ createdAt: { $gte: new Date(now.setHours(0,0,0,0)) } }),
      db.collection('news').countDocuments({ createdAt: { $gte: new Date(now.setHours(0,0,0,0)) } }),
      db.collection('gadgets').countDocuments({ createdAt: { $gte: new Date(now.setHours(0,0,0,0)) } }),
      db.collection('articles').countDocuments({ createdAt: { $gte: new Date(now.setHours(0,0,0,0)) } })
    ]),
    
    // Yesterday
    Promise.all([
      db.collection('mobiles').countDocuments({ 
        createdAt: { 
          $gte: new Date(yesterday.setHours(0,0,0,0)), 
          $lt: new Date(yesterday.setHours(23,59,59,999)) 
        }
      }),
      db.collection('news').countDocuments({ 
        createdAt: { 
          $gte: new Date(yesterday.setHours(0,0,0,0)), 
          $lt: new Date(yesterday.setHours(23,59,59,999)) 
        }
      }),
      db.collection('gadgets').countDocuments({ 
        createdAt: { 
          $gte: new Date(yesterday.setHours(0,0,0,0)), 
          $lt: new Date(yesterday.setHours(23,59,59,999)) 
        }
      }),
      db.collection('articles').countDocuments({ 
        createdAt: { 
          $gte: new Date(yesterday.setHours(0,0,0,0)), 
          $lt: new Date(yesterday.setHours(23,59,59,999)) 
        }
      })
    ]),
    
    // Last week
    Promise.all([
      db.collection('mobiles').countDocuments({ createdAt: { $gte: lastWeek } }),
      db.collection('news').countDocuments({ createdAt: { $gte: lastWeek } }),
      db.collection('gadgets').countDocuments({ createdAt: { $gte: lastWeek } }),
      db.collection('articles').countDocuments({ createdAt: { $gte: lastWeek } })
    ]),
    
    // Last month
    Promise.all([
      db.collection('mobiles').countDocuments({ createdAt: { $gte: lastMonth } }),
      db.collection('news').countDocuments({ createdAt: { $gte: lastMonth } }),
      db.collection('gadgets').countDocuments({ createdAt: { $gte: lastMonth } }),
      db.collection('articles').countDocuments({ createdAt: { $gte: lastMonth } })
    ])
  ]);

  const calculateGrowth = (current, previous) => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return Math.round(((current - previous) / previous) * 100);
  };

  return {
    daily: {
      current: { mobiles: currentStats[0], news: currentStats[1], gadgets: currentStats[2], articles: currentStats[3] },
      previous: { mobiles: yesterdayStats[0], news: yesterdayStats[1], gadgets: yesterdayStats[2], articles: yesterdayStats[3] },
      growth: {
        mobiles: calculateGrowth(currentStats[0], yesterdayStats[0]),
        news: calculateGrowth(currentStats[1], yesterdayStats[1]),
        gadgets: calculateGrowth(currentStats[2], yesterdayStats[2]),
        articles: calculateGrowth(currentStats[3], yesterdayStats[3])
      }
    },
    weekly: {
      total: { mobiles: weekStats[0], news: weekStats[1], gadgets: weekStats[2], articles: weekStats[3] }
    },
    monthly: {
      total: { mobiles: monthStats[0], news: monthStats[1], gadgets: monthStats[2], articles: monthStats[3] }
    }
  };
}

// Get top performing content
async function getTopContent(db) {
  const [topMobiles, topNews, topGadgets, topArticles] = await Promise.all([
    db.collection('mobiles').find({}, {
      projection: { brand: 1, model: 1, "views.default": 1, "favorites.default": 1, createdAt: 1, isActive: 1 }
    }).sort({ "views.default": -1 }).limit(10).toArray(),
    
    db.collection('news').find({}, {
      projection: { title: 1, views: 1, favorites: 1, createdAt: 1, isActive: 1 }
    }).sort({ views: -1 }).limit(10).toArray(),
    
    db.collection('gadgets').find({}, {
      projection: { title: 1, views: 1, favorites: 1, createdAt: 1, isActive: 1 }
    }).sort({ views: -1 }).limit(10).toArray(),
    
    db.collection('articles').find({}, {
      projection: { title: 1, views: 1, favorites: 1, createdAt: 1, isActive: 1 }
    }).sort({ views: -1 }).limit(10).toArray()
  ]);

  return {
    mobiles: topMobiles.map(item => ({
      title: `${item.brand} ${item.model}`,
      views: item.views?.default || 0,
      favorites: item.favorites?.default || 0,
      createdAt: item.createdAt,
      isActive: item.isActive,
      type: 'mobile'
    })),
    news: topNews.map(item => ({
      title: item.title?.length > 60 ? item.title.substring(0, 60) + '...' : item.title,
      views: item.views || 0,
      favorites: item.favorites || 0,
      createdAt: item.createdAt,
      isActive: item.isActive,
      type: 'news'
    })),
    gadgets: topGadgets.map(item => ({
      title: item.title?.length > 60 ? item.title.substring(0, 60) + '...' : item.title,
      views: item.views || 0,
      favorites: item.favorites || 0,
      createdAt: item.createdAt,
      isActive: item.isActive,
      type: 'gadget'
    })),
    articles: topArticles.map(item => ({
      title: item.title?.length > 60 ? item.title.substring(0, 60) + '...' : item.title,
      views: item.views || 0,
      favorites: item.favorites || 0,
      createdAt: item.createdAt,
      isActive: item.isActive,
      type: 'article'
    }))
  };
}

// Get recent engagement activity
async function getRecentEngagement(db, currentDate) {
  const last48Hours = new Date(currentDate.getTime() - 48 * 60 * 60 * 1000);
  
  const [recentActivity] = await Promise.all([
    db.collection('mobiles').find({
      $or: [
        { lastViewed: { $gte: last48Hours } },
        { createdAt: { $gte: last48Hours } },
        { updatedAt: { $gte: last48Hours } }
      ]
    }, {
      projection: { 
        brand: 1, model: 1, "views.default": 1, "favorites.default": 1,
        createdAt: 1, updatedAt: 1, lastViewed: 1, isActive: 1
      }
    }).sort({ lastViewed: -1, createdAt: -1 }).limit(30).toArray()
  ]);

  return recentActivity.map(item => {
    let activity = 'created';
    let timestamp = item.createdAt;
    
    if (item.lastViewed && item.lastViewed > item.updatedAt) {
      activity = 'viewed';
      timestamp = item.lastViewed;
    } else if (item.updatedAt && item.updatedAt > item.createdAt) {
      activity = 'updated';
      timestamp = item.updatedAt;
    }

    return {
      title: `${item.brand} ${item.model}`,
      type: 'mobile',
      activity: activity,
      timestamp: timestamp,
      views: item.views?.default || 0,
      favorites: item.favorites?.default || 0,
      isActive: item.isActive,
      timeAgo: getTimeAgo(timestamp)
    };
  });
}

function getTimeAgo(date) {
  const now = new Date();
  const diffInMinutes = Math.floor((now - new Date(date)) / (1000 * 60));
  
  if (diffInMinutes < 1) return 'Just now';
  if (diffInMinutes < 60) return `${diffInMinutes}m ago`;
  
  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) return `${diffInHours}h ago`;
  
  const diffInDays = Math.floor(diffInHours / 24);
  return `${diffInDays}d ago`;
}