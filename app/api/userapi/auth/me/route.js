import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';

const JWT_SECRET = process.env.JWT_SECRET;

export async function GET(request) {
  try {
    // 1. Verify Token
    const token = request.cookies.get('token')?.value;
    if (!token) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 });

    const decoded = jwt.verify(token, JWT_SECRET);
    const db = await connectDB();

    // 2. Get User from DB
    const user = await db.collection('usersadmin').findOne({ _id: new ObjectId(decoded.userId) });
    if (!user) return NextResponse.json({ message: 'User not found' }, { status: 404 });

    // 3. Real-time Quota Calculation (Same logic as Login)
    let finalQuota = {};

    if (user.isGuestPost) {
       const userIdStr = user._id.toString();
       
       // Count documents in real-time
       const [articleCount, newsCount, gadgetCount] = await Promise.all([
        db.collection('articles').countDocuments({ createdBy: userIdStr }),
        db.collection('news').countDocuments({ createdBy: userIdStr }),
        db.collection('gadgets').countDocuments({ createdBy: userIdStr })
      ]);

      finalQuota = {
        articles: { allowed: user.articleQuota?.articles?.allowed || 0, used: articleCount },
        news: { allowed: user.articleQuota?.news?.allowed || 0, used: newsCount },
        gadget: { allowed: user.articleQuota?.gadget?.allowed || 0, used: gadgetCount }
      };
    }

    // 4. Return Fresh Data
    const userData = {
      userId: user._id.toString(),
      username: user.username,
      FullName: user.FullName,
      email: user.email,
      routes: user.routes,
      createdAt: user.createdAt,
      lastModified: user.lastModified,
      isGuestPost: user.isGuestPost || false,
      articleQuota: user.isGuestPost ? finalQuota : null
    };

    return NextResponse.json(userData, { status: 200 });

  } catch (error) {
    console.error('Auth Me Error:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}