import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { canDelete, isSuperAdmin } from '@/lib/auth-helpers';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const subDistrictId = searchParams.get('subDistrictId');
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
    const skip = (page - 1) * limit;
    const search = searchParams.get('search')?.trim();

    if (!subDistrictId) {
      return NextResponse.json({ error: 'subDistrictId is required' }, { status: 400 });
    }

    const where: {
      subDistrictId: string;
      OR?: Array<Record<string, unknown>>;
    } = { subDistrictId };

    if (search && search.length > 0) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { nameMarathi: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [villages, total] = await Promise.all([
      prisma.village.findMany({
        where,
        select: {
          id: true,
          name: true,
          nameMarathi: true,
          subDistrictId: true,
          createdAt: true,
        },
        orderBy: { name: 'asc' },
        skip,
        take: limit,
      }),
      prisma.village.count({ where }),
    ]);

    return NextResponse.json({
      data: villages,
      pagination: {
        page,
        limit,
        total,
        hasMore: skip + limit < total,
      },
    });
  } catch (error) {
    console.error('Error fetching villages:', error);
    return NextResponse.json({ error: 'Failed to fetch villages' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!canDelete(session)) {
      return NextResponse.json(
        { error: 'Unauthorized: Only super_admin can add villages' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const name = String(body.name || '').trim();
    const nameMarathi = String(body.nameMarathi || '').trim();
    const subDistrictId = String(body.subDistrictId || '').trim();

    if (!name || !nameMarathi || !subDistrictId) {
      return NextResponse.json(
        { error: 'subDistrictId, English name, and Marathi name are required' },
        { status: 400 }
      );
    }

    const subDistrict = await prisma.subDistrict.findUnique({
      where: { id: subDistrictId },
    });
    if (!subDistrict) {
      return NextResponse.json({ error: 'Sub-district not found' }, { status: 404 });
    }

    const existing = await prisma.village.findFirst({
      where: {
        subDistrictId,
        OR: [
          { name: { equals: name, mode: 'insensitive' } },
          { nameMarathi },
        ],
      },
    });

    if (existing) {
      return NextResponse.json(
        {
          error: `Village already exists in this sub-district: ${existing.name} / ${existing.nameMarathi}`,
        },
        { status: 409 }
      );
    }

    const village = await prisma.village.create({
      data: { name, nameMarathi, subDistrictId },
      select: {
        id: true,
        name: true,
        nameMarathi: true,
        subDistrictId: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ message: 'Village created', village }, { status: 201 });
  } catch (error) {
    console.error('Error creating village:', error);
    return NextResponse.json({ error: 'Failed to create village' }, { status: 500 });
  }
}
