import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import sharp from 'sharp';

export async function GET(request, { params }) {
  try {
    const { slug } = params;
    if (!slug) return new NextResponse('Slug required', { status: 400 });

    const db = await connectDB();
    const news = await db.collection('news').findOne(
      { slug },
      { projection: { headerImage: 1, image: 1 } }
    );

    const imageField = news?.headerImage || news?.image;

    if (!imageField) {
      return new NextResponse('Image not found', { status: 404 });
    }

    let imageBuffer;

    // 1. Handle HTTP Links (Proxy them)
    if (imageField.startsWith('http')) {
      const res = await fetch(imageField);
      if (!res.ok) throw new Error('Failed to fetch external image');
      imageBuffer = Buffer.from(await res.arrayBuffer());
    }
    // 2. Handle Base64 (from DB)
    else if (imageField.startsWith('data:image/')) {
      const base64Data = imageField.split(';base64,').pop();
      imageBuffer = Buffer.from(base64Data, 'base64');
    } else {
      return new NextResponse('Invalid format', { status: 400 });
    }

    // 3. Optimize with Sharp (Convert to JPEG for OG Tags)
    const finalImage = await sharp(imageBuffer)
      .resize(1200, 630, { fit: 'cover', position: 'center' })
      .jpeg({ quality: 80, mozjpeg: true })
      .toBuffer();

    return new NextResponse(finalImage, {
      status: 200,
      headers: {
        'Content-Type': 'image/jpeg',
        'Content-Length': finalImage.length.toString(),
        'Cache-Control': 'public, max-age=3600, s-maxage=31536000',
      },
    });

  } catch (err) {
    console.error('News Image API Error:', err);
    return new NextResponse('Internal Server Error', { status: 500 });
  }
}