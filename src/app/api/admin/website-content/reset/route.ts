import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { logCrudActivity } from '@/lib/activity-log-helper';
import { resetSubdomainWebsiteContentToDefault } from '@/lib/subdomain-website-content';

/**
 * Reset village website content to defaults.
 * Keeps account, admin user, subscription, and activity logs.
 * Uses the logged-in admin's subdomainId (works from apex register host too).
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const role = (session.user as { role?: string }).role;
    const userSubdomainId = (session.user as { subdomainId?: string }).subdomainId;
    const isSuper = role === 'super_admin';

    let body: { subdomainId?: string } = {};
    try {
      body = await request.json();
    } catch {
      body = {};
    }

    const subdomainId = isSuper && body.subdomainId ? body.subdomainId : userSubdomainId;
    if (!subdomainId) {
      return NextResponse.json(
        { error: 'सबडोमेन ओळखता आले नाही. कृपया पुन्हा लॉगिन करा.' },
        { status: 400 }
      );
    }

    const row = await prisma.subdomain.findUnique({
      where: { id: subdomainId },
      select: {
        id: true,
        subdomain: true,
        phone: true,
        email: true,
        address: true,
      },
    });

    if (!row) {
      return NextResponse.json({ error: 'Subdomain not found' }, { status: 404 });
    }

    await resetSubdomainWebsiteContentToDefault(prisma, row);

    await logCrudActivity(
      request,
      'UPDATE',
      'Subdomain',
      row.id,
      `वेबसाइट माहिती डीफॉल्टवर रीसेट केली (${row.subdomain})`
    );

    return NextResponse.json({
      success: true,
      message: 'माहिती डीफॉल्ट टेम्प्लेटवर रीसेट झाली',
    });
  } catch (error) {
    console.error('Website content reset failed:', error);
    return NextResponse.json(
      { error: 'माहिती रीसेट करताना त्रुटी आली' },
      { status: 500 }
    );
  }
}
