import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

export async function GET(request, { params }) {
  try {
    // 1. Await params explicitly (Fix for Next.js 15)
    const { id } = await params;

    // 2. Validate ID format to prevent crashes
    if (!id || !ObjectId.isValid(id)) {
      return NextResponse.json(
        { status: 'error', message: 'Invalid Image ID' },
        { status: 400 }
      );
    }

    const db = await connectDB();
    
    // 3. Use the extracted 'id' variable
    const image = await db.collection('images').findOne({
      _id: new ObjectId(id),
      isActive: true
    });

    if (!image) {
      return NextResponse.json(
        { status: 'error', message: 'Image not found' },
        { status: 404 }
      );
    }

    // Increment view count
    db.collection('images').updateOne(
      { _id: new ObjectId(id) },
      { 
        $inc: { views: 1 },
        $set: { lastViewed: new Date() }
      }
    ).catch(console.error);

    const imageBuffer = Buffer.from(image.base64Data, 'base64');

    const headers = {
      'Content-Type': image.mimeType,
      'Content-Length': imageBuffer.length.toString(),
      'Cache-Control': 'public, max-age=31536000, immutable',
      'ETag': `"${image._id}"`,
      'Last-Modified': image.createdAt.toUTCString(),
      'X-Image-Title': encodeURIComponent(image.title || ''),
      'X-Image-Views': image.views.toString()
    };

    const ifNoneMatch = request.headers.get('if-none-match');
    if (ifNoneMatch === `"${image._id}"`) {
      return new NextResponse(null, { status: 304, headers });
    }

    return new NextResponse(imageBuffer, { headers });

  } catch (error) {
    console.error('Error serving image file:', error);
    return NextResponse.json(
      { status: 'error', message: 'Internal server error' },
      { status: 500 }
    );
  }
}