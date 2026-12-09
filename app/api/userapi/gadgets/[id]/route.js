import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';

const JWT_SECRET = process.env.JWT_SECRET;

// 1. UPDATE (PUT) - Edit an Gadget (Full Update)
export async function PUT(request, { params }) {
  try {
    const { id } = await params; // Ensure params is awaited
    const gadgetId = id;

    if (!JWT_SECRET) {
      return NextResponse.json({ error: 'JWT_SECRET is not defined' }, { status: 500 });
    }

    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    
    if (!gadgetId || !ObjectId.isValid(gadgetId)) {
      return NextResponse.json({ message: 'Invalid gadget ID' }, { status: 400 });
    }

    const db = await connectDB();
    const data = await request.json();

    // Fetch User details to check Role
    const user = await db.collection('usersadmin').findOne({ _id: new ObjectId(decoded.userId) });
    
    if (!user) {
        return NextResponse.json({ message: 'User not found' }, { status: 404 });
    }

    // Remove _id from data to avoid MongoDB error
    const updateData = { ...data };
    delete updateData._id;

    // Add updatedAt timestamp
    updateData.updatedAt = new Date();

    // --- GUEST LOGIC START ---
    // If Guest User edits, FORCE Unapproved and Inactive.
    // We do NOT block the edit, we just enforce the status reset.
    if (user.isGuestPost) {
        updateData.isApproved = false; // Reset approval
        updateData.isActive = false;   // Take offline
    }
    // --- GUEST LOGIC END ---

    // Check if the gadget exists and belongs to the user
    const existingGadget = await db.collection('gadgets').findOne({
      _id: new ObjectId(gadgetId),
      createdBy: decoded.userId
    });

    if (!existingGadget) {
      return NextResponse.json(
        { message: 'Gadget not found or you do not have permission to edit it' },
        { status: 404 }
      );
    }

    // Update the gadget
    const result = await db.collection('gadgets').updateOne(
      { _id: new ObjectId(gadgetId) },
      { $set: updateData }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json({ message: 'Gadget not found' }, { status: 404 });
    }

    return NextResponse.json({
      message: user.isGuestPost ? 'Gadget updated and sent for re-approval' : 'Gadget updated successfully'
    }, { status: 200 });

  } catch (error) {
    console.error('Error:', error);
    if (error.name === 'JsonWebTokenError') {
      return NextResponse.json({ message: 'Invalid token' }, { status: 401 });
    }
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}

// 2. FETCH (GET) - Single Gadget Details
export async function GET(request, { params }) {
  try {
    const { id } = await params;
    const gadgetId = id;

    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    
    if (!gadgetId || !ObjectId.isValid(gadgetId)) {
      return NextResponse.json({ message: 'Invalid gadget ID' }, { status: 400 });
    }

    const db = await connectDB();
    
    // Fetch the gadget 
    const gadget = await db.collection('gadgets').findOne({ 
      _id: new ObjectId(gadgetId),
      createdBy: decoded.userId
    });

    if (!gadget) {
      return NextResponse.json({ message: 'Gadget not found' }, { status: 404 });
    }

    // Populate Content Type if exists
    // We send back both the Title (for display) and ID (for the edit form logic)
    if (gadget.contentType && ObjectId.isValid(gadget.contentType)) {
      const contentTypeDoc = await db.collection('gadgetcategories').findOne({
        _id: new ObjectId(gadget.contentType)
      });
      
      if (contentTypeDoc) {
        gadget.contentType = contentTypeDoc.title || contentTypeDoc.name || 'N/A'; // For View Display
        gadget.contentTypeId = contentTypeDoc._id;          // For Edit Form
      }
    }

    return NextResponse.json(gadget, { status: 200 });
  } catch (error) {
    console.error('Error:', error);
    if (error.name === 'JsonWebTokenError') {
      return NextResponse.json({ message: 'Invalid token' }, { status: 401 });
    }
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}

// 3. DELETE - Remove an Gadget
export async function DELETE(request, { params }) {
  try {
    const { id } = await params;
    const gadgetId = id;

    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    
    if (!gadgetId || !ObjectId.isValid(gadgetId)) {
      return NextResponse.json({ message: 'Invalid gadget ID' }, { status: 400 });
    }

    const db = await connectDB();
    
    const result = await db.collection('gadgets').deleteOne({ 
      _id: new ObjectId(gadgetId),
      createdBy: decoded.userId
    });

    if (result.deletedCount === 0) {
      return NextResponse.json(
        { message: 'Gadget not found or you do not have permission to delete it' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: 'Gadget deleted successfully'
    }, { status: 200 });
  } catch (error) {
    console.error('Error:', error);
    if (error.name === 'JsonWebTokenError') {
      return NextResponse.json({ message: 'Invalid token' }, { status: 401 });
    }
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}

// 4. PATCH - Update Status (Toggle Active/Inactive)
export async function PATCH(request, { params }) {
  try {
    const { id } = await params;
    const gadgetId = id;

    const token = request.cookies.get('token')?.value;
    if (!token) {
      return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    
    if (!gadgetId || !ObjectId.isValid(gadgetId)) {
      return NextResponse.json({ message: 'Invalid gadget ID' }, { status: 400 });
    }

    const db = await connectDB();
    const data = await request.json();

    // Fetch User details
    const user = await db.collection('usersadmin').findOne({ _id: new ObjectId(decoded.userId) });

    const allowedUpdates = {};
    
    // LOGIC: Guest Users security check for isActive Toggle
    if ('isActive' in data) {
        // If guest tries to turn it ON (true)
        if (user.isGuestPost && data.isActive === true) {
             const currentGadget = await db.collection('gadgets').findOne({ _id: new ObjectId(gadgetId) });
             // Block if not approved
             if (!currentGadget?.isApproved) {
                 return NextResponse.json({ message: 'Waiting for Admin Approval' }, { status: 403 });
             }
        }
        // If guest turns it OFF (false), or if approved, allow the toggle
        allowedUpdates.isActive = data.isActive;
    }
    
    allowedUpdates.updatedAt = new Date();

    if (Object.keys(allowedUpdates).length === 1) { 
      // Only updatedAt was added, meaning no valid fields were sent
      return NextResponse.json({ message: 'No valid fields to update' }, { status: 400 });
    }

    const result = await db.collection('gadgets').updateOne(
      { 
        _id: new ObjectId(gadgetId),
        createdBy: decoded.userId
      },
      { $set: allowedUpdates }
    );

    if (result.matchedCount === 0) {
      return NextResponse.json(
        { message: 'Gadget not found or you do not have permission to update it' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      message: 'Gadget updated successfully'
    }, { status: 200 });
  } catch (error) {
    console.error('Error:', error);
    if (error.name === 'JsonWebTokenError') {
      return NextResponse.json({ message: 'Invalid token' }, { status: 401 });
    }
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}
