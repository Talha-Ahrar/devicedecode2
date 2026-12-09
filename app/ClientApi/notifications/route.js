import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET;

async function getAuth() {
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;
    if (!token) return null;
    try { return jwt.verify(token, JWT_SECRET); } catch { return null; }
}

export async function GET() {
    try {
        const decoded = await getAuth();
        if (!decoded) return NextResponse.json({ success: false }, { status: 401 });
        const db = await connectDB();

        const notifications = await db.collection('notifications').aggregate([
            { $match: { userId: new ObjectId(decoded.userId) } },
            { 
                $addFields: { 
                    senderId: { 
                        $convert: { 
                            input: "$user.id", 
                            to: "objectId", 
                            onError: null, 
                            onNull: null 
                        } 
                    } 
                } 
            },
            {
                $lookup: {
                    from: 'clientuser',
                    localField: 'senderId',
                    foreignField: '_id',
                    as: 'sender'
                }
            },
            {
                $project: {
                    _id: 1, 
                    type: 1, 
                    createdAt: 1, 
                    read: 1, 
                    contentSlug: 1, 
                    contentType: 1,
                    user: {
                        name: { $ifNull: [{ $arrayElemAt: ["$sender.name", 0] }, "$user.name", "Someone"] },
                        avatar: { $ifNull: [{ $arrayElemAt: ["$sender.avatar", 0] }, "/default-avatar.png"] }
                    }
                }
            },
            { $sort: { createdAt: -1 } },
            { $limit: 40 }
        ]).toArray();

        const unreadCount = await db.collection('notifications').countDocuments({
            userId: new ObjectId(decoded.userId),
            read: false
        });

        return NextResponse.json(
            { success: true, notifications, unreadCount },
            {
                headers: {
                    'Cache-Control': 'no-store, no-cache, must-revalidate',
                    'Pragma': 'no-cache'
                }
            }
        );
    } catch (e) {
        console.error("Aggregation error:", e);
        return NextResponse.json({ success: false }, { status: 500 });
    }
}

export async function PUT(request) {
    try {
        const { notificationId } = await request.json();
        const db = await connectDB();
        await db.collection('notifications').updateOne(
            { _id: new ObjectId(notificationId) },
            { $set: { read: true, updatedAt: new Date() } }
        );
        return NextResponse.json({ success: true });
    } catch (e) { return NextResponse.json({ success: false }, { status: 500 }); }
}

export async function PATCH() {
    try {
        const decoded = await getAuth();
        if (!decoded) return NextResponse.json({ success: false }, { status: 401 });
        const db = await connectDB();
        await db.collection('notifications').updateMany(
            { userId: new ObjectId(decoded.userId), read: false },
            { $set: { read: true, updatedAt: new Date() } }
        );
        return NextResponse.json({ success: true });
    } catch (e) { return NextResponse.json({ success: false }, { status: 500 }); }
}