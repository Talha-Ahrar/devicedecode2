import { NextResponse } from 'next/server';
import { jwtVerify } from 'jose';

export async function middleware(request) {
  const token = request.cookies.get('token')?.value;
  const { pathname } = request.nextUrl;

  const hasListingFilter =
    request.nextUrl.searchParams.has('search') ||
    request.nextUrl.searchParams.has('category');
  const isObservedCrawler =
    /SERankingBacklinksBot|AhrefsBot|OAI-SearchBot/i.test(
      request.headers.get('user-agent') || ''
    );

  if (
    hasListingFilter &&
    isObservedCrawler &&
    /^\/(articles|gadgets|news)\/?$/.test(pathname)
  ) {
    return NextResponse.redirect(new URL(pathname, request.url));
  }

  // Public listing filters must never enter the admin authentication flow.
  if (pathname !== '/admin' && !pathname.startsWith('/admin/')) {
    return NextResponse.next();
  }

  console.log('[MIDDLEWARE] Accessing:', pathname, '| Token exists:', !!token);

  // 1. If no token is present, redirect to login
  if (!token) {
    return new NextResponse(null, { status: 307, headers: { Location: '/login' } });
  }

  try {
    // 2. Verify token using jose (Edge compatible)
    const secret = new TextEncoder().encode(process.env.JWT_SECRET);
    const { payload } = await jwtVerify(token, secret);
    
    const role = payload.role;

    // 3. Admin Authorization Logic
    // Example: Restricting superusers from the create-admin page
    if (role === 'superuser' && pathname.startsWith('/admin/create-admin')) {
      return new NextResponse(null, { status: 307, headers: { Location: '/admin/unauthorized' } });
    }

    // 4. Token is valid and user is authorized
    return NextResponse.next();

  } catch (error) {
    console.error('[MIDDLEWARE] Auth Error:', error.message);
    
    // If token is expired or invalid, clear it and force login
    const response = new NextResponse(null, { status: 307, headers: { Location: '/login' } });
    response.cookies.delete('token');
    return response;
  }
}

// Ensure middleware only runs on admin routes to prevent infinite loops on /login
export const config = {
  matcher: [
    '/admin/:path*',
    {
      source: '/(articles|gadgets|news)',
      has: [{ type: 'query', key: 'search' }],
    },
    {
      source: '/(articles|gadgets|news)',
      has: [{ type: 'query', key: 'category' }],
    },
  ],
};