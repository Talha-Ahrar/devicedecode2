// app/api/dashboard/mobile-analytics/route.js
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verify } from 'jsonwebtoken';
import { ObjectId } from 'mongodb';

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

    const currentDate = new Date();
    const currentYear = currentDate.getFullYear();
    const threeMonthsAgo = new Date();
    threeMonthsAgo.setMonth(currentDate.getMonth() - 3);
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(currentDate.getMonth() - 6);
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(currentDate.getFullYear() - 1);

    console.log('📊 Starting mobile analytics with fixed logic...');

    // Parallel execution of all analytics queries
    const [
      basicStats,
      brandAnalysisData,
      urgentUpdatesData,
      dataValidationIssues,
      expectedReleasesData,
      overdueReleasesData,
      monthlyTrendsData,
      contentQualityData,
      topPerformersData,
      brandHealthData
    ] = await Promise.all([
      // Basic statistics
      getBasicStatistics(db, currentDate, threeMonthsAgo, sixMonthsAgo, currentYear),
      
      // Enhanced brand analysis
      getEnhancedBrandAnalysis(db, threeMonthsAgo, sixMonthsAgo, currentYear),
      
      // Urgent updates - old data that needs updating
      getUrgentUpdatesFixed(db, sixMonthsAgo, currentYear, currentDate),
      
      // Data validation issues - FIXED LOGIC
      getDataValidationIssues(db, currentDate),
      
      // Expected releases (only valid upcoming ones) - FIXED
      getExpectedReleasesFixed(db, currentDate),
      
      // Overdue releases (expected dates that passed) - FIXED
      getOverdueReleasesFixed(db, currentDate),
      
      // Monthly trends
      getOptimizedMonthlyTrends(db, currentDate),
      
      // Content quality metrics
      getContentQualityMetrics(db),
      
      // Performance data
      getPerformanceData(db, currentDate),
      
      // Brand health analysis
      getBrandHealthAnalysis(db, currentYear, sixMonthsAgo)
    ]);

    const processingTime = Date.now() - startTime;
    
    const analyticsData = {
      // Basic metrics
      ...basicStats,
      
      // Enhanced brand insights
      brandStats: brandAnalysisData.brandStats,
      brandHealthOverview: brandHealthData,
      outdatedBrands: brandAnalysisData.outdatedBrands,
      
      // FIXED: Data validation and activity data
      urgentUpdates: urgentUpdatesData,
      dataValidationIssues: dataValidationIssues,
      expectedReleases: expectedReleasesData,
      overdueReleases: overdueReleasesData,
      monthlyTrends: monthlyTrendsData,
      
      // Quality and performance
      contentQuality: contentQualityData,
      topPerformers: topPerformersData.topPerformers,
      lowPerformers: topPerformersData.lowPerformers,
      
      // System insights
      insights: generateAdvancedInsights(basicStats, brandAnalysisData, urgentUpdatesData, brandHealthData, dataValidationIssues),
      
      // Meta information
      processingTime: `${processingTime}ms`,
      timestamp: currentDate.toISOString(),
      dataFreshness: {
        lastUpdate: currentDate,
        cacheExpiry: new Date(currentDate.getTime() + 5 * 60 * 1000)
      }
    };

    console.log(`✅ Analytics completed in ${processingTime}ms`);

    return NextResponse.json({
      status: 'success',
      data: analyticsData
    });

  } catch (error) {
    console.error('❌ Analytics API error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch analytics data',
        details: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      },
      { status: 500 }
    );
  }
}

