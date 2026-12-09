import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';
import { cookies } from 'next/headers'; // Use Next.js native cookie helper
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET;

const errorResponse = (message, status = 500) => {
  return NextResponse.json(
    { success: false, message },
    { status }
  );
};

export async function POST(request, context) { // Changed signature to include context
  try {
    // FIX 1: Unwrapping params (Next.js 15 requirement)
    const params = await context.params;
    const { commentId } = params;

    // FIX 2: Better way to get token in Next.js
    const cookieStore = await cookies();
    const token = cookieStore.get('token')?.value;

    if (!token) {
      return errorResponse('Authentication required', 401);
    }

    let userId;
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      userId = decoded.userId;
    } catch (error) {
      return errorResponse('Invalid token', 401);
    }

    if (!commentId) {
      return errorResponse('Comment ID is required', 400);
    }

    const db = await connectDB();

    // Find the comment
    const comment = await db.collection('comments').findOne({
      _id: new ObjectId(commentId)
    });

    if (!comment) {
      return errorResponse('Comment not found', 404);
    }

    // Toggle Like Logic
    const existingLike = await db.collection('commentLikes').findOne({
      commentId: new ObjectId(commentId),
      userId: new ObjectId(userId)
    });

    let isLiked;
    if (existingLike) {
      await db.collection('commentLikes').deleteOne({ _id: existingLike._id });
      isLiked = false;
    } else {
      await db.collection('commentLikes').insertOne({
        commentId: new ObjectId(commentId),
        userId: new ObjectId(userId),
        createdAt: new Date()
      });
      isLiked = true;

      // Notification Logic
      if (comment.userId.toString() !== userId) {
        await db.collection('notifications').insertOne({
          userId: comment.userId,
          type: 'commentlike',
          commentId: new ObjectId(commentId),
          contentSlug: comment.slug,
          contentType: comment.contentType || 'default',
          createdAt: new Date(),
          read: false,
          user: { id: userId }
        });
      }
    }

    // Get updated like count
    const likesCount = await db.collection('commentLikes').countDocuments({
      commentId: new ObjectId(commentId)
    });

    return NextResponse.json({ 
      success: true, 
      likesCount, 
      isLiked 
    });

  } catch (error) {
    console.error('Error handling comment like:', error);
    return errorResponse('Failed to process like action', 500);
  }
}