import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { isSuperAdmin } from '@/lib/auth-helpers';
import { prisma } from '@/lib/prisma';

/** Lightweight dashboard payload — avoids loading all users/subdomains. */
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [
      totalUsers,
      superAdmins,
      totalSubdomains,
      activeSubdomains,
      recentUsers,
      recentSubdomains,
    ] = await Promise.all([
      prisma.adminUser.count(),
      prisma.adminUser.count({ where: { role: 'super_admin' } }),
      prisma.subdomain.count(),
      prisma.subdomain.count({ where: { isActive: true } }),
      prisma.adminUser.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          username: true,
          email: true,
          role: true,
          createdAt: true,
        },
      }),
      prisma.subdomain.findMany({
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          subdomain: true,
          villageName: true,
          status: true,
          createdAt: true,
        },
      }),
    ]);

    return NextResponse.json({
      stats: {
        totalUsers,
        superAdmins,
        totalSubdomains,
        activeSubdomains,
      },
      recentUsers,
      recentSubdomains,
    });
  } catch (error) {
    console.error('Error fetching super-admin overview:', error);
    return NextResponse.json(
      { error: 'Failed to fetch overview' },
      { status: 500 }
    );
  }
}