// FIXED: Data Validation Issues Function
async function getDataValidationIssues(db, currentDate) {
  const [futureReleaseDates, invalidExpectedDates, missingExpectedDates] = await Promise.all([
    // 1. Future release dates (release date cannot be in future)
    db.collection('mobiles').aggregate([
      {
        $match: {
          releaseDate: { 
            $exists: true, 
            $ne: null, 
            $ne: "Coming Soon",
            $ne: ""
          }
        }
      },
      {
        $addFields: {
          releaseDateParsed: { 
            $dateFromString: { 
              dateString: "$releaseDate", 
              onError: null 
            } 
          }
        }
      },
      {
        $match: {
          releaseDateParsed: { $ne: null },
          $expr: { $gt: ["$releaseDateParsed", currentDate] }
        }
      },
      {
        $addFields: {
          daysInFuture: {
            $floor: {
              $divide: [
                { $subtract: ["$releaseDateParsed", currentDate] },
                86400000
              ]
            }
          }
        }
      },
      { $sort: { daysInFuture: -1 } },
      {
        $project: {
          _id: 1,
          brand: 1,
          model: 1,
          releaseDate: 1,
          expectedReleaseDate: 1,
          daysInFuture: 1,
          isActive: 1
        }
      }
    ]).toArray(),

    // 2. Invalid expected release dates (non-date strings)
    db.collection('mobiles').aggregate([
      {
        $match: {
          expectedReleaseDate: { 
            $exists: true, 
            $ne: null, 
            $ne: "",
            $type: "string"
          }
        }
      },
      {
        $addFields: {
          expectedDateParsed: { 
            $dateFromString: { 
              dateString: "$expectedReleaseDate", 
              onError: "INVALID" 
            } 
          }
        }
      },
      {
        $match: {
          expectedDateParsed: "INVALID"
        }
      },
      {
        $project: {
          _id: 1,
          brand: 1,
          model: 1,
          expectedReleaseDate: 1,
          releaseDate: 1,
          isActive: 1
        }
      }
    ]).toArray(),

    // 3. Mobiles with "Coming Soon" but no expected release date
    db.collection('mobiles').find({
      releaseDate: "Coming Soon",
      $or: [
        { expectedReleaseDate: { $exists: false } },
        { expectedReleaseDate: null },
        { expectedReleaseDate: "" }
      ]
    }, {
      projection: {
        _id: 1,
        brand: 1,
        model: 1,
        releaseDate: 1,
        expectedReleaseDate: 1,
        isActive: 1,
        createdAt: 1
      }
    }).sort({ createdAt: -1 }).toArray()
  ]);

  return {
    futureReleaseDates: futureReleaseDates,
    invalidExpectedDates: invalidExpectedDates,
    missingExpectedDates: missingExpectedDates,
    totalIssues: futureReleaseDates.length + invalidExpectedDates.length + missingExpectedDates.length
  };
}

// FIXED: Expected Releases Function - Only valid upcoming releases
async function getExpectedReleasesFixed(db, currentDate) {
  return await db.collection('mobiles').aggregate([
    {
      $match: {
        expectedReleaseDate: { 
          $exists: true, 
          $ne: null, 
          $ne: "",
          $type: "string"
        }
      }
    },
    {
      $addFields: {
        expectedDateParsed: { 
          $dateFromString: { 
            dateString: "$expectedReleaseDate", 
            onError: null 
          } 
        }
      }
    },
    {
      $match: {
        expectedDateParsed: { $ne: null },
        $expr: {
          $and: [
            { $gt: ["$expectedDateParsed", currentDate] },
            { $lte: ["$expectedDateParsed", new Date(currentDate.getTime() + 90 * 24 * 60 * 60 * 1000)] }
          ]
        }
      }
    },
    {
      $addFields: {
        daysUntilRelease: {
          $floor: {
            $divide: [
              { $subtract: ["$expectedDateParsed", currentDate] },
              86400000
            ]
          }
        }
      }
    },
    { $sort: { daysUntilRelease: 1 } },
    {
      $project: {
        _id: 1, 
        brand: 1, 
        model: 1, 
        expectedReleaseDate: 1, 
        daysUntilRelease: 1,
        views: { $ifNull: ["$views.default", 0] }, 
        isActive: 1
      }
    }
  ]).toArray();
}

// FIXED: Overdue Releases Function - Only valid overdue releases
async function getOverdueReleasesFixed(db, currentDate) {
  return await db.collection('mobiles').aggregate([
    {
      $match: {
        expectedReleaseDate: { 
          $exists: true, 
          $ne: null, 
          $ne: "",
          $type: "string"
        }
      }
    },
    {
      $addFields: {
        expectedDateParsed: { 
          $dateFromString: { 
            dateString: "$expectedReleaseDate", 
            onError: null 
          } 
        }
      }
    },
    {
      $match: {
        expectedDateParsed: { $ne: null },
        $expr: { $lt: ["$expectedDateParsed", currentDate] }
      }
    },
    {
      $addFields: {
        daysPastDue: {
          $floor: {
            $divide: [
              { $subtract: [currentDate, "$expectedDateParsed"] },
              86400000
            ]
          }
        }
      }
    },
    { $sort: { daysPastDue: -1 } },
    {
      $project: {
        _id: 1, 
        brand: 1, 
        model: 1, 
        expectedReleaseDate: 1, 
        daysPastDue: 1,
        views: { $ifNull: ["$views.default", 0] }, 
        isActive: 1, 
        releaseDate: 1
      }
    }
  ]).toArray();
}

