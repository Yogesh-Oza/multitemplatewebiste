import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateSubdomain } from '@/lib/subdomain';
import { logCrudActivity } from '@/lib/activity-log-helper';

const VOLUNTEER_TYPE = 'volunteer';

type Ctx = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, ctx: Ctx) {
  try {
    const { id } = await ctx.params;
    const { isValid, subdomainId } = await validateSubdomain(request);
    if (!isValid) {
      return NextResponse.json({ message: 'Invalid or inactive subdomain' }, { status: 404 });
    }

    const existing = await prisma.contact.findFirst({
      where: { id, subdomainId, type: VOLUNTEER_TYPE },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    const body = await request.json();
    const contact = await prisma.contact.update({
      where: { id },
      data: {
        type: VOLUNTEER_TYPE,
        name: body.name !== undefined ? String(body.name) : existing.name,
        nameEn: body.nameEn !== undefined ? String(body.nameEn) : existing.nameEn,
        designation: body.designation !== undefined ? String(body.designation) : existing.designation,
        designationEn:
          body.designationEn !== undefined ? String(body.designationEn) : existing.designationEn,
        phone: body.phone !== undefined ? (body.phone ? String(body.phone) : null) : existing.phone,
        email: body.email !== undefined ? (body.email ? String(body.email) : null) : existing.email,
        isActive: body.isActive !== undefined ? !!body.isActive : existing.isActive,
      },
    });

    await logCrudActivity(request, 'UPDATE', 'Contact', contact.id, `Volunteer: ${contact.name}`);
    return NextResponse.json(contact);
  } catch (error) {
    console.error('Error updating volunteer:', error);
    return NextResponse.json({ error: 'Failed to update volunteer' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, ctx: Ctx) {
  try {
    const { id } = await ctx.params;
    const { isValid, subdomainId } = await validateSubdomain(request);
    if (!isValid) {
      return NextResponse.json({ message: 'Invalid or inactive subdomain' }, { status: 404 });
    }

    const existing = await prisma.contact.findFirst({
      where: { id, subdomainId, type: VOLUNTEER_TYPE },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 });
    }

    await prisma.contact.delete({ where: { id } });
    await logCrudActivity(request, 'DELETE', 'Contact', id, `Volunteer deleted`);
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting volunteer:', error);
    return NextResponse.json({ error: 'Failed to delete volunteer' }, { status: 500 });
  }
}
