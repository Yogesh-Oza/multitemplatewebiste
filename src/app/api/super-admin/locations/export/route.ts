import { NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { isSuperAdmin } from '@/lib/auth-helpers';
import { prisma } from '@/lib/prisma';
import { generateLocationsExcel } from '@/lib/locations-excel-export';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const [districts, subDistricts, villages] = await Promise.all([
      prisma.district.findMany({
        select: {
          id: true,
          name: true,
          nameMarathi: true,
          createdAt: true,
          _count: { select: { subDistricts: true } },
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
          district: { select: { id: true, name: true, nameMarathi: true } },
          _count: { select: { villages: true } },
        },
        orderBy: { name: 'asc' },
      }),
      prisma.village.findMany({
        select: {
          id: true,
          name: true,
          nameMarathi: true,
          subDistrictId: true,
          createdAt: true,
          subDistrict: {
            select: {
              id: true,
              name: true,
              nameMarathi: true,
              districtId: true,
              district: { select: { id: true, name: true, nameMarathi: true } },
            },
          },
        },
        orderBy: { name: 'asc' },
      }),
    ]);

    const excelBuffer = await generateLocationsExcel({
      districts: districts.map((d) => ({
        id: d.id,
        name: d.name,
        nameMarathi: d.nameMarathi,
        createdAt: d.createdAt,
        subDistrictCount: d._count.subDistricts,
      })),
      subDistricts: subDistricts.map((sd) => ({
        id: sd.id,
        name: sd.name,
        nameMarathi: sd.nameMarathi,
        districtId: sd.districtId,
        districtName: sd.district.name,
        districtNameMarathi: sd.district.nameMarathi,
        createdAt: sd.createdAt,
        villageCount: sd._count.villages,
      })),
      villages: villages.map((v) => ({
        id: v.id,
        name: v.name,
        nameMarathi: v.nameMarathi,
        subDistrictId: v.subDistrictId,
        subDistrictName: v.subDistrict.name,
        subDistrictNameMarathi: v.subDistrict.nameMarathi,
        districtId: v.subDistrict.districtId,
        districtName: v.subDistrict.district.name,
        districtNameMarathi: v.subDistrict.district.nameMarathi,
        createdAt: v.createdAt,
      })),
    });

    const filename = `locations-all-${new Date().toISOString().split('T')[0]}.xlsx`;

    return new NextResponse(new Uint8Array(excelBuffer), {
      status: 200,
      headers: {
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error('Error exporting locations:', error);
    return NextResponse.json({ error: 'Failed to export locations' }, { status: 500 });
  }
}