// FIXED: Urgent Updates Function - Traditional urgent updates based on last modification
async function getUrgentUpdatesFixed(db, sixMonthsAgo, currentYear, currentDate) {
  return await db.collection('mobiles').aggregate([
    {
      $match: {
        $or: [
          // Old mobiles that haven't been updated
          { $expr: { $lt: [{ $ifNull: ["$updatedAt", "$createdAt"] }, sixMonthsAgo] } },
          // Old release year mobiles
          {
            $and: [
              { releaseDate: { $ne: "Coming Soon", $exists: true, $ne: null } },
              { $expr: { $lt: [{ $year: { $dateFromString: { dateString: "$releaseDate", onError: new Date("1900-01-01") } } }, 2023] } }
            ]
          }
        ]
      }
    },
    {
      $addFields: {
        daysSinceUpdate: {
          $floor: {
            $divide: [
              { $subtract: [currentDate, { $ifNull: ["$updatedAt", "$createdAt"] }] },
              86400000
            ]
          }
        },
        releaseYear: {
          $cond: [
            { $eq: ["$releaseDate", "Coming Soon"] },
            "Coming Soon",
            { $year: { $dateFromString: { dateString: "$releaseDate", onError: new Date("1900-01-01") } } }
          ]
        },
        priority: {
          $cond: [
            { $gt: [{ $divide: [{ $subtract: [currentDate, { $ifNull: ["$updatedAt", "$createdAt"] }] }, 86400000] }, 365] },
            "Critical",
            { $cond: [
              { $gt: [{ $divide: [{ $subtract: [currentDate, { $ifNull: ["$updatedAt", "$createdAt"] }] }, 86400000] }, 180] },
              "High",
              "Medium"
            ]}
          ]
        }
      }
    },
    { $sort: { daysSinceUpdate: -1 } },
    { $limit: 100 },
    {
      $project: {
        _id: 1,
        brand: 1,
        model: 1,
        releaseDate: 1,
        releaseYear: 1,
        lastUpdated: { $ifNull: ["$updatedAt", "$createdAt"] },
        daysSinceUpdate: 1,
        priority: 1,
        views: { $ifNull: ["$views.default", 0] },
        favorites: { $ifNull: ["$favorites.default", 0] },
        isActive: 1,
        hasImage: { $cond: [{ $ne: ["$headerImage", null] }, true, false] },
        hasSpecs: { $cond: [{ $ne: ["$sections", null] }, true, false] }
      }
    }
  ]).toArray();
}

// Keep other existing functions unchanged...
async function getBasicStatistics(db, currentDate, threeMonthsAgo, sixMonthsAgo, currentYear) {
  const [stats] = await db.collection('mobiles').aggregate([
    {
      $group: {
        _id: null,
        totalMobiles: { $sum: 1 },
        activeMobiles: { $sum: { $cond: [{ $eq: ["$isActive", true] }, 1, 0] } },
        upcomingReleases: {
          $sum: { 
            $cond: [
              { 
                $or: [
                  { $eq: ["$releaseDate", "Coming Soon"] },
                  { 
                    $and: [
                      { $ne: ["$expectedReleaseDate", null] },
                      { $gt: [{ $dateFromString: { dateString: "$expectedReleaseDate", onError: currentDate } }, currentDate] }
                    ]
                  }
                ]
              }, 
              1, 0
            ]
          }
        },
        oldReleases: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $ne: ["$releaseDate", "Coming Soon"] },
                  { $ne: ["$releaseDate", null] },
                  { $lt: [{ $year: { $dateFromString: { dateString: "$releaseDate", onError: new Date("1900-01-01") } } }, 2023] }
                ]
              },
              1, 0
            ]
          }
        },
        recentlyUpdated: {
          $sum: {
            $cond: [{ $gte: [{ $ifNull: ["$updatedAt", "$createdAt"] }, threeMonthsAgo] }, 1, 0]
          }
        },
        needsUpdate: {
          $sum: {
            $cond: [{ $lt: [{ $ifNull: ["$updatedAt", "$createdAt"] }, sixMonthsAgo] }, 1, 0]
          }
        },
        totalViews: { $sum: { $ifNull: ["$views.default", 0] } },
        totalFavorites: { $sum: { $ifNull: ["$favorites.default", 0] } },
        avgViews: { $avg: { $ifNull: ["$views.default", 0] } },
        avgFavorites: { $avg: { $ifNull: ["$favorites.default", 0] } }
      }
    }
  ]).toArray();

  const result = stats || {
    totalMobiles: 0, activeMobiles: 0, upcomingReleases: 0, oldReleases: 0,
    recentlyUpdated: 0, needsUpdate: 0, totalViews: 0, totalFavorites: 0,
    avgViews: 0, avgFavorites: 0
  };

  return {
    totalMobiles: result.totalMobiles,
    activeMobiles: result.activeMobiles,
    inactiveMobiles: result.totalMobiles - result.activeMobiles,
    upcomingReleases: result.upcomingReleases,
    recentReleases: Math.max(0, result.totalMobiles - result.oldReleases - result.upcomingReleases),
    oldReleases: result.oldReleases,
    recentlyUpdated: result.recentlyUpdated,
    needsUpdate: result.needsUpdate,
    totalViews: result.totalViews,
    totalFavorites: result.totalFavorites,
    avgViews: Math.round(result.avgViews || 0),
    avgFavorites: Math.round(result.avgFavorites || 0)
  };
}

