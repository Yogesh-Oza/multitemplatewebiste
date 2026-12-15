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
    const districtId = searchParams.get('districtId');
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
    const skip = (page - 1) * limit;
    const search = searchParams.get('search')?.trim();

    if (!districtId) {
      return NextResponse.json({ error: 'districtId is required' }, { status: 400 });
    }

    const where: {
      districtId: string;
      OR?: Array<Record<string, unknown>>;
    } = { districtId };

    if (search && search.length > 0) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { nameMarathi: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [subDistricts, total] = await Promise.all([
      prisma.subDistrict.findMany({
        where,
        select: {
          id: true,
          name: true,
          nameMarathi: true,
          districtId: true,
          createdAt: true,
          _count: { select: { villages: true } },
        },
        orderBy: { name: 'asc' },
        skip,
        take: limit,
      }),
      prisma.subDistrict.count({ where }),
    ]);

    return NextResponse.json({
      data: subDistricts,
      pagination: {
        page,
        limit,
        total,
        hasMore: skip + limit < total,
      },
    });
  } catch (error) {
    console.error('Error fetching sub-districts:', error);
    return NextResponse.json({ error: 'Failed to fetch sub-districts' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!canDelete(session)) {
      return NextResponse.json(
        { error: 'Unauthorized: Only super_admin can add sub-districts' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const name = String(body.name || '').trim();
    const nameMarathi = String(body.nameMarathi || '').trim();
    const districtId = String(body.districtId || '').trim();

    if (!name || !nameMarathi || !districtId) {
      return NextResponse.json(
        { error: 'districtId, English name, and Marathi name are required' },
        { status: 400 }
      );
    }

    const district = await prisma.district.findUnique({ where: { id: districtId } });
    if (!district) {
      return NextResponse.json({ error: 'District not found' }, { status: 404 });
    }

    const existing = await prisma.subDistrict.findFirst({
      where: {
        OR: [
          { name: { equals: name, mode: 'insensitive' } },
          { districtId, nameMarathi },
        ],
      },
    });

    if (existing) {
      return NextResponse.json(
        {
          error: `Sub-district already exists: ${existing.name} / ${existing.nameMarathi}`,
        },
        { status: 409 }
      );
    }

    const subDistrict = await prisma.subDistrict.create({
      data: { name, nameMarathi, districtId },
      select: {
        id: true,
        name: true,
        nameMarathi: true,
        districtId: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      { message: 'Sub-district created', subDistrict },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error('Error creating sub-district:', error);
    const code = (error as { code?: string })?.code;
    if (code === 'P2002') {
      return NextResponse.json(
        { error: 'Sub-district name already exists (must be unique)' },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: 'Failed to create sub-district' }, { status: 500 });
  }
}
