import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateSubdomain } from '@/lib/subdomain';
import { logCrudActivity } from '@/lib/activity-log-helper';

export async function GET(request: NextRequest) {
  try {
    const { isValid, subdomainId } = await validateSubdomain(request);
    if (!isValid || !subdomainId) {
      return NextResponse.json({ message: 'Invalid or inactive subdomain' }, { status: 404 });
    }

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type');
    const category = searchParams.get('category');

    const list = await prisma.employment.findMany({
      where: {
        subdomainId,
        isActive: true,
        ...(type ? { type } : {}),
        ...(category ? { category } : {}),
      },
      orderBy: { order: 'asc' },
    });
    return NextResponse.json(list);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Failed to load employment entries' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { isValid, subdomainId } = await validateSubdomain(request);
    if (!isValid || !subdomainId) {
      return NextResponse.json({ message: 'Invalid or inactive subdomain' }, { status: 404 });
    }

    const body = await request.json();
    const row = await prisma.employment.create({
      data: {
        subdomainId,
        type: String(body.type || 'farmer-support'),
        title: String(body.title || ''),
        titleEn: String(body.titleEn || ''),
        organization: String(body.organization || ''),
        organizationEn: String(body.organizationEn || ''),
        location: String(body.location || ''),
        locationEn: String(body.locationEn || ''),
        lastDate: body.lastDate ? new Date(body.lastDate) : null,
        link: body.link ? String(body.link) : null,
        description: String(body.description || ''),
        descriptionEn: String(body.descriptionEn || ''),
        category: String(body.category || body.type || 'farmer-support'),
        categoryEn: String(body.categoryEn || ''),
        isActive: body.isActive !== false,
        order: Number(body.order) || 0,
      },
    });

    await logCrudActivity(request, 'CREATE', 'Employment', row.id, `Employment ${row.title}`);
    return NextResponse.json(row);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Failed to create employment entry' }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const { isValid, subdomainId } = await validateSubdomain(request);
    if (!isValid || !subdomainId) {
      return NextResponse.json({ message: 'Invalid or inactive subdomain' }, { status: 404 });
    }

    const body = await request.json();
    if (!body?.id) {
      return NextResponse.json({ message: 'id is required' }, { status: 400 });
    }

    const existing = await prisma.employment.findFirst({
      where: { id: body.id, subdomainId },
    });
    if (!existing) {
      return NextResponse.json({ message: 'Not found' }, { status: 404 });
    }

    const row = await prisma.employment.update({
      where: { id: body.id },
      data: {
        ...(body.type !== undefined && { type: String(body.type) }),
        ...(body.title !== undefined && { title: String(body.title) }),
        ...(body.titleEn !== undefined && { titleEn: String(body.titleEn) }),
        ...(body.organization !== undefined && { organization: String(body.organization) }),
        ...(body.organizationEn !== undefined && { organizationEn: String(body.organizationEn) }),
        ...(body.location !== undefined && { location: String(body.location) }),
        ...(body.locationEn !== undefined && { locationEn: String(body.locationEn) }),
        ...(body.lastDate !== undefined && {
          lastDate: body.lastDate ? new Date(body.lastDate) : null,
        }),
        ...(body.link !== undefined && { link: body.link ? String(body.link) : null }),
        ...(body.description !== undefined && { description: String(body.description) }),
        ...(body.descriptionEn !== undefined && { descriptionEn: String(body.descriptionEn) }),
        ...(body.category !== undefined && { category: String(body.category) }),
        ...(body.categoryEn !== undefined && { categoryEn: String(body.categoryEn) }),
        ...(body.isActive !== undefined && { isActive: Boolean(body.isActive) }),
        ...(body.order !== undefined && { order: Number(body.order) || 0 }),
      },
    });

    await logCrudActivity(request, 'UPDATE', 'Employment', row.id, `Employment ${row.title}`);
    return NextResponse.json(row);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Failed to update employment entry' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { isValid, subdomainId } = await validateSubdomain(request);
    if (!isValid || !subdomainId) {
      return NextResponse.json({ message: 'Invalid or inactive subdomain' }, { status: 404 });
    }

    const id = new URL(request.url).searchParams.get('id');
    if (!id) {
      return NextResponse.json({ message: 'id is required' }, { status: 400 });
    }

    const existing = await prisma.employment.findFirst({ where: { id, subdomainId } });
    if (!existing) {
      return NextResponse.json({ message: 'Not found' }, { status: 404 });
    }

    await prisma.employment.delete({ where: { id } });
    await logCrudActivity(request, 'DELETE', 'Employment', id, `Deleted employment ${existing.title}`);
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: 'Failed to delete employment entry' }, { status: 500 });
  }
}
