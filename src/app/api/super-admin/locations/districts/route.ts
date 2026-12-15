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
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get('limit') || '20', 10)));
    const skip = (page - 1) * limit;
    const search = searchParams.get('search')?.trim();

    const where =
      search && search.length > 0
        ? {
            OR: [
              { name: { contains: search, mode: 'insensitive' as const } },
              { nameMarathi: { contains: search, mode: 'insensitive' as const } },
            ],
          }
        : {};

    const [districts, total] = await Promise.all([
      prisma.district.findMany({
        where,
        select: {
          id: true,
          name: true,
          nameMarathi: true,
          createdAt: true,
          _count: { select: { subDistricts: true } },
        },
        orderBy: { name: 'asc' },
        skip,
        take: limit,
      }),
      prisma.district.count({ where }),
    ]);

    return NextResponse.json({
      data: districts,
      pagination: {
        page,
        limit,
        total,
        hasMore: skip + limit < total,
      },
    });
  } catch (error) {
    console.error('Error fetching districts:', error);
    return NextResponse.json({ error: 'Failed to fetch districts' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!canDelete(session)) {
      return NextResponse.json(
        { error: 'Unauthorized: Only super_admin can add districts' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const name = String(body.name || '').trim();
    const nameMarathi = String(body.nameMarathi || '').trim();

    if (!name || !nameMarathi) {
      return NextResponse.json(
        { error: 'English and Marathi names are required' },
        { status: 400 }
      );
    }

    const existing = await prisma.district.findFirst({
      where: {
        OR: [
          { name: { equals: name, mode: 'insensitive' } },
          { nameMarathi },
        ],
      },
    });

    if (existing) {
      return NextResponse.json(
        { error: `District already exists: ${existing.name} / ${existing.nameMarathi}` },
        { status: 409 }
      );
    }

    const district = await prisma.district.create({
      data: { name, nameMarathi },
      select: {
        id: true,
        name: true,
        nameMarathi: true,
        createdAt: true,
      },
    });

    return NextResponse.json({ message: 'District created', district }, { status: 201 });
  } catch (error: unknown) {
    console.error('Error creating district:', error);
    const code = (error as { code?: string })?.code;
    if (code === 'P2002') {
      return NextResponse.json({ error: 'District name already exists' }, { status: 409 });
    }
    return NextResponse.json({ error: 'Failed to create district' }, { status: 500 });
  }
}
