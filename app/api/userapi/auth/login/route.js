import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { compare } from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { reserveLoginAttempt } from '@/lib/loginAttempts';

const JWT_SECRET = process.env.JWT_SECRET;

async function generateToken(user) {
  if (!JWT_SECRET) {
    throw new Error('JWT_SECRET is not defined in environment variables');
  }
  return jwt.sign(
    { userId: user._id.toString(), username: user.username },
    JWT_SECRET,
    { expiresIn: '1d' }
  );
}

export async function POST(request) {
  try {
    const { username, password } = await request.json();

    // 1. Basic Validation
    if (typeof username !== 'string' || !username.trim() || username.length > 254 ||
        typeof password !== 'string' || !password || password.length > 1024) {
        return NextResponse.json({ message: 'Username and password are required' }, { status: 400 });
    }

    const db = await connectDB();
    const attempt = await reserveLoginAttempt(db, 'user', username);
    if (!attempt.allowed) {
      return NextResponse.json(
        { message: 'Too many login attempts. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(attempt.retryAfter) } }
      );
    }
    
    // 2. Get User (Case insensitive search can be safer, but exact match is standard)
    const user = await db.collection('usersadmin').findOne({ username });

    // Debugging Log (Server side only)
    if (!user) {
        console.log(`Login failed: User '${username}' not found.`);
        return NextResponse.json({ message: 'Invalid credentials' }, { status: 401 });
    }

    // 3. Verify Password
    const isPasswordValid = await compare(password, user.password);
    if (!isPasswordValid) {
        console.log(`Login failed: Invalid password for '${username}'.`);
        return NextResponse.json({ message: 'Invalid credentials' }, { status: 401 });
    }

    // 4. Check Active Status
    if (!user.isActive) {
      return NextResponse.json(
        { message: 'Your account is inactive. Please contact our admin.' },
        { status: 403 }
      );
    }

    await attempt.clear();

    // 5. Real-time Quota Calculation for Guest Users
    let finalQuota = null; // Default to null if not guest

    if (user.isGuestPost) {
      const userIdStr = user._id.toString();

      // Parallel execution for speed
      const [articleCount, newsCount, gadgetCount] = await Promise.all([
        db.collection('articles').countDocuments({ createdBy: userIdStr }),
        db.collection('news').countDocuments({ createdBy: userIdStr }),
        db.collection('gadgets').countDocuments({ createdBy: userIdStr })
      ]);

      // Safe Access with Fallbacks (Handles missing articleQuota object)
      const limits = user.articleQuota || {};
      
      finalQuota = {
        articles: {
          allowed: parseInt(limits.articles?.allowed) || 0,
          used: articleCount
        },
        news: {
          allowed: parseInt(limits.news?.allowed) || 0,
          used: newsCount
        },
        gadget: {
          allowed: parseInt(limits.gadget?.allowed) || 0,
          used: gadgetCount
        }
      };
    }

    // 6. Generate Token
    const token = await generateToken(user);

    // 7. Prepare Response Data
    const userData = {
      userId: user._id.toString(),
      username: user.username,
      FullName: user.FullName,
      email: user.email,
      routes: user.routes || [],
      createdAt: user.createdAt,
      lastModified: user.lastModified,
      isGuestPost: user.isGuestPost || false,
      // Use the calculated live quota
      articleQuota: user.isGuestPost ? finalQuota : null
    };

    // 8. Send Response (Put data in BODY, safer than headers)
    const response = NextResponse.json({ 
        message: 'Login successful', 
        user: userData 
    }, { status: 200 });

    // Set Cookie
    response.cookies.set('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 86400, // 1 day
      path: '/',
    });

    // Keep Header for backward compatibility if your frontend uses it
    response.headers.set('X-User-Data', JSON.stringify(userData));

    return response;

  } catch (error) {
    console.error('Login API Error:', error);
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 });
  }
}