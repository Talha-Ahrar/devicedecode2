import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { verify } from 'jsonwebtoken';

// Verify JWT token for admin routes
async function verifyAdminToken(request) {
  const token = request.cookies.get('token')?.value;
  if (!token) return null;
  
  try {
    const decoded = verify(token, process.env.JWT_SECRET);
    return { userId: decoded.userId, email: decoded.email };
  } catch (error) {
    return null;
  }
}

// Ensure collection exists
async function ensureCollection(db, collectionName) {
  const collections = await db.listCollections().toArray();
  if (!collections.some(col => col.name === collectionName)) {
    await db.createCollection(collectionName);
  }
}

// Add status history entry
async function addStatusHistory(db, proofId, status, changedBy, notes = '') {
  await db.collection('reviewproofs').updateOne(
    { _id: new ObjectId(proofId) },
    {
      $push: {
        statusHistory: {
          status,
          changedAt: new Date(),
          changedBy: changedBy || 'System',
          notes
        }
      }
    }
  );
}

// Generate unique referral code
async function generateUniqueReferralCode(db) {
  let code;
  let exists = true;
  
  while (exists) {
    code = 'REF' + Math.random().toString(36).substring(2, 8).toUpperCase();
    const existing = await db.collection('reviewproofs').findOne({ referralCode: code });
    exists = !!existing;
  }
  
  return code;
}

