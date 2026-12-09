// app/api/dashboard/content-analytics/route.js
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

async function ensureIndexes(db) {
  try {
    await Promise.all([
      // Content collections indexes
      db.collection('mobiles').createIndex({ createdBy: 1, "views.default": -1 }),
      db.collection('articles').createIndex({ createdBy: 1, "views.default": -1 }),
      db.collection('gadgets').createIndex({ createdBy: 1, "views.default": -1 }),
      db.collection('news').createIndex({ createdBy: 1, "views.default": -1 }),
      
      // Date-based indexes
      db.collection('mobiles').createIndex({ createdAt: -1, updatedAt: -1 }),
      db.collection('articles').createIndex({ createdAt: -1, updatedAt: -1 }),
      db.collection('gadgets').createIndex({ createdAt: -1, updatedAt: -1 }),
      db.collection('news').createIndex({ createdAt: -1, updatedAt: -1 }),
      
      // Author collections indexes
      db.collection('usersadmin').createIndex({ _id: 1, isActive: 1 }),
      db.collection('xadmins').createIndex({ _id: 1, isActive: 1 })
    ]);
  } catch (error) {
    console.log('Index creation skipped (might already exist)');
  }
}

async function getAuthorInfo(db, authorId) {
  if (!authorId) return { name: 'Unknown', type: 'unknown', email: 'N/A', isActive: false };
  
  try {
    const objectId = new ObjectId(authorId);
    
    // Check usersadmin collection first (editors)
    let author = await db.collection('usersadmin').findOne(
      { _id: objectId },
      { projection: { FullName: 1, username: 1, email: 1, isActive: 1 } }
    );
    
    if (author) {
      return {
        name: author.FullName || author.username || 'Unknown Editor',
        type: 'editor',
        email: author.email || 'N/A',
        username: author.username,
        isActive: author.isActive || false
      };
    }
    
    // Check xadmins collection (admin/superuser)
    author = await db.collection('xadmins').findOne(
      { _id: objectId },
      { projection: { email: 1, role: 1, isActive: 1 } }
    );
    
    if (author) {
      return {
        name: author.email ? author.email.split('@')[0] : 'Unknown Admin',
        type: author.role || 'admin',
        email: author.email || 'N/A',
        isActive: author.isActive || false
      };
    }
    
    return { name: 'Unknown', type: 'unknown', email: 'N/A', isActive: false };
  } catch (error) {
    return { name: 'Invalid ID', type: 'unknown', email: 'N/A', isActive: false };
  }
}

async function getContentAnalytics(db, filters = {}) {
  const {
    contentType,
    authorId,
    dateFrom,
    dateTo,
    minViews,
    maxViews,
    isActive,
    sortBy = 'views',
    sortOrder = 'desc',
    page = 1,
    limit = 50
  } = filters;

  const collections = contentType ? [contentType] : ['mobiles', 'articles', 'gadgets', 'news'];
  const skip = (page - 1) * limit;
  
  // Build match conditions
  const baseMatch = {};
  
  if (authorId) {
    try {
      baseMatch.createdBy = new ObjectId(authorId);
    } catch (error) {
      baseMatch.createdBy = authorId; // fallback to string if ObjectId conversion fails
    }
  }
  
  if (dateFrom || dateTo) {
    baseMatch.createdAt = {};
    if (dateFrom) baseMatch.createdAt.$gte = new Date(dateFrom);
    if (dateTo) baseMatch.createdAt.$lte = new Date(dateTo);
  }
  
  if (minViews !== undefined || maxViews !== undefined) {
    baseMatch['views.default'] = {};
    if (minViews !== undefined) baseMatch['views.default'].$gte = parseInt(minViews);
    if (maxViews !== undefined) baseMatch['views.default'].$lte = parseInt(maxViews);
  }
  
  if (isActive !== undefined) {
    baseMatch.isActive = isActive === 'true';
  }

  const results = await Promise.all(
    collections.map(async (collection) => {
      // Articles use direct 'views', others use 'views.default'
      const viewsField = collection === 'articles' ? '$views' : '$views.default';
      const favoritesField = collection === 'articles' ? '$favorites' : '$favorites.default';
      
      const pipeline = [
        { $match: baseMatch },
        {
          $addFields: {
            viewsCount: { $ifNull: [viewsField, 0] },
            favoritesCount: { $ifNull: [favoritesField, 0] },
            contentType: collection
          }
        },
        {
          $project: {
            title: 1,
            slug: 1,
            brand: 1,
            model: 1,
            createdBy: 1,
            createdAt: 1,
            updatedAt: 1,
            isActive: 1,
            viewsCount: 1,
            favoritesCount: 1,
            contentType: 1,
            seoTitle: 1,
            metaDescription: { $substr: ["$metaDescription", 0, 150] },
            headerImage: 1
          }
        }
      ];

      const [content, totalCount] = await Promise.all([
        db.collection(collection).aggregate([
          ...pipeline,
          { $sort: { [sortBy === 'views' ? 'viewsCount' : sortBy]: sortOrder === 'desc' ? -1 : 1 } },
          { $skip: skip },
          { $limit: limit }
        ]).toArray(),
        
        db.collection(collection).aggregate([
          ...pipeline,
          { $count: "total" }
        ]).toArray()
      ]);

      return {
        collection,
        content,
        totalCount: totalCount[0]?.total || 0
      };
    })
  );

  // Flatten and combine results
  const allContent = [];
  let totalItems = 0;

  for (const result of results) {
    totalItems += result.totalCount;
    allContent.push(...result.content);
  }

  // Sort combined results if multiple collections
  if (collections.length > 1) {
    allContent.sort((a, b) => {
      const aVal = sortBy === 'views' ? a.viewsCount : a[sortBy];
      const bVal = sortBy === 'views' ? b.viewsCount : b[sortBy];
      
      if (sortBy === 'createdAt' || sortBy === 'updatedAt') {
        const aDate = new Date(aVal);
        const bDate = new Date(bVal);
        return sortOrder === 'desc' ? bDate - aDate : aDate - bDate;
      }
      
      return sortOrder === 'desc' ? (bVal || 0) - (aVal || 0) : (aVal || 0) - (bVal || 0);
    });
  }

  return {
    content: allContent.slice(0, limit),
    totalItems,
    totalPages: Math.ceil(totalItems / limit),
    currentPage: page
  };
}

