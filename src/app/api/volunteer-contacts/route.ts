import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { validateSubdomain } from '@/lib/subdomain';
import { logCrudActivity } from '@/lib/activity-log-helper';

const VOLUNTEER_TYPE = 'volunteer';

export async function GET(request: NextRequest) {
  try {
    const { isValid, subdomainId } = await validateSubdomain(request);
    if (!isValid) {
      return NextResponse.json({ message: 'Invalid or inactive subdomain' }, { status: 404 });
    }

    const contacts = await prisma.contact.findMany({
      where: { subdomainId, type: VOLUNTEER_TYPE },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(contacts);
  } catch (error) {
    console.error('Error fetching volunteer contacts:', error);
    return NextResponse.json({ error: 'Failed to fetch volunteers' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { isValid, subdomainId } = await validateSubdomain(request);
    if (!isValid) {
      return NextResponse.json({ message: 'Invalid or inactive subdomain' }, { status: 404 });
    }

    const body = await request.json();
    const contact = await prisma.contact.create({
      data: {
        type: VOLUNTEER_TYPE,
        name: String(body.name || ''),
        nameEn: String(body.nameEn || body.name || ''),
        designation: body.designation ? String(body.designation) : 'स्वयंसेवक',
        designationEn: body.designationEn ? String(body.designationEn) : 'Volunteer',
        phone: body.phone ? String(body.phone) : null,
        email: body.email ? String(body.email) : null,
        isActive: body.isActive !== false,
        subdomainId,
      },
    });

    await logCrudActivity(request, 'CREATE', 'Contact', contact.id, `Volunteer: ${contact.name}`);
    return NextResponse.json(contact);
  } catch (error) {
    console.error('Error creating volunteer:', error);
    return NextResponse.json({ error: 'Failed to create volunteer' }, { status: 500 });
  }
}
