// app/api/dashboard/mobiles/list/route.js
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

async function ensureCollection(db, collectionName) {
  const collections = await db.listCollections().toArray();
  if (!collections.some(col => col.name === collectionName)) {
    await db.createCollection(collectionName);
  }
}

async function getUserInfo(db, userId) {
  if (!userId) return null;
  
  try {
    // Check in xadmins collection first
    let user = await db.collection('xadmins').findOne({ _id: new ObjectId(userId) });
    if (user) {
      return {
        id: user._id,
        email: user.email,
        name: user.email, // Use email as name for xadmins
        role: user.role,
        collection: 'xadmins'
      };
    }

    // Check in usersadmin collection (correct collection name)
    user = await db.collection('usersadmin').findOne({ _id: new ObjectId(userId) });
    if (user) {
      return {
        id: user._id,
        email: user.email,
        name: user.FullName || user.username,
        username: user.username,
        collection: 'usersadmin'
      };
    }

    return null;
  } catch (error) {
    console.error('Error fetching user info:', error);
    return null;
  }
}

// Helper function to validate ObjectId
function isValidObjectId(id) {
  return ObjectId.isValid(id) && String(new ObjectId(id)) === id;
}

export async function GET(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    await ensureCollection(db, 'mobiles');
    
    const { searchParams } = new URL(request.url);

    // Extract and sanitize search parameters
    const search = searchParams.get('search')?.trim() || '';
    const brand = searchParams.get('brand')?.trim() || '';
    const model = searchParams.get('model')?.trim() || '';
    const ram = searchParams.get('ram')?.trim() || '';
    const storage = searchParams.get('storage')?.trim() || '';
    const releaseDate = searchParams.get('releaseDate')?.trim() || '';
    const releaseDateStart = searchParams.get('releaseDateStart')?.trim() || '';
    const releaseDateEnd = searchParams.get('releaseDateEnd')?.trim() || '';
    const expectedReleaseDate = searchParams.get('expectedReleaseDate')?.trim() || '';
    const createdDateStart = searchParams.get('createdDateStart')?.trim() || '';
    const createdDateEnd = searchParams.get('createdDateEnd')?.trim() || '';
    const minViews = searchParams.get('minViews')?.trim() || '';
    const maxViews = searchParams.get('maxViews')?.trim() || '';
    const minFavorites = searchParams.get('minFavorites')?.trim() || '';
    const maxFavorites = searchParams.get('maxFavorites')?.trim() || '';
    const isActive = searchParams.get('isActive')?.trim() || '';
    const createdBy = searchParams.get('createdBy')?.trim() || '';
    const updatedBy = searchParams.get('updatedBy')?.trim() || '';
    
    // Parse and validate pagination parameters
    let page = parseInt(searchParams.get('page')) || 1;
    let limit = parseInt(searchParams.get('limit')) || 10;
    
    page = Math.max(1, page);
    limit = Math.min(Math.max(1, limit), 100);

    // Build query object
    let query = {};

    // Active status filter
    if (isActive !== '') {
      query.isActive = isActive === 'true';
    }

    // --- NEW: Smart Search Logic ---
    if (search) {
      // 1. Flexible Pattern (strips spaces): "SamsungGalaxy" matches "Samsung Galaxy"
      const strippedSearch = search.replace(/\s+/g, '');
      const flexiblePattern = strippedSearch.split('').join('\\s*');
      const flexibleRegex = new RegExp(flexiblePattern, 'i');

      // 2. Split Terms (matches words anywhere): "Samsung 5G" matches "Samsung Galaxy A52 5G"
      const searchTerms = search.split(/\s+/).filter(Boolean);
      const termRegexes = searchTerms.map(term => new RegExp(term, 'i'));

      query.$or = [
        { brand: flexibleRegex },
        { model: flexibleRegex },
        { seoTitle: flexibleRegex },
        { 'tags': { $in: [flexibleRegex] } },
        // Also try matching split terms across fields
        {
          $and: termRegexes.map(termRegex => ({
            $or: [
              { brand: termRegex },
              { model: termRegex },
              { seoTitle: termRegex },
              { 'tags': { $in: [termRegex] } }
            ]
          }))
        }
      ];
    }

    // --- NEW: Enhanced Brand/Model Filters ---
    if (brand) {
        // Matches exact brand name but case-insensitive and handles surrounding spaces in DB
        // e.g., " Samsung " in DB matches "Samsung" input
        query.brand = new RegExp(`^\\s*${brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`, 'i');
    }

    if (model) {
      query.model = new RegExp(model.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    }

    // RAM and Storage filters
    if (ram) {
      const ramValue = parseInt(ram);
      if (!isNaN(ramValue)) {
        query['ramStorage.ram'] = ramValue;
      }
    }

    if (storage) {
      const storageValue = parseInt(storage);
      if (!isNaN(storageValue)) {
        query['ramStorage.storage'] = storageValue;
      }
    }

    // Release date filters
    if (releaseDate === 'coming_soon') {
      query.releaseDate = 'Coming Soon';
    } else if (releaseDate === 'released') {
      query.releaseDate = { $ne: 'Coming Soon', $exists: true };
    }

    // Date range filters
    if (releaseDateStart || releaseDateEnd) {
      query.releaseDate = {};
      if (releaseDateStart) {
        query.releaseDate.$gte = new Date(releaseDateStart);
      }
      if (releaseDateEnd) {
        query.releaseDate.$lte = new Date(releaseDateEnd);
      }
    }

    if (expectedReleaseDate) {
      query.expectedReleaseDate = expectedReleaseDate;
    }

    // Created date filters
    if (createdDateStart || createdDateEnd) {
      query.createdAt = {};
      if (createdDateStart) {
        query.createdAt.$gte = new Date(createdDateStart);
      }
      if (createdDateEnd) {
        query.createdAt.$lte = new Date(createdDateEnd + 'T23:59:59.999Z');
      }
    }

    // Views filters
    if (minViews || maxViews) {
      query['views.default'] = {};
      if (minViews) {
        const minViewsValue = parseInt(minViews);
        if (!isNaN(minViewsValue)) query['views.default'].$gte = minViewsValue;
      }
      if (maxViews) {
        const maxViewsValue = parseInt(maxViews);
        if (!isNaN(maxViewsValue)) query['views.default'].$lte = maxViewsValue;
      }
    }

    // Favorites filters
    if (minFavorites || maxFavorites) {
      query['favorites.default'] = {};
      if (minFavorites) {
        const minFavoritesValue = parseInt(minFavorites);
        if (!isNaN(minFavoritesValue)) query['favorites.default'].$gte = minFavoritesValue;
      }
      if (maxFavorites) {
        const maxFavoritesValue = parseInt(maxFavorites);
        if (!isNaN(maxFavoritesValue)) query['favorites.default'].$lte = maxFavoritesValue;
      }
    }

    // Created by filter
    if (createdBy) {
      if (isValidObjectId(createdBy)) {
        query.createdBy = new ObjectId(createdBy);
      }
    }

    // Updated by filter
    if (updatedBy) {
      if (isValidObjectId(updatedBy)) {
        query.updatedBy = new ObjectId(updatedBy);
      }
    }

    // Calculate pagination
    const skip = (page - 1) * limit;

    // --- NEW: Aggregation to get unique Brands/Models AND Search Results ---
    const [total, mobiles, distinctBrands, distinctModels] = await Promise.all([
      db.collection('mobiles').countDocuments(query),
      
      db.collection('mobiles')
        .find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .toArray(),
        
      // Fetch unique brands (sorted)
      db.collection('mobiles').distinct('brand', { isActive: true }),
      
      // Fetch unique models (sorted)
      db.collection('mobiles').distinct('model', { isActive: true })
    ]);

    // Get user information logic (Unchanged)
    const userIds = new Set();
    mobiles.forEach(mobile => {
      if (mobile.createdBy) userIds.add(mobile.createdBy.toString());
      if (mobile.updatedBy) userIds.add(mobile.updatedBy.toString());
    });

    const userInfoPromises = Array.from(userIds).map(userId => getUserInfo(db, userId));
    const userInfoResults = await Promise.all(userInfoPromises);
    
    const userInfoMap = {};
    userInfoResults.forEach((userInfo, index) => {
      if (userInfo) {
        const userId = Array.from(userIds)[index];
        userInfoMap[userId] = userInfo;
      }
    });

    const mobilesWithUserInfo = mobiles.map(mobile => ({
      ...mobile,
      createdByInfo: mobile.createdBy ? userInfoMap[mobile.createdBy.toString()] : null,
      updatedByInfo: mobile.updatedBy ? userInfoMap[mobile.updatedBy.toString()] : null
    }));

    // Get all users for dropdown (Unchanged)
    const [xadmins, usersadmins] = await Promise.all([
      db.collection('xadmins').find({ isActive: true }, { projection: { email: 1, role: 1 } }).toArray(),
      db.collection('usersadmin').find({ isActive: true }, { projection: { username: 1, FullName: 1, email: 1 } }).toArray()
    ]);

    const allUsers = [
      ...xadmins.map(user => ({
        id: user._id.toString(),
        name: user.email,
        email: user.email,
        role: user.role,
        collection: 'xadmins'
      })),
      ...usersadmins.map(user => ({
        id: user._id.toString(),
        name: user.FullName || user.username,
        email: user.email,
        username: user.username,
        collection: 'usersadmin'
      }))
    ];

    const totalPages = Math.ceil(total / limit);

    const userAccess = {
      isAdmin: true,
      canEdit: true,
      canCreate: true,
      canDelete: true,
      canToggle: true,
      role: 'admin'
    };

    const pagination = {
      total: total || 0,
      page: page || 1,
      limit: limit || 10,
      totalPages: totalPages || 0
    };

    return NextResponse.json({
      status: 'success',
      data: {
        mobiles: mobilesWithUserInfo || [],
        pagination: pagination,
        userAccess: userAccess,
        allUsers: allUsers,
        // --- NEW: Pass filter options to frontend ---
        filterOptions: {
            brands: distinctBrands.map(b => b ? b.trim() : b).sort(),
            models: distinctModels.sort()
        }
      }
    });

  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { success: false, error: 'Database operation failed' },
      { status: 500 }
    );
  }
}