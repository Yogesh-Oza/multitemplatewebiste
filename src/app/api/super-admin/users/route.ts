import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { canDelete, isSuperAdmin } from '@/lib/auth-helpers';
import bcrypt from 'bcryptjs';

const PLATFORM_ROLES = new Set([
  'super_admin',
  'super_admin_viewer',
  'activity_viewer',
]);

function normalizeLocationFields(body: any, role: string) {
  if (role === 'activity_viewer') {
    const districtId = String(body.districtId || '').trim() || null;
    const districtName = String(body.districtName || '').trim() || null;
    const subDistrictId = String(body.subDistrictId || '').trim() || null;
    const subDistrictName = String(body.subDistrictName || '').trim() || null;

    if (!districtId || !districtName || !subDistrictId || !subDistrictName) {
      return {
        error:
          'Activity viewer requires district and sub-district selection',
      };
    }

    return {
      data: {
        districtId,
        districtName,
        subDistrictId,
        subDistrictName,
        subdomainId: null as string | null,
      },
    };
  }

  return {
    data: {
      districtId: null as string | null,
      districtName: null as string | null,
      subDistrictId: null as string | null,
      subDistrictName: null as string | null,
      subdomainId: body.subdomainId || null,
    },
  };
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const users = await prisma.adminUser.findMany({
      include: {
        subdomain: {
          select: {
            subdomain: true,
            villageName: true,
            status: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(users);
  } catch (error) {
    console.error('Error fetching admin users:', error);
    return NextResponse.json(
      { error: 'Failed to fetch admin users' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    // Only full super_admin can create platform users
    if (!canDelete(session)) {
      return NextResponse.json(
        { error: 'Unauthorized: Only super admin can create users' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { username, email, password, role } = body;
    const nextRole = String(role || '').trim();

    if (!username || !email || !password) {
      return NextResponse.json(
        { error: 'Username, email and password are required' },
        { status: 400 }
      );
    }

    // Platform create: no village admin / editor
    if (!PLATFORM_ROLES.has(nextRole)) {
      return NextResponse.json(
        {
          error:
            'Invalid role. Allowed: Super Admin, Super Admin Viewer, Activity Viewer',
        },
        { status: 400 }
      );
    }

    const location = normalizeLocationFields(body, nextRole);
    if (location.error) {
      return NextResponse.json({ error: location.error }, { status: 400 });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await prisma.adminUser.create({
      data: {
        username,
        email,
        password: hashedPassword,
        role: nextRole,
        isActive: body.isActive !== false,
        ...location.data,
      },
    });

    return NextResponse.json(user);
  } catch (error: any) {
    console.error('Error creating admin user:', error);
    if (error?.code === 'P2002') {
      return NextResponse.json(
        { error: 'Username or email already exists' },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { error: 'Failed to create admin user' },
      { status: 500 }
    );
  }
}
