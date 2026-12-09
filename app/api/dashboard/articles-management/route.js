import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { verify } from 'jsonwebtoken';

async function verifyToken(req) {
  const token = req.cookies.get('token')?.value;
  if (!token) return null;
  try {
    return verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

export async function GET(req) {
  try {
    const admin = await verifyToken(req);
    if (!admin) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id'); // Check if fetching a single full article
    const db = await connectDB();

    // 1. FETCH SINGLE ARTICLE (Used for Edit, Preview, and Detailed Remarks view)
    if (id) {
      const article = await db.collection('articles').findOne({ _id: new ObjectId(id) });
      if (!article) return NextResponse.json({ success: false, error: 'Not found' }, { status: 404 });
      return NextResponse.json({ success: true, article });
    }

    // 2. LIST FETCH WITH FILTERS (Optimized for speed)
    const page = parseInt(searchParams.get('page')) || 1;
    const limit = parseInt(searchParams.get('limit')) || 20;
    const skip = (page - 1) * limit;

    const search = searchParams.get('search') || '';
    const status = searchParams.get('status') || 'all';
    const approval = searchParams.get('approval') || 'all';
    const userType = searchParams.get('userType') || 'all';

    const pipeline = [
      // CONVERSION: Ensure createdBy is treated as ObjectId for the join
      { $addFields: { createdByObjectId: { $toObjectId: "$createdBy" } } },

      // JOIN: Get Author details from usersadmin collection
      {
        $lookup: {
          from: 'usersadmin',
          localField: 'createdByObjectId',
          foreignField: '_id',
          as: 'creator'
        }
      },
      { $unwind: { path: '$creator', preserveNullAndEmptyArrays: true } },

      // MATCH: Search Title or Slug
      {
        $match: {
          $or: [
            { title: { $regex: search, $options: 'i' } },
            { slug: { $regex: search, $options: 'i' } }
          ]
        }
      },

      // FILTERS: Visibility Status
      ...(status !== 'all' ? [{ $match: { isActive: status === 'active' } }] : []),

      // FILTERS: Approval Status
      ...(approval !== 'all' ? [{ $match: { approvalStatus: approval } }] : []),

      // FILTERS: Guest Post vs Staff Post
      ...(userType === 'guest' ? [{ $match: { 'creator.isGuestPost': true } }] : []),
      ...(userType === 'admin' ? [{ $match: { 'creator.isGuestPost': { $ne: true } } }] : []),

      // FACET: Handle Pagination and Data Projection simultaneously
      {
        $facet: {
          metadata: [{ $count: 'total' }],
          data: [
            { $sort: { updatedAt: -1 } }, // Show recently modified first
            { $skip: skip },
            { $limit: limit },
            {
              $project: {
                _id: 1,
                title: 1,
                slug: 1,
                // OPTIMIZATION: Return empty strings for list view to keep payload small
                content: { $literal: "" },
                headerImage: { $literal: "" },
                tags: 1,
                isActive: 1,
                isApproved: 1,
                approvalStatus: 1,
                views: 1,
                createdAt: 1, // Creation Date
                updatedAt: 1, // Modification Date
                authorName: '$creator.FullName',
                isGuest: '$creator.isGuestPost', // Flag for Frontend UI
                remarksCount: { $size: { $ifNull: ['$remarks', []] } }
              }
            }
          ]
        }
      }
    ];

    const result = await db.collection('articles').aggregate(pipeline).toArray();
    const articles = result[0].data;
    const total = result[0].metadata[0]?.total || 0;

    return NextResponse.json({
      success: true,
      articles,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) }
    });

  } catch (err) {
    console.error("GET Articles Error:", err);
    return NextResponse.json({ success: false, error: 'Server Error' }, { status: 500 });
  }
}

export async function PUT(req) {
  try {
    const admin = await verifyToken(req);
    if (!admin) return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });

    const body = await req.json();
    const { action, id } = body;
    const db = await connectDB();

    // ACTION: Full Update from Editor
    if (action === 'update_full_article') {
      const { title, content, seoTitle, metaDescription, tags, headerImage, contentType } = body;
      await db.collection('articles').updateOne(
        { _id: new ObjectId(id) },
        {
          $set: {
            title,
            content,
            seoTitle,
            metaDescription,
            tags,
            headerImage,
            contentType,
            updatedAt: new Date() // Updates Modification Date
          }
        }
      );
    }
    // ACTION: Quick Toggle Visibility
    else if (action === 'toggle_status') {
      await db.collection('articles').updateOne(
        { _id: new ObjectId(id) },
        { $set: { isActive: body.isActive, updatedAt: new Date() } }
      );
    }
    // ACTION: Update Editorial Approval
    else if (action === 'update_approval') {
      await db.collection('articles').updateOne(
        { _id: new ObjectId(id) },
        {
          $set: {
            isApproved: body.isApproved,
            approvalStatus: body.approvalStatus,
            updatedAt: new Date()
          }
        }
      );
    }
    // ACTION: Add Editorial Remark
    else if (action === 'add_remark') {
      await db.collection('articles').updateOne(
        { _id: new ObjectId(id) },
        {
          $push: {
            remarks: {
              text: body.remark,
              adminId: admin.userId,
              date: new Date()
            }
          },
          $set: { updatedAt: new Date() }
        }
      );
    }
    // ACTION: Delete specific remark
    else if (action === 'delete_remark') {
      const { remarkDate } = body;
      await db.collection('articles').updateOne(
        { _id: new ObjectId(id) },
        {
          $pull: {
            remarks: { date: new Date(remarkDate) }
          }
        }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("PUT Articles Error:", err);
    return NextResponse.json({ success: false, error: 'Update failed' }, { status: 500 });
  }
}