async function getEnhancedBrandAnalysis(db, threeMonthsAgo, sixMonthsAgo, currentYear) {
  const brands = await db.collection('mobilebrands')
    .find({ isActive: true }, { projection: { name: 1, _id: 0 } })
    .sort({ name: 1 })
    .toArray();

  const brandStats = await Promise.all(
    brands.map(async (brand) => {
      const [stats, releaseYears] = await Promise.all([
        db.collection('mobiles').aggregate([
          { $match: { brand: brand.name } },
          {
            $group: {
              _id: null,
              totalMobiles: { $sum: 1 },
              activeMobiles: { $sum: { $cond: [{ $eq: ["$isActive", true] }, 1, 0] } },
              recentMobiles: { $sum: { $cond: [{ $gte: ["$createdAt", threeMonthsAgo] }, 1, 0] } },
              needsUpdateCount: { $sum: { $cond: [{ $lt: [{ $ifNull: ["$updatedAt", "$createdAt"] }, sixMonthsAgo] }, 1, 0] } },
              totalViews: { $sum: { $ifNull: ["$views.default", 0] } },
              avgViews: { $avg: { $ifNull: ["$views.default", 0] } },
              highPerforming: { $sum: { $cond: [{ $gte: [{ $ifNull: ["$views.default", 0] }, 100] }, 1, 0] } },
              lowPerforming: { $sum: { $cond: [{ $lt: [{ $ifNull: ["$views.default", 0] }, 10] }, 1, 0] } }
            }
          }
        ]).toArray(),
        
        db.collection('mobiles').aggregate([
          { 
            $match: { 
              brand: brand.name,
              releaseDate: { $ne: "Coming Soon", $exists: true, $ne: null }
            }
          },
          {
            $group: {
              _id: { $year: { $dateFromString: { dateString: "$releaseDate", onError: new Date("1900-01-01") } } },
              count: { $sum: 1 }
            }
          },
          { $sort: { "_id": -1 } },
          { $limit: 1 }
        ]).toArray()
      ]);

      const stat = stats[0] || {
        totalMobiles: 0, activeMobiles: 0, recentMobiles: 0, needsUpdateCount: 0,
        totalViews: 0, avgViews: 0, highPerforming: 0, lowPerforming: 0
      };

      const latestReleaseYear = releaseYears[0]?._id || 2020;
      const yearsSinceLastRelease = currentYear - latestReleaseYear;
      
      return {
        brand: brand.name,
        totalMobiles: stat.totalMobiles,
        activeMobiles: stat.activeMobiles,
        recentMobiles: stat.recentMobiles,
        needsUpdateCount: stat.needsUpdateCount,
        totalViews: stat.totalViews,
        avgViews: Math.round(stat.avgViews || 0),
        highPerformingModels: stat.highPerforming,
        lowPerformingModels: stat.lowPerforming,
        latestReleaseYear: latestReleaseYear,
        yearsSinceLastRelease: yearsSinceLastRelease,
        healthScore: calculateBrandHealth(stat, { latestReleaseYear, yearsSinceLastRelease }),
        priority: getPriorityLevel(stat, yearsSinceLastRelease),
        status: getBrandStatus(stat, yearsSinceLastRelease)
      };
    })
  );

  const sortedBrandStats = brandStats.sort((a, b) => b.totalMobiles - a.totalMobiles);
  const outdatedBrands = brandStats
    .filter(brand => brand.yearsSinceLastRelease >= 3)
    .sort((a, b) => b.yearsSinceLastRelease - a.yearsSinceLastRelease)
    .slice(0, 10);

  return {
    brandStats: sortedBrandStats,
    outdatedBrands: outdatedBrands
  };
}

