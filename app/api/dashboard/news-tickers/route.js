// app/api/dashboard/news-tickers/route.js
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { verify } from 'jsonwebtoken';
import { countries } from 'countries-list';

// Create a Set of valid country codes for faster lookup
const validCountryCodes = new Set(Object.keys(countries));
validCountryCodes.add('ALL'); // Add 'ALL' as a valid option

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

function validateCountries(countries) {
  if (!Array.isArray(countries) || countries.length === 0) {
    return {
      isValid: false,
      error: 'At least one country must be selected'
    };
  }

  if (countries.includes('ALL') && countries.length > 1) {
    return {
      isValid: false,
      error: 'When Worldwide is selected, no other countries should be selected'
    };
  }

  if (!countries.includes('ALL')) {
    const invalidCountries = countries.filter(code => !validCountryCodes.has(code));
    if (invalidCountries.length > 0) {
      return {
        isValid: false,
        error: `Invalid country codes: ${invalidCountries.join(', ')}`
      };
    }
  }

  return { isValid: true };
}

export async function GET(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    await ensureCollection(db, 'newstickers');
    
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    if (action === 'list') {
      const tickers = await db.collection('newstickers')
        .find({})
        .sort({ createdAt: -1 })
        .toArray();
      
      return NextResponse.json({ success: true, tickers });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json(
      { success: false, error: 'Database operation failed' }, 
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
    await ensureCollection(db, 'newstickers');
    
    const data = await request.json();
    const { action } = data;

    switch (action) {
      case 'create': {
        const { 
          title, 
          link, 
          description, 
          isActive,
          startDate,
          endDate,
          companyEmail,
          companyName,
          companyContact,
          tickerType,
          countries
        } = data;

        if (!title || !description || !startDate || !endDate) {
          return NextResponse.json({ 
            success: false, 
            error: 'Title, description, start date, and end date are required' 
          }, { status: 400 });
        }

        // Validate countries
        const countryValidation = validateCountries(countries);
        if (!countryValidation.isValid) {
          return NextResponse.json({ 
            success: false, 
            error: countryValidation.error 
          }, { status: 400 });
        }

        // Validate dates
        const start = new Date(startDate);
        const end = new Date(endDate);
        if (end < start) {
          return NextResponse.json({ 
            success: false, 
            error: 'End date cannot be before start date' 
          }, { status: 400 });
        }

        // Additional validation for promotional tickers
        if (tickerType === 'promotional' && (!companyEmail || !companyName)) {
          return NextResponse.json({ 
            success: false, 
            error: 'Company email and name are required for promotional tickers' 
          }, { status: 400 });
        }

        const ticker = await db.collection('newstickers').insertOne({
          title,
          link,
          description,
          isActive: isActive ?? true,
          startDate: start,
          endDate: end,
          companyEmail,
          companyName,
          companyContact,
          tickerType,
          countries,
          status: new Date() > end ? 'expired' : 'active',
          createdBy: new ObjectId(userData.userId),
          createdAt: new Date(),
          updatedAt: new Date()
        });

        return NextResponse.json(
          { 
            success: true, 
            message: 'News ticker created successfully',
            ticker: {
              _id: ticker.insertedId,
              ...data,
              createdBy: userData.userId,
              createdAt: new Date(),
              updatedAt: new Date()
            }
          }, 
          { status: 201 }
        );
      }

      case 'update': {
        const { 
          tickerId,
          title, 
          link, 
          description, 
          isActive,
          startDate,
          endDate,
          companyEmail,
          companyName,
          companyContact,
          tickerType,
          countries
        } = data;

        if (!tickerId || !title || !description || !startDate || !endDate) {
          return NextResponse.json(
            { success: false, error: 'Required fields are missing' },
            { status: 400 }
          );
        }

        // Validate countries
        const countryValidation = validateCountries(countries);
        if (!countryValidation.isValid) {
          return NextResponse.json({ 
            success: false, 
            error: countryValidation.error 
          }, { status: 400 });
        }

        // Validate dates
        const start = new Date(startDate);
        const end = new Date(endDate);
        if (end < start) {
          return NextResponse.json({ 
            success: false, 
            error: 'End date cannot be before start date' 
          }, { status: 400 });
        }

        const result = await db.collection('newstickers').findOneAndUpdate(
          { _id: new ObjectId(tickerId) },
          {
            $set: {
              title,
              link,
              description,
              isActive,
              startDate: start,
              endDate: end,
              companyEmail,
              companyName,
              companyContact,
              tickerType,
              countries,
              status: new Date() > end ? 'expired' : 'active',
              updatedAt: new Date(),
              updatedBy: new ObjectId(userData.userId)
            }
          },
          { returnDocument: 'after' }
        );

        if (!result) {
          return NextResponse.json(
            { success: false, error: 'News ticker not found' },
            { status: 404 }
          );
        }

        return NextResponse.json({
          success: true,
          message: 'News ticker updated successfully',
          ticker: result
        });
      }

      case 'updateStatus': {
        const { tickerId, isActive } = data;

        if (!tickerId || typeof isActive !== 'boolean') {
          return NextResponse.json({ success: false, error: 'Invalid ticker ID or status' }, { status: 400 });
        }

        const result = await db.collection('newstickers').findOneAndUpdate(
          { _id: new ObjectId(tickerId) },
          { 
            $set: { 
              isActive, 
              updatedAt: new Date(),
              updatedBy: new ObjectId(userData.userId)
            } 
          },
          { returnDocument: 'after' }
        );

        if (!result) {
          return NextResponse.json({ success: false, error: 'News ticker not found' }, { status: 404 });
        }

        return NextResponse.json({ 
          success: true, 
          message: 'News ticker status updated', 
          ticker: result
        });
      }

      case 'delete': {
        const { tickerId } = data;

        if (!tickerId) {
          return NextResponse.json(
            { success: false, error: 'Ticker ID is required' },
            { status: 400 }
          );
        }

        const result = await db.collection('newstickers').deleteOne({
          _id: new ObjectId(tickerId)
        });

        if (result.deletedCount === 0) {
          return NextResponse.json(
            { success: false, error: 'News ticker not found' },
            { status: 404 }
          );
        }

        return NextResponse.json({
          success: true,
          message: 'News ticker deleted successfully'
        });
      }

      default:
        return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json(
      { success: false, error: 'Database operation failed' }, 
      { status: 500 }
    );
  }
}