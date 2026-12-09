import { getImageData } from '@/lib/getImageData';
import { createImageResponse } from '@/lib/imageRouteResponse';

export async function GET(_request, { params }) {
  try {
    const { slug } = await params;
    return createImageResponse(await getImageData('article', slug));
  } catch (error) {
    console.error('article image API error:', error);
    return new Response('Internal Server Error', {
      status: 500,
      headers: { 'X-Robots-Tag': 'noindex, nofollow, noimageindex' },
    });
  }
}