async function getAnalyticsSummary(db, filters = {}) {
  const { contentType, authorId, dateFrom, dateTo } = filters;
  const collections = contentType ? [contentType] : ['mobiles', 'articles', 'gadgets', 'news'];
  
  const baseMatch = {};
  
  if (authorId) {
    try {
      baseMatch.createdBy = new ObjectId(authorId);
    } catch (error) {
      baseMatch.createdBy = authorId;
    }
  }
  
  if (dateFrom || dateTo) {
    baseMatch.createdAt = {};
    if (dateFrom) baseMatch.createdAt.$gte = new Date(dateFrom);
    if (dateTo) baseMatch.createdAt.$lte = new Date(dateTo);
  }

  const summaryResults = await Promise.all(
    collections.map(async (collection) => {
      // Articles, news, and gadgets use direct 'views'; only mobiles use 'views.default'
      const viewsField = collection === 'mobiles' ? '$views.default' : '$views';
      const favoritesField = collection === 'mobiles' ? '$favorites.default' : '$favorites';
      
      const [stats] = await db.collection(collection).aggregate([
        { $match: baseMatch },
        {
          $group: {
            _id: null,
            totalItems: { $sum: 1 },
            activeItems: { $sum: { $cond: [{ $eq: ["$isActive", true] }, 1, 0] } },
            totalViews: { $sum: { $ifNull: [viewsField, 0] } },
            totalFavorites: { $sum: { $ifNull: [favoritesField, 0] } },
            avgViews: { $avg: { $ifNull: [viewsField, 0] } },
            avgFavorites: { $avg: { $ifNull: [favoritesField, 0] } },
            maxViews: { $max: { $ifNull: [viewsField, 0] } },
            minViews: { $min: { $ifNull: [viewsField, 0] } }
          }
        }
      ]).toArray();

      return {
        collection,
        stats: stats || {
          totalItems: 0, activeItems: 0, totalViews: 0, totalFavorites: 0,
          avgViews: 0, avgFavorites: 0, maxViews: 0, minViews: 0
        }
      };
    })
  );

  return summaryResults;
}