async function getOptimizedMonthlyTrends(db, currentDate) {
  const trends = [];
  const promises = [];
  
  for (let i = 11; i >= 0; i--) {
    const monthStart = new Date(currentDate.getFullYear(), currentDate.getMonth() - i, 1);
    const monthEnd = new Date(currentDate.getFullYear(), currentDate.getMonth() - i + 1, 0);
    
    promises.push(
      Promise.all([
        db.collection('mobiles').countDocuments({
          createdAt: { $gte: monthStart, $lte: monthEnd }
        }),
        db.collection('mobiles').countDocuments({
          updatedAt: { $gte: monthStart, $lte: monthEnd },
          createdAt: { $lt: monthStart }
        })
      ]).then(([created, updated]) => ({
        month: monthStart.toLocaleDateString('en-US', { year: 'numeric', month: 'short' }),
        created: created || 0,
        updated: updated || 0,
        activity: (created + updated) || 0
      }))
    );
  }
  
  return await Promise.all(promises);
}

async function getContentQualityMetrics(db) {
  const [metrics] = await db.collection('mobiles').aggregate([
    {
      $group: {
        _id: null,
        totalMobiles: { $sum: 1 },
        withImages: { $sum: { $cond: [{ $ne: ["$headerImage", null] }, 1, 0] } },
        withSpecs: { $sum: { $cond: [{ $ne: ["$sections", null] }, 1, 0] } },
        withSEO: { $sum: { $cond: [{ $and: [{ $ne: ["$seoTitle", null] }, { $ne: ["$metaDescription", null] }] }, 1, 0] } },
        withTags: { $sum: { $cond: [{ $gt: [{ $size: { $ifNull: ["$tags", []] } }, 0] }, 1, 0] } }
      }
    }
  ]).toArray();

  const result = metrics || { totalMobiles: 1, withImages: 0, withSpecs: 0, withSEO: 0, withTags: 0 };
  const total = result.totalMobiles;

  return {
    totalMobiles: total,
    imageCompleteness: Math.round((result.withImages / total) * 100),
    specsCompleteness: Math.round((result.withSpecs / total) * 100),
    seoCompleteness: Math.round((result.withSEO / total) * 100),
    tagsCompleteness: Math.round((result.withTags / total) * 100),
    overallQuality: Math.round(((result.withImages + result.withSpecs + result.withSEO + result.withTags) / (total * 4)) * 100)
  };
}

async function getPerformanceData(db, currentDate) {
  const [topPerformers, lowPerformers] = await Promise.all([
    db.collection('mobiles').find(
      {},
      { projection: { brand: 1, model: 1, "views.default": 1, "favorites.default": 1, isActive: 1, createdAt: 1 } }
    ).sort({ "views.default": -1 }).limit(15).toArray(),
    
    db.collection('mobiles').find(
      { "views.default": { $lt: 10 } },
      { projection: { brand: 1, model: 1, "views.default": 1, createdAt: 1, isActive: 1 } }
    ).sort({ createdAt: -1 }).limit(20).toArray()
  ]);

  return {
    topPerformers: topPerformers.map(m => ({
      brand: m.brand, model: m.model, views: m.views?.default || 0,
      favorites: m.favorites?.default || 0, isActive: m.isActive
    })),
    lowPerformers: lowPerformers.map(m => ({
      brand: m.brand, model: m.model, views: m.views?.default || 0,
      daysSinceCreated: Math.floor((currentDate - new Date(m.createdAt)) / (1000 * 60 * 60 * 24)),
      isActive: m.isActive
    }))
  };
}

