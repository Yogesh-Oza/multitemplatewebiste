import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hostname = request.headers.get('host') || '';
  const secret = process.env.NEXTAUTH_SECRET;
  const secureCookie =
    process.env.NODE_ENV === 'production' ||
    (process.env.NEXTAUTH_URL || '').startsWith('https://') ||
    request.nextUrl.protocol === 'https:';

  const readToken = () =>
    getToken({ req: request as any, secret, secureCookie });
  
  // Skip middleware for static files and public pages
  if (
    pathname.startsWith('/_next/') ||
    pathname.startsWith('/favicon.ico') ||
    pathname === '/subdomain-register' ||
    pathname === '/admin-reset-password'
  ) {
    return NextResponse.next();
  }

  // Protect super admin routes
  const isSuperAdminRoute = pathname.startsWith('/super-admin');
  const isSuperAdminLogin = pathname === '/super-admin-login';

  if (isSuperAdminRoute && !isSuperAdminLogin) {
    const token = await readToken();
    const role = (token as any)?.role;
    const allowedRoles = ['super_admin', 'super_admin_viewer', 'activity_viewer'];
    if (!token || !allowedRoles.includes(role)) {
      const url = request.nextUrl.clone();
      url.pathname = '/super-admin-login';
      url.searchParams.set('callbackUrl', request.nextUrl.pathname);
      return NextResponse.redirect(url);
    }

    // Activity viewers may only access Activity Logs
    if (role === 'activity_viewer') {
      const allowed =
        pathname === '/super-admin/activity-logs' ||
        pathname.startsWith('/super-admin/activity-logs/');
      if (!allowed) {
        const url = request.nextUrl.clone();
        url.pathname = '/super-admin/activity-logs';
        url.search = '';
        return NextResponse.redirect(url);
      }
    }
  }

  // Protect admin routes (but allow the login page and reset password page)
  const isAdminBase = pathname.startsWith('/admin');
  const isAdminLogin = pathname === '/admin/login' || pathname === '/admin-login';
  const isAdminResetPassword = pathname === '/admin-reset-password';
  const isSubdomainAdmin = /^\/subdomain\/[^/]+\/admin(\/.*)?$/.test(pathname);

  if ((isAdminBase && !isAdminLogin && !isAdminResetPassword) || isSubdomainAdmin) {
    const token = await readToken();
    if (!token) {
      const url = request.nextUrl.clone();
      url.pathname = '/admin-login';
      url.searchParams.set('callbackUrl', request.nextUrl.pathname);
      return NextResponse.redirect(url);
    }

    // Additional subdomain validation for admin routes
    const subdomain = getSubdomain(hostname);
    if (subdomain && subdomain !== 'www' && subdomain !== 'mahagp') {
      console.log('Validating subdomain access:', { subdomain, userSubdomainId: (token as any).subdomainId });
      
      // Check if the authenticated user belongs to this subdomain
      const userSubdomainId = (token as any).subdomainId;
      const userSubdomain = (token as any).subdomain;
      if (!userSubdomainId || (userSubdomain && userSubdomain !== subdomain)) {
        // User has no subdomain association or belongs to a different village
        const url = request.nextUrl.clone();
        url.pathname = '/admin-login';
        url.searchParams.set('error', 'subdomain_mismatch');
        url.searchParams.set('callbackUrl', request.nextUrl.pathname);
        return NextResponse.redirect(url);
      }

      // Basic validation - user has a subdomain ID, allow access
      // Detailed validation will be done in the admin layout
      console.log('Subdomain validation - user has subdomain ID, allowing access');
    }
  }

  // Check if this is a subdomain request
  const subdomain = getSubdomain(hostname);
  
  if (subdomain && subdomain !== 'www' && subdomain !== 'mahagp') {
    // For admin routes on subdomains, don't rewrite - let them use the main admin routes
    if (pathname.startsWith('/admin')) {
      return NextResponse.next();
    }
    
    // For API routes on subdomains, add subdomain header for proper detection
    if (pathname.startsWith('/api/')) {
      const response = NextResponse.next();
      response.headers.set('x-subdomain', subdomain);
      return response;
    }
    
    // For other subdomain requests, rewrite to subdomain route
    const url = request.nextUrl.clone();
    url.pathname = `/subdomain/${subdomain}${pathname}`;
    return NextResponse.rewrite(url);
  }

  return NextResponse.next();
}

function getSubdomain(hostname: string): string | null {
  // Remove port if present
  const host = hostname.split(':')[0];
  
  // Split by dots
  const parts = host.split('.');
  
  // For localhost development, check if first part is not 'www' or 'localhost'
  if (parts.length >= 2 && parts[0] !== 'www' && parts[0] !== 'localhost') {
    return parts[0];
  }
  
  return null;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