async function getTopAuthors(db, filters = {}) {
  const { contentType, dateFrom, dateTo, limit = 15 } = filters;
  const collections = contentType ? [contentType] : ['mobiles', 'articles', 'gadgets', 'news'];
  
  const baseMatch = {};
  if (dateFrom || dateTo) {
    baseMatch.createdAt = {};
    if (dateFrom) baseMatch.createdAt.$gte = new Date(dateFrom);
    if (dateTo) baseMatch.createdAt.$lte = new Date(dateTo);
  }

  const authorResults = await Promise.all(
    collections.map(async (collection) => {
      // Articles, news, and gadgets use direct 'views'; only mobiles use 'views.default'
      const viewsField = collection === 'mobiles' ? '$views.default' : '$views';
      const favoritesField = collection === 'mobiles' ? '$favorites.default' : '$favorites';
      
      return await db.collection(collection).aggregate([
        { $match: baseMatch },
        {
          $group: {
            _id: "$createdBy",
            totalItems: { $sum: 1 },
            totalViews: { $sum: { $ifNull: [viewsField, 0] } },
            totalFavorites: { $sum: { $ifNull: [favoritesField, 0] } },
            avgViews: { $avg: { $ifNull: [viewsField, 0] } },
            contentType: { $first: collection }
          }
        }
      ]).toArray();
    })
  );

  // Combine and aggregate author data
  const authorMap = new Map();
  
  for (const results of authorResults) {
    for (const author of results) {
      const authorId = author._id;
      if (!authorId) continue;
      
      const authorIdStr = authorId.toString();
      
      if (authorMap.has(authorIdStr)) {
        const existing = authorMap.get(authorIdStr);
        existing.totalItems += author.totalItems;
        existing.totalViews += author.totalViews;
        existing.totalFavorites += author.totalFavorites;
        existing.collections.add(author.contentType);
      } else {
        authorMap.set(authorIdStr, {
          authorId: authorIdStr,
          totalItems: author.totalItems,
          totalViews: author.totalViews,
          totalFavorites: author.totalFavorites,
          avgViews: Math.round(author.avgViews || 0),
          collections: new Set([author.contentType])
        });
      }
    }
  }

  // Convert to array and sort by total views
  const topAuthors = Array.from(authorMap.values())
    .sort((a, b) => b.totalViews - a.totalViews)
    .slice(0, limit);

  // Get author information
  for (const author of topAuthors) {
    const authorInfo = await getAuthorInfo(db, author.authorId);
    author.name = authorInfo.name;
    author.type = authorInfo.type;
    author.email = authorInfo.email;
    author.username = authorInfo.username;
    author.isActive = authorInfo.isActive;
    author.collections = Array.from(author.collections);
    author.avgViewsPerItem = Math.round(author.totalViews / author.totalItems);
  }

  return topAuthors;
}

export async function GET(request) {
  const startTime = Date.now();
  
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const filters = {
      contentType: searchParams.get('contentType'),
      authorId: searchParams.get('authorId'),
      dateFrom: searchParams.get('dateFrom'),
      dateTo: searchParams.get('dateTo'),
      minViews: searchParams.get('minViews'),
      maxViews: searchParams.get('maxViews'),
      isActive: searchParams.get('isActive'),
      sortBy: searchParams.get('sortBy') || 'views',
      sortOrder: searchParams.get('sortOrder') || 'desc',
      page: parseInt(searchParams.get('page')) || 1,
      limit: Math.min(parseInt(searchParams.get('limit')) || 50, 100)
    };

    const db = await connectDB();
    await ensureIndexes(db);

    console.log('📊 Starting content analytics with filters:', filters);

    const [contentData, summaryData, topAuthorsData] = await Promise.all([
      getContentAnalytics(db, filters),
      getAnalyticsSummary(db, filters),
      getTopAuthors(db, { ...filters, limit: 15 })
    ]);

    // Enrich content data with author information
    const contentWithAuthors = await Promise.all(
      contentData.content.map(async (item) => {
        const authorInfo = await getAuthorInfo(db, item.createdBy);
        return {
          ...item,
          author: {
            name: authorInfo.name,
            type: authorInfo.type,
            email: authorInfo.email,
            username: authorInfo.username,
            isActive: authorInfo.isActive
          }
        };
      })
    );

    const processingTime = Date.now() - startTime;
    
    const analyticsData = {
      // Content listing with pagination
      content: contentWithAuthors,
      pagination: {
        currentPage: contentData.currentPage,
        totalPages: contentData.totalPages,
        totalItems: contentData.totalItems,
        itemsPerPage: filters.limit
      },
      
      // Summary statistics by content type
      summary: summaryData.reduce((acc, { collection, stats }) => {
        acc[collection] = stats;
        return acc;
      }, {}),
      
      // Overall totals
      totals: summaryData.reduce((acc, { stats }) => {
        acc.totalItems += stats.totalItems;
        acc.activeItems += stats.activeItems;
        acc.totalViews += stats.totalViews;
        acc.totalFavorites += stats.totalFavorites;
        return acc;
      }, { totalItems: 0, activeItems: 0, totalViews: 0, totalFavorites: 0 }),
      
      // Top authors
      topAuthors: topAuthorsData,
      
      // Applied filters
      appliedFilters: filters,
      
      // Meta information
      processingTime: `${processingTime}ms`,
      timestamp: new Date().toISOString()
    };

    console.log(`✅ Content analytics completed in ${processingTime}ms`);

    return NextResponse.json({
      status: 'success',
      data: analyticsData
    });

  } catch (error) {
    console.error('❌ Content Analytics API error:', error);
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to fetch content analytics',
        details: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error'
      },
      { status: 500 }
    );
  }
}