async function getBrandHealthAnalysis(db, currentYear, sixMonthsAgo) {
  return await db.collection('mobiles').aggregate([
    {
      $group: {
        _id: "$brand",
        totalMobiles: { $sum: 1 },
        needsUpdate: { $sum: { $cond: [{ $lt: [{ $ifNull: ["$updatedAt", "$createdAt"] }, sixMonthsAgo] }, 1, 0] } },
        latestRelease: {
          $max: {
            $cond: [
              { $ne: ["$releaseDate", "Coming Soon"] },
              { $year: { $dateFromString: { dateString: "$releaseDate", onError: new Date("1900-01-01") } } },
              null
            ]
          }
        }
      }
    },
    {
      $addFields: {
        updateRatio: { $divide: ["$needsUpdate", "$totalMobiles"] },
        yearsSinceRelease: { $subtract: [currentYear, { $ifNull: ["$latestRelease", 2020] }] }
      }
    },
    {
      $match: {
        $or: [
          { updateRatio: { $gte: 0.5 } },
          { yearsSinceRelease: { $gte: 3 } }
        ]
      }
    },
    { $sort: { yearsSinceRelease: -1, updateRatio: -1 } },
    { $limit: 15 },
    {
      $project: {
        brand: "$_id", totalMobiles: 1, needsUpdate: 1,
        latestReleaseYear: "$latestRelease", yearsSinceRelease: 1,
        healthScore: {
          $subtract: [100, { $multiply: [{ $add: ["$updateRatio", { $divide: ["$yearsSinceRelease", 10] }] }, 50] }]
        }
      }
    }
  ]).toArray();
}

function calculateBrandHealth(stats, releaseInfo) {
  let score = 100;
  const total = stats.totalMobiles || 1;
  
  score -= (stats.needsUpdateCount / total) * 40;
  score -= Math.min(releaseInfo.yearsSinceLastRelease * 10, 40);
  
  if (stats.recentMobiles > 0) score += 10;
  if (stats.avgViews > 50) score += 10;
  
  return Math.max(0, Math.round(score));
}

function getPriorityLevel(stats, yearsSinceLastRelease) {
  if (yearsSinceLastRelease >= 4 || (stats.needsUpdateCount / stats.totalMobiles) > 0.7) return 'Critical';
  if (yearsSinceLastRelease >= 2 || (stats.needsUpdateCount / stats.totalMobiles) > 0.4) return 'High';
  return 'Medium';
}

function getBrandStatus(stats, yearsSinceLastRelease) {
  if (yearsSinceLastRelease >= 4) return 'Outdated';
  if (stats.recentMobiles > 0) return 'Active';
  if (yearsSinceLastRelease >= 2) return 'Needs Attention';
  return 'Stable';
}

function generateAdvancedInsights(basicStats, brandData, urgentUpdates, brandHealth, dataValidation) {
  const insights = [];
  
  // Data validation insights
  if (dataValidation.totalIssues > 0) {
    insights.push({
      type: 'critical',
      title: 'Data Validation Issues Found',
      message: `${dataValidation.totalIssues} data validation issues need immediate attention`,
      priority: 'critical',
      details: {
        futureReleaseDates: dataValidation.futureReleaseDates.length,
        invalidExpectedDates: dataValidation.invalidExpectedDates.length,
        missingExpectedDates: dataValidation.missingExpectedDates.length
      }
    });
  }
  
  // Critical brand insights
  const criticalBrands = brandHealth.filter(b => b.yearsSinceRelease >= 4);
  if (criticalBrands.length > 0) {
    insights.push({
      type: 'critical',
      title: 'Brands Need Major Updates',
      message: `${criticalBrands.length} brands haven't released mobiles since ${Math.min(...criticalBrands.map(b => b.latestReleaseYear))}`,
      priority: 'critical',
      brands: criticalBrands.map(b => b.brand)
    });
  }
  
  // Update urgency
  if (basicStats.needsUpdate > basicStats.totalMobiles * 0.4) {
    insights.push({
      type: 'warning',
      title: 'Database Maintenance Required',
      message: `${Math.round((basicStats.needsUpdate/basicStats.totalMobiles)*100)}% of mobiles need updates`,
      priority: 'high'
    });
  }
  
  // Performance insights
  if (basicStats.avgViews < 20) {
    insights.push({
      type: 'info',
      title: 'Content Performance',
      message: 'Average views are low - consider SEO optimization',
      priority: 'medium'
    });
  }
  
  return insights;
}