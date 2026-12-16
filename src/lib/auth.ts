import { PrismaClient } from '@prisma/client';
import { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function getSubdomainFromHostname(hostname: string): string | null {
  // Remove port if present
  const host = hostname.split(':')[0];
  
  // Split by dots
  const parts = host.split('.');
  
  // If we have at least 3 parts (subdomain.domain.tld), return the subdomain
  if (parts.length >= 3) {
    return parts[0];
  }
  
  return null;
}

const isProd = process.env.NODE_ENV === 'production';
// Note: Chromium does not share Domain=.localhost cookies across subdomains,
// so dev keeps host-only cookies; cross-host login uses /api/auth/local-handoff.
const cookieDomain =
  process.env.NEXTAUTH_COOKIE_DOMAIN ||
  (isProd ? '.mahagp.in' : undefined);
const useSecureCookies =
  isProd || (process.env.NEXTAUTH_URL || '').startsWith('https://');

export const authOptions: NextAuthOptions = {
  session: { strategy: 'jwt' },
  pages: {
    signIn: '/admin-login',
  },
  // Share session across *.mahagp.in (prod) / *.localhost (dev) so
  // register → subdomain /admin stays logged in
  cookies: cookieDomain
    ? {
        sessionToken: {
          name: useSecureCookies
            ? '__Secure-next-auth.session-token'
            : 'next-auth.session-token',
          options: {
            httpOnly: true,
            sameSite: 'lax',
            path: '/',
            secure: useSecureCookies,
            domain: cookieDomain,
          },
        },
      }
    : undefined,
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        username: { label: 'Username or Email', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) {
          console.log('❌ Missing credentials');
          return null;
        }

        try {
          const adminUser = await prisma.adminUser.findFirst({
            where: {
              OR: [
                { username: credentials.username },
                { email: credentials.username },
              ],
              isActive: true,
            },
            include: {
              subdomain: true
            }
          });

          if (!adminUser) {
            console.log('❌ User not found or inactive:', credentials.username);
            return null;
          }

          const passwordMatches = await bcrypt.compare(
            credentials.password,
            adminUser.password
          );

          if (!passwordMatches) {
            console.log('❌ Password mismatch for user:', adminUser.username);
            return null;
          }

          console.log('✅ Authentication successful for user:', adminUser.username, 'Role:', adminUser.role);

          return {
            id: adminUser.id,
            name: adminUser.username,
            email: adminUser.email,
            role: adminUser.role,
            subdomainId: adminUser.subdomainId ?? undefined,
            subdomain: adminUser.subdomain?.subdomain ?? undefined,
            districtId: (adminUser as any).districtId ?? undefined,
            districtName: (adminUser as any).districtName ?? undefined,
            subDistrictId: (adminUser as any).subDistrictId ?? undefined,
            subDistrictName: (adminUser as any).subDistrictName ?? undefined,
          } as any;
        } catch (error) {
          console.error('❌ Authentication error:', error);
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = (user as any).id;
        token.role = (user as any).role;
        token.subdomainId = (user as any).subdomainId;
        token.subdomain = (user as any).subdomain;
        token.districtId = (user as any).districtId;
        token.districtName = (user as any).districtName;
        token.subDistrictId = (user as any).subDistrictId;
        token.subDistrictName = (user as any).subDistrictName;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as any).id = (token as any).id;
        (session.user as any).role = (token as any).role;
        (session.user as any).subdomainId = (token as any).subdomainId;
        (session.user as any).subdomain = (token as any).subdomain;
        (session.user as any).districtId = (token as any).districtId;
        (session.user as any).districtName = (token as any).districtName;
        (session.user as any).subDistrictId = (token as any).subDistrictId;
        (session.user as any).subDistrictName = (token as any).subDistrictName;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};



