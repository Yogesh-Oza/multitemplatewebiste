import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

/**
 * Returns domains already registered for the selected village
 * (matched by village id or name), so the user can pick one and
 * start the update process, or type a brand-new name instead.
 */
export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const villageId = (sp.get('villageId') || '').trim();
    const villageNameEn = (sp.get('villageNameEn') || '').trim();
    const villageNameLocal = (sp.get('villageNameLocal') || '').trim();

    if (!villageId && !villageNameEn && !villageNameLocal) {
      return NextResponse.json({ taken: [] });
    }

    const or: Record<string, unknown>[] = [];
    if (villageId) or.push({ villageId });
    if (villageNameEn) {
      or.push({ villageNameEn: { equals: villageNameEn, mode: 'insensitive' } });
    }
    if (villageNameLocal) {
      or.push({ villageNameLocal: { equals: villageNameLocal, mode: 'insensitive' } });
      or.push({ villageName: { equals: villageNameLocal, mode: 'insensitive' } });
    }

    const takenRows = await prisma.subdomain.findMany({
      where: { OR: or },
      select: { subdomain: true, villageName: true },
      orderBy: { createdAt: 'asc' },
    });

    return NextResponse.json({
      taken: takenRows.map((row) => ({
        subdomain: row.subdomain,
        villageName: row.villageName,
      })),
    });
  } catch (error) {
    console.error('Subdomain suggestions error:', error);
    return NextResponse.json({ error: 'आंतरिक सर्व्हर त्रुटी' }, { status: 500 });
  }
}