// GET - Fetch proofs, stats, winners, or history
export async function GET(request) {
  try {
    const db = await connectDB();
    await ensureCollection(db, 'reviewproofs');
    
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    // Public action - Get winners (no auth required)
    if (action === 'winners') {
      const winners = await db.collection('reviewproofs')
        .find({ isWinner: true })
        .sort({ winnerAnnouncedAt: -1 })
        .limit(20)
        .project({ name: 1, winnerAnnouncedAt: 1, mobileModel: 1 }) 
        .toArray();
      
      return NextResponse.json({ success: true, winners });
    }

    // All other actions require admin auth
    const userData = await verifyAdminToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const status = searchParams.get('status');

    if (action === 'list') {
      let query = {};
      
      // Filter by date range
      if (startDate && endDate) {
        query.submittedAt = {
          $gte: new Date(startDate),
          $lte: new Date(endDate)
        };
      }
      
      // Filter by status
      if (status && status !== 'all') {
        if (status === 'pending') {
          query.isWinner = { $exists: false };
        } else if (status === 'winner') {
          query.isWinner = true;
        } else if (status === 'notWinner') {
          query.isWinner = false;
        }
      }

      const proofs = await db.collection('reviewproofs')
        .find(query)
        .sort({ submittedAt: -1 })
        .toArray();
      
      return NextResponse.json({ success: true, proofs });
    }

    if (action === 'stats') {
      const totalProofs = await db.collection('reviewproofs').countDocuments();
      const pendingProofs = await db.collection('reviewproofs').countDocuments({ isWinner: { $exists: false } });
      const winners = await db.collection('reviewproofs').countDocuments({ isWinner: true });
      
      return NextResponse.json({ 
        success: true, 
        stats: { totalProofs, pendingProofs, winners }
      });
    }

    if (action === 'history') {
      const proofId = searchParams.get('proofId');
      if (!proofId) {
        return NextResponse.json({ success: false, error: 'Proof ID required' }, { status: 400 });
      }

      const proof = await db.collection('reviewproofs').findOne({ _id: new ObjectId(proofId) });
      
      if (!proof) {
        return NextResponse.json({ success: false, error: 'Proof not found' }, { status: 404 });
      }

      return NextResponse.json({ 
        success: true, 
        history: proof.statusHistory || [] 
      });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json({ success: false, error: 'Database operation failed' }, { status: 500 });
  }
}

// POST - Submit proof or manage proofs
export async function POST(request) {
  try {
    const db = await connectDB();
    await ensureCollection(db, 'reviewproofs');
    
    const data = await request.json();
    const { action } = data;

    // Public action - Submit proof
    if (action === 'submit') {
      const { name, email, phone, address, referralCode, mobileModel } = data;

      // Updated validation check (removed screenshotBase64)
      if (!name || !email || !phone || !address || !mobileModel) {
        return NextResponse.json({ 
          success: false, 
          error: 'All fields are required, including Mobile Model' 
        }, { status: 400 });
      }

      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(email)) {
        return NextResponse.json({ success: false, error: 'Invalid email format' }, { status: 400 });
      }

      // Validate name length
      if (name.trim().length < 3) {
        return NextResponse.json({ success: false, error: 'Name must be at least 3 characters' }, { status: 400 });
      }

      // Validate phone number
      const phoneRegex = /^[0-9]{10,15}$/;
      const cleanPhone = phone.replace(/[\s\-\(\)]/g, '');
      if (!phoneRegex.test(cleanPhone)) {
        return NextResponse.json({ success: false, error: 'Invalid phone number format' }, { status: 400 });
      }

      // Validate address length
      if (address.trim().length < 10) {
        return NextResponse.json({ success: false, error: 'Please provide a complete address' }, { status: 400 });
      }

      // Check for duplicate submission (same email within 24 hours)
      const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const existingProof = await db.collection('reviewproofs').findOne({
        email: email.toLowerCase(),
        submittedAt: { $gte: oneDayAgo }
      });

      if (existingProof) {
        return NextResponse.json({ 
          success: false, 
          error: 'You have already submitted an entry in the last 24 hours' 
        }, { status: 400 });
      }

      // Generate unique referral code for this user
      const userReferralCode = await generateUniqueReferralCode(db);

      const proof = {
        name: name.trim(),
        email: email.toLowerCase(),
        phone: cleanPhone,
        address: address.trim(),
        mobileModel: mobileModel.trim(),
        referralCode: userReferralCode,
        usedReferralCode: referralCode ? referralCode.toUpperCase() : null,
        bonusEntries: 0,
        submittedAt: new Date(),
        isWinner: undefined,
        winnerAnnouncedAt: null,
        notes: '',
        statusHistory: [
          {
            status: 'submitted',
            changedAt: new Date(),
            changedBy: 'User',
            notes: 'Initial submission'
          }
        ]
      };

      // If user used a referral code, validate it and give bonus entries
      if (referralCode) {
        const referrer = await db.collection('reviewproofs').findOne({ 
          referralCode: referralCode.toUpperCase() 
        });
        
        if (referrer) {
          // Give bonus entries to both
          proof.bonusEntries = 2;
          
          // Update referrer's bonus entries
          await db.collection('reviewproofs').updateOne(
            { _id: referrer._id },
            { $inc: { bonusEntries: 2 } }
          );
        }
      }

      const result = await db.collection('reviewproofs').insertOne(proof);
      proof._id = result.insertedId;

      return NextResponse.json({ 
        success: true, 
        message: 'Entry submitted successfully', 
        userReferralCode: userReferralCode,
        proof 
      }, { status: 201 });
    }

    // Admin actions - Require authentication
    const userData = await verifyAdminToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    switch (action) {
      case 'markWinner': {
        const { proofId, isWinner, notes } = data;

        if (!proofId || typeof isWinner !== 'boolean') {
          return NextResponse.json({ success: false, error: 'Invalid data' }, { status: 400 });
        }

        const updateData = {
          isWinner,
          winnerAnnouncedAt: isWinner ? new Date() : null,
          notes: notes || '',
          reviewedBy: new ObjectId(userData.userId),
          reviewedAt: new Date()
        };

        // Add status history
        await addStatusHistory(
          db, 
          proofId, 
          isWinner ? 'winner' : 'notWinner', 
          userData.email,
          notes
        );

        const result = await db.collection('reviewproofs').findOneAndUpdate(
          { _id: new ObjectId(proofId) },
          { $set: updateData },
          { returnDocument: 'after' }
        );

        if (!result) {
          return NextResponse.json({ success: false, error: 'Entry not found' }, { status: 404 });
        }

        return NextResponse.json({ 
          success: true, 
          message: isWinner ? 'Marked as winner' : 'Marked as not winner', 
          proof: result 
        });
      }

      case 'bulkMarkWinners': {
        const { proofIds, isWinner } = data;

        if (!proofIds || !Array.isArray(proofIds) || typeof isWinner !== 'boolean') {
          return NextResponse.json({ success: false, error: 'Invalid data' }, { status: 400 });
        }

        const updateData = {
          isWinner,
          winnerAnnouncedAt: isWinner ? new Date() : null,
          reviewedBy: new ObjectId(userData.userId),
          reviewedAt: new Date()
        };

        // Add status history for each proof
        for (const proofId of proofIds) {
          await addStatusHistory(
            db, 
            proofId, 
            isWinner ? 'winner' : 'notWinner', 
            userData.email,
            'Bulk update'
          );
        }

        const result = await db.collection('reviewproofs').updateMany(
          { _id: { $in: proofIds.map(id => new ObjectId(id)) } },
          { $set: updateData }
        );

        return NextResponse.json({ 
          success: true, 
          message: `${result.modifiedCount} entries updated`,
          modifiedCount: result.modifiedCount
        });
      }

      case 'updateNotes': {
        const { proofId, notes } = data;

        if (!proofId) {
          return NextResponse.json({ success: false, error: 'Entry ID required' }, { status: 400 });
        }

        const result = await db.collection('reviewproofs').findOneAndUpdate(
          { _id: new ObjectId(proofId) },
          { $set: { notes: notes || '' } },
          { returnDocument: 'after' }
        );

        if (!result) {
          return NextResponse.json({ success: false, error: 'Entry not found' }, { status: 404 });
        }

        return NextResponse.json({ success: true, message: 'Notes updated', proof: result });
      }

      case 'delete': {
        const { proofId } = data;

        if (!proofId) {
          return NextResponse.json({ success: false, error: 'Entry ID required' }, { status: 400 });
        }

        const result = await db.collection('reviewproofs').deleteOne({ 
          _id: new ObjectId(proofId) 
        });

        if (result.deletedCount === 0) {
          return NextResponse.json({ success: false, error: 'Entry not found' }, { status: 404 });
        }

        return NextResponse.json({ success: true, message: 'Entry deleted' });
      }

      case 'bulkDelete': {
        const { proofIds } = data;

        if (!proofIds || !Array.isArray(proofIds)) {
          return NextResponse.json({ success: false, error: 'Invalid entry IDs' }, { status: 400 });
        }

        const result = await db.collection('reviewproofs').deleteMany({
          _id: { $in: proofIds.map(id => new ObjectId(id)) }
        });

        return NextResponse.json({ 
          success: true, 
          message: `${result.deletedCount} entries deleted` 
        });
      }

      default:
        return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({ success: false, error: 'Operation failed' }, { status: 500 });
  }
}