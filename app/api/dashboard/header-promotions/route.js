// app/api/dashboard/header-promotions/route.js
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { verify } from 'jsonwebtoken';
import nodemailer from 'nodemailer';

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'https://devicedecode.com';

// Email configuration
const createTransporter = () => {
  return nodemailer.createTransport({
    host: 'premium210.web-hosting.com',
    port: 465,
    secure: true,
    auth: {
      user: 'webmail@devicedecode.com',
      pass: process.env.EMAIL_PASSWORD
    },
    tls: { rejectUnauthorized: false }
  });
};

// Send notification email
async function sendNotificationEmail(promotion, action, customMessage = null) {
  if (!promotion.isPromotional) return;

  const transporter = createTransporter();
  const logoUrl = `${BASE_URL}/3.png`;
  
  const actionText = {
    created: 'New Promotion Created',
    updated: 'Promotion Updated',
    activated: 'Promotion Activated',
    deactivated: 'Promotion Deactivated'
  }[action] || 'Promotion Notification';

  const htmlTemplate = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        @import url('https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap');
        body { font-family: 'Poppins', Arial, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background: #f5f7fa; }
        .container { max-width: 650px; margin: 20px auto; background: #fff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.1); }
        .header { background: linear-gradient(135deg, #1e3a8a, #3b82f6); padding: 25px; text-align: center; }
        .header img { max-height: 50px; margin-bottom: 10px; }
        .header h1 { color: white; font-size: 24px; margin: 0; text-shadow: 1px 1px 3px rgba(0,0,0,0.2); }
        .body { padding: 30px; }
        .promo-image { width: 100%; border-radius: 8px; margin: 20px 0; }
        .info-row { margin: 15px 0; padding: 12px; background: #f8fafc; border-radius: 6px; border-left: 4px solid #3b82f6; }
        .info-label { font-weight: 600; color: #334155; font-size: 13px; }
        .info-value { color: #475569; margin-top: 5px; font-size: 14px; }
        .message-box { background: #fef3c7; border: 1px solid #fbbf24; padding: 15px; border-radius: 8px; margin: 20px 0; }
        .footer { background: #f0f4f8; padding: 20px; text-align: center; font-size: 12px; color: #64748b; }
        .badge { display: inline-block; padding: 5px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; }
        .badge-active { background: #dcfce7; color: #16a34a; }
        .badge-inactive { background: #fee2e2; color: #dc2626; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <img src="${logoUrl}" alt="Device Decode">
          <h1>${actionText}</h1>
        </div>
        <div class="body">
          <h2 style="color: #1e40af; margin-top: 0;">${promotion.title}</h2>
          
          ${promotion.imageBase64Desktop ? `<img src="${promotion.imageBase64Desktop}" alt="Promotion" class="promo-image">` : ''}
          
          <div class="info-row">
            <div class="info-label">Description</div>
            <div class="info-value">${promotion.description}</div>
          </div>
          
          <div class="info-row">
            <div class="info-label">Link</div>
            <div class="info-value"><a href="${promotion.link}" style="color: #3b82f6;">${promotion.link}</a></div>
          </div>
          
          <div class="info-row">
            <div class="info-label">Duration</div>
            <div class="info-value">
              ${new Date(promotion.startDate).toLocaleDateString()} - ${new Date(promotion.endDate).toLocaleDateString()}
            </div>
          </div>
          
          <div class="info-row">
            <div class="info-label">Status</div>
            <div class="info-value">
              <span class="badge ${promotion.isActive ? 'badge-active' : 'badge-inactive'}">
                ${promotion.isActive ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
          
          <div class="info-row">
            <div class="info-label">Target Countries</div>
            <div class="info-value">${promotion.targetCountries.join(', ')}</div>
          </div>
          
          ${promotion.companyName ? `
            <div class="info-row">
              <div class="info-label">Company</div>
              <div class="info-value">${promotion.companyName}</div>
            </div>
          ` : ''}
          
          ${customMessage ? `
            <div class="message-box">
              <strong>Custom Message:</strong><br>
              ${customMessage}
            </div>
          ` : ''}
        </div>
        <div class="footer">
          <p>© ${new Date().getFullYear()} Device Decode. All rights reserved.</p>
          <p>This is an automated notification from the Device Decode promotion system.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  const mailOptions = {
    from: { name: 'Device Decode', address: 'webmail@devicedecode.com' },
    to: promotion.companyEmail || 'betapixstudio@gmail.com',
    subject: `${actionText}: ${promotion.title}`,
    html: htmlTemplate
  };

  try {
    await transporter.sendMail(mailOptions);
  } catch (error) {
    console.error('Email send error:', error);
  }
}

// Verify JWT token
async function verifyToken(request) {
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

export async function GET(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    await ensureCollection(db, 'headerpromotions');
    
    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    if (action === 'list') {
      const promotions = await db.collection('headerpromotions')
        .find({})
        .sort({ createdAt: -1 })
        .toArray();
      
      return NextResponse.json({ success: true, promotions });
    }

    return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
  } catch (error) {
    console.error('GET error:', error);
    return NextResponse.json({ success: false, error: 'Database operation failed' }, { status: 500 });
  }
}

export async function POST(request) {
  try {
    const userData = await verifyToken(request);
    if (!userData) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const db = await connectDB();
    await ensureCollection(db, 'headerpromotions');
    
    const data = await request.json();
    const { action } = data;

    switch (action) {
      case 'create': {
        const { 
          title, description, link, 
          imageBase64Mobile, imageBase64Desktop, 
          startDate, endDate, isActive, isPromotional, 
          companyName, companyEmail, targetCountries, customMessage 
        } = data;

        if (!title || !description || !link || !imageBase64Mobile || !imageBase64Desktop || !startDate || !endDate) {
          return NextResponse.json({ success: false, error: 'All required fields must be provided' }, { status: 400 });
        }

        if (isPromotional && !companyEmail) {
          return NextResponse.json({ success: false, error: 'Company email is required for promotional items' }, { status: 400 });
        }

        const promotion = {
          title,
          description,
          link,
          imageBase64Mobile,
          imageBase64Desktop,
          startDate: new Date(startDate),
          endDate: new Date(endDate),
          isActive: isActive ?? true,
          isPromotional: isPromotional ?? false,
          companyName: companyName || null,
          companyEmail: companyEmail || null,
          targetCountries: targetCountries || [],
          createdBy: new ObjectId(userData.userId),
          createdAt: new Date(),
          updatedAt: new Date()
        };

        const result = await db.collection('headerpromotions').insertOne(promotion);
        promotion._id = result.insertedId;

        // Send email notification
        if (isPromotional) {
          await sendNotificationEmail(promotion, 'created', customMessage);
        }

        return NextResponse.json({ success: true, message: 'Promotion created successfully', promotion }, { status: 201 });
      }

      case 'update': {
        const { 
          promotionId, title, description, link, 
          imageBase64Mobile, imageBase64Desktop, 
          startDate, endDate, isActive, isPromotional, 
          companyName, companyEmail, targetCountries, customMessage 
        } = data;

        if (!promotionId) {
          return NextResponse.json({ success: false, error: 'Promotion ID is required' }, { status: 400 });
        }

        if (isPromotional && !companyEmail) {
          return NextResponse.json({ success: false, error: 'Company email is required for promotional items' }, { status: 400 });
        }

        const updateData = {
          title,
          description,
          link,
          startDate: new Date(startDate),
          endDate: new Date(endDate),
          isActive,
          isPromotional,
          companyName,
          companyEmail,
          targetCountries,
          updatedAt: new Date(),
          updatedBy: new ObjectId(userData.userId)
        };

        // Only update images if provided
        if (imageBase64Mobile) updateData.imageBase64Mobile = imageBase64Mobile;
        if (imageBase64Desktop) updateData.imageBase64Desktop = imageBase64Desktop;

        const result = await db.collection('headerpromotions').findOneAndUpdate(
          { _id: new ObjectId(promotionId) },
          { $set: updateData },
          { returnDocument: 'after' }
        );

        if (!result) {
          return NextResponse.json({ success: false, error: 'Promotion not found' }, { status: 404 });
        }

        // Send email notification
        if (isPromotional) {
          await sendNotificationEmail(result, 'updated', customMessage);
        }

        return NextResponse.json({ success: true, message: 'Promotion updated successfully', promotion: result });
      }

      case 'updateStatus': {
        const { promotionId, isActive, customMessage } = data;

        if (!promotionId || typeof isActive !== 'boolean') {
          return NextResponse.json({ success: false, error: 'Invalid promotion ID or status' }, { status: 400 });
        }

        const result = await db.collection('headerpromotions').findOneAndUpdate(
          { _id: new ObjectId(promotionId) },
          { $set: { isActive, updatedAt: new Date(), updatedBy: new ObjectId(userData.userId) } },
          { returnDocument: 'after' }
        );

        if (!result) {
          return NextResponse.json({ success: false, error: 'Promotion not found' }, { status: 404 });
        }

        // Send email notification
        if (result.isPromotional) {
          await sendNotificationEmail(result, isActive ? 'activated' : 'deactivated', customMessage);
        }

        return NextResponse.json({ success: true, message: 'Status updated successfully', promotion: result });
      }

      case 'delete': {
        const { promotionId } = data;

        if (!promotionId) {
          return NextResponse.json({ success: false, error: 'Promotion ID is required' }, { status: 400 });
        }

        const result = await db.collection('headerpromotions').deleteOne({ _id: new ObjectId(promotionId) });

        if (result.deletedCount === 0) {
          return NextResponse.json({ success: false, error: 'Promotion not found' }, { status: 404 });
        }

        return NextResponse.json({ success: true, message: 'Promotion deleted successfully' });
      }

      case 'bulkDelete': {
        const { promotionIds } = data;

        if (!promotionIds || !Array.isArray(promotionIds)) {
          return NextResponse.json({ success: false, error: 'Invalid promotion IDs' }, { status: 400 });
        }

        const result = await db.collection('headerpromotions').deleteMany({
          _id: { $in: promotionIds.map(id => new ObjectId(id)) }
        });

        return NextResponse.json({ success: true, message: `${result.deletedCount} promotions deleted` });
      }

      default:
        return NextResponse.json({ success: false, error: 'Invalid action' }, { status: 400 });
    }
  } catch (error) {
    console.error('POST error:', error);
    return NextResponse.json({ success: false, error: 'Database operation failed' }, { status: 500 });
  }
}