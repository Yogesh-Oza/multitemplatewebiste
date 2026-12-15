import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { isSuperAdmin } from '@/lib/auth-helpers';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [districts, subDistricts, villages] = await Promise.all([
      prisma.district.count(),
      prisma.subDistrict.count(),
      prisma.village.count(),
    ]);

    return NextResponse.json({ districts, subDistricts, villages });
  } catch (error) {
    console.error('Error fetching location stats:', error);
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 });
  }
}
