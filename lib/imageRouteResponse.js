import { NextResponse } from 'next/server';

const noindexHeaders = { 'X-Robots-Tag': 'noindex, nofollow, noimageindex' };

export function createImageResponse(imageString) {
  if (!imageString) {
    return new NextResponse('Image not found', { status: 404, headers: noindexHeaders });
  }

  if (imageString.startsWith('http')) {
    const response = NextResponse.redirect(imageString, 301);
    response.headers.set('X-Robots-Tag', noindexHeaders['X-Robots-Tag']);
    response.headers.set('Cache-Control', 'public, max-age=86400, s-maxage=31536000, stale-while-revalidate=604800');
    return response;
  }

  const matches = imageString.match(/^data:([A-Za-z-+\/]+);base64,(.+)$/);
  if (!matches || matches.length !== 3) {
    return new NextResponse('Unsupported image format', { status: 400, headers: noindexHeaders });
  }

  return new NextResponse(Buffer.from(matches[2], 'base64'), {
    headers: {
      'Content-Type': matches[1],
      'Cache-Control': 'public, max-age=31536000, immutable',
      ...noindexHeaders,
    },
  });
}
