import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { isSuperAdmin } from '@/lib/auth-helpers';
import { prisma } from '@/lib/prisma';
import { generateLocationsExcel } from '@/lib/locations-excel-export';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 120;

function toDateOnly(value: Date | string | null | undefined): string {
  if (!value) return '';
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return d.toISOString().slice(0, 10);
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Flat queries only — no nested includes (huge win for ~45k villages)
    const [districts, subDistricts, villages] = await Promise.all([
      prisma.district.findMany({
        select: {
          id: true,
          name: true,
          nameMarathi: true,
          createdAt: true,
        },
        orderBy: { name: 'asc' },
      }),
      prisma.subDistrict.findMany({
        select: {
          id: true,
          name: true,
          nameMarathi: true,
          districtId: true,
          createdAt: true,
        },
        orderBy: { name: 'asc' },
      }),
      prisma.village.findMany({
        select: {
          name: true,
          nameMarathi: true,
          subDistrictId: true,
        },
        orderBy: { name: 'asc' },
      }),
    ]);

    const districtById = new Map(
      districts.map((d) => [
        d.id,
        { name: d.name, nameMarathi: d.nameMarathi, createdAt: d.createdAt },
      ])
    );

    const subDistrictById = new Map(
      subDistricts.map((sd) => [
        sd.id,
        {
          name: sd.name,
          nameMarathi: sd.nameMarathi,
          districtId: sd.districtId,
          createdAt: sd.createdAt,
        },
      ])
    );

    // Count children in memory instead of Prisma _count (avoids heavy aggregation)
    const subDistrictCountByDistrict = new Map<string, number>();
    const villageCountBySubDistrict = new Map<string, number>();

    for (const sd of subDistricts) {
      subDistrictCountByDistrict.set(
        sd.districtId,
        (subDistrictCountByDistrict.get(sd.districtId) || 0) + 1
      );
    }
    for (const v of villages) {
      villageCountBySubDistrict.set(
        v.subDistrictId,
        (villageCountBySubDistrict.get(v.subDistrictId) || 0) + 1
      );
    }

    const exportDistricts = districts.map((d) => ({
      name: d.name,
      nameMarathi: d.nameMarathi,
      subDistrictCount: subDistrictCountByDistrict.get(d.id) || 0,
      createdAt: toDateOnly(d.createdAt),
    }));

    const exportSubDistricts = subDistricts.map((sd) => {
      const district = districtById.get(sd.districtId);
      return {
        districtName: district?.name || '',
        districtNameMarathi: district?.nameMarathi || '',
        name: sd.name,
        nameMarathi: sd.nameMarathi,
        villageCount: villageCountBySubDistrict.get(sd.id) || 0,
        createdAt: toDateOnly(sd.createdAt),
      };
    });

    const exportVillages = villages.map((v) => {
      const sd = subDistrictById.get(v.subDistrictId);
      const district = sd ? districtById.get(sd.districtId) : undefined;
      return {
        districtName: district?.name || '',
        districtNameMarathi: district?.nameMarathi || '',
        subDistrictName: sd?.name || '',
        subDistrictNameMarathi: sd?.nameMarathi || '',
        name: v.name,
        nameMarathi: v.nameMarathi,
      };
    });

    const excelBuffer = await generateLocationsExcel({
      districts: exportDistricts,
      subDistricts: exportSubDistricts,
      villages: exportVillages,
    });

    const filename = `locations-all-${new Date().toISOString().split('T')[0]}.xlsx`;

    return new NextResponse(new Uint8Array(excelBuffer), {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Error exporting locations:', error);
    return NextResponse.json({ error: 'Failed to export locations' }, { status: 500 });
  }
}
