import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { encode } from 'next-auth/jwt';
import { SignJWT, jwtVerify } from 'jose';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

/**
 * DEV-ONLY session handoff between localhost and *.localhost subdomains.
 * Chromium does not share `Domain=.localhost` cookies across subdomains, so
 * after registering on localhost we mint a short-lived one-time token here
 * (POST) and redeem it on the target subdomain host (GET), which sets the
 * NextAuth session cookie host-only on that host.
 */

const HANDOFF_TTL_SECONDS = 120;
const SESSION_MAX_AGE = 30 * 24 * 60 * 60; // 30 days, same as NextAuth default

function getSecretKey() {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error('NEXTAUTH_SECRET is not set');
  return new TextEncoder().encode(secret);
}

function sessionCookieOptions() {
  const useSecureCookies =
    process.env.NODE_ENV === 'production' ||
    (process.env.NEXTAUTH_URL || '').startsWith('https://');
  return {
    useSecureCookies,
    cookieName: useSecureCookies
      ? '__Secure-next-auth.session-token'
      : 'next-auth.session-token',
  };
}

// Mint a handoff token for the currently signed-in user (called on localhost)
export async function POST() {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  const session = await getServerSession(authOptions);
  const userId = (session?.user as any)?.id;
  if (!userId) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const token = await new SignJWT({ uid: userId, purpose: 'local-handoff' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(`${HANDOFF_TTL_SECONDS}s`)
    .sign(getSecretKey());
  return NextResponse.json({ token });
}

// Redeem the handoff token on the target host and set the session cookie there
export async function GET(request: NextRequest) {
  if (process.env.NODE_ENV === 'production') {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const token = request.nextUrl.searchParams.get('token') || '';
  let callbackUrl = request.nextUrl.searchParams.get('callbackUrl') || '/admin';
  // Only allow same-origin relative redirects
  if (!callbackUrl.startsWith('/') || callbackUrl.startsWith('//')) {
    callbackUrl = '/admin';
  }

  // Build redirects from the Host header — request.url can lose the
  // subdomain host in local dev
  const host = request.headers.get('host') || request.nextUrl.host;
  const proto = request.headers.get('x-forwarded-proto') || 'http';
  const origin = `${proto}://${host}`;

  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (payload.purpose !== 'local-handoff' || typeof payload.uid !== 'string') {
      throw new Error('Invalid handoff token');
    }

    const user = await prisma.adminUser.findUnique({
      where: { id: payload.uid },
      include: { subdomain: { select: { subdomain: true } } },
    });
    if (!user || !user.isActive) {
      throw new Error('User not found or inactive');
    }

    const { useSecureCookies, cookieName } = sessionCookieOptions();
    const sessionToken = await encode({
      token: {
        id: user.id,
        name: user.username,
        email: user.email,
        role: user.role,
        subdomainId: user.subdomainId ?? undefined,
        subdomain: user.subdomain?.subdomain ?? undefined,
        sub: user.id,
      },
      secret: process.env.NEXTAUTH_SECRET!,
      // No salt: NextAuth session tokens use the default (empty) salt,
      // which is what middleware getToken() decodes with
      maxAge: SESSION_MAX_AGE,
    });

    const response = NextResponse.redirect(new URL(callbackUrl, origin));
    response.cookies.set(cookieName, sessionToken, {
      httpOnly: true,
      sameSite: 'lax',
      path: '/',
      secure: useSecureCookies,
      maxAge: SESSION_MAX_AGE,
    });
    return response;
  } catch (error) {
    console.error('Local session handoff failed:', error);
    return NextResponse.redirect(new URL('/admin-login', origin));
  }
}
