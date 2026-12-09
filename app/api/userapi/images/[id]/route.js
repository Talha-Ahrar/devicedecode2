// app/api/userapi/images/[id]/file/route.js
import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { ObjectId } from 'mongodb';

// GET: Serve image file (public access with view tracking)
export async function GET(request, { params }) {
  try {
    // Await params before accessing properties
    const { id } = await params;
    
    const db = await connectDB();
    
    // Find image by ID (no auth required for file serving)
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

    // Increment view count (fire and forget)
    db.collection('images').updateOne(
      { _id: new ObjectId(id) },
      { 
        $inc: { views: 1 },
        $set: { lastViewed: new Date() }
      }
    ).catch(console.error);

    // Convert base64 back to buffer
    const imageBuffer = Buffer.from(image.base64Data, 'base64');

    // Set appropriate headers for fast serving
    const headers = {
      'Content-Type': image.mimeType,
      'Content-Length': imageBuffer.length.toString(),
      'Cache-Control': 'public, max-age=31536000, immutable', // Cache for 1 year
      'ETag': `"${image._id}"`,
      'Last-Modified': image.createdAt.toUTCString(),
      'X-Image-Title': encodeURIComponent(image.title || ''),
      'X-Image-Views': image.views.toString()
    };

    // Check if client has cached version
    const ifNoneMatch = request.headers.get('if-none-match');
    if (ifNoneMatch === `"${image._id}"`) {
      return new NextResponse(null, { status: 304, headers });
    }

    return new NextResponse(imageBuffer, { headers });

  } catch (error) {
    console.error('Error serving image file:', error);
    
    return NextResponse.json(
      { status: 'error', message: 'Failed to serve image' },
      { status: 500 }
    );
  }
}

// HEAD: Get image metadata without downloading
export async function HEAD(request, { params }) {
  try {
    // Await params before accessing properties
    const { id } = await params;
    
    const db = await connectDB();
    
    const image = await db.collection('images').findOne({
      _id: new ObjectId(id),
      isActive: true
    }, {
      projection: { base64Data: 0 } // Don't fetch image data for HEAD request
    });

    if (!image) {
      return new NextResponse(null, { status: 404 });
    }

    const headers = {
      'Content-Type': image.mimeType,
      'Content-Length': image.fileSize.toString(),
      'Cache-Control': 'public, max-age=31536000, immutable',
      'ETag': `"${image._id}"`,
      'Last-Modified': image.createdAt.toUTCString(),
      'X-Image-Title': encodeURIComponent(image.title || ''),
      'X-Image-Views': image.views.toString()
    };

    return new NextResponse(null, { headers });

  } catch (error) {
    console.error('Error getting image metadata:', error);
    return new NextResponse(null, { status: 500 });
  }
}