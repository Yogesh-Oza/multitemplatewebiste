import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { isSuperAdmin, canDelete } from '@/lib/auth-helpers';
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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const user = await prisma.adminUser.findUnique({
      where: { id },
      include: {
        subdomain: {
          select: {
            subdomain: true,
            villageName: true,
            status: true,
          },
        },
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    return NextResponse.json(user);
  } catch (error) {
    console.error('Error fetching user:', error);
    return NextResponse.json(
      { error: 'Failed to fetch user' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { username, email, role, isActive, password } = body;
    const nextRole = String(role || '').trim();

    // Keep existing village users editable, but block assigning village roles from SA create path
    // Editing can keep admin/editor if they already exist
    const allowedEditRoles = new Set([
      ...PLATFORM_ROLES,
      'admin',
      'editor',
    ]);
    if (!allowedEditRoles.has(nextRole)) {
      return NextResponse.json({ error: 'Invalid role' }, { status: 400 });
    }

    const location = normalizeLocationFields(body, nextRole);
    if (location.error) {
      return NextResponse.json({ error: location.error }, { status: 400 });
    }

    const updateData: any = {
      username,
      email,
      role: nextRole,
      isActive,
      ...location.data,
    };

    if (password) {
      updateData.password = await bcrypt.hash(password, 12);
    }

    const user = await prisma.adminUser.update({
      where: { id },
      data: updateData,
      include: {
        subdomain: {
          select: {
            subdomain: true,
            villageName: true,
            status: true,
          },
        },
      },
    });

    return NextResponse.json(user);
  } catch (error) {
    console.error('Error updating user:', error);
    return NextResponse.json(
      { error: 'Failed to update user' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);

    if (!canDelete(session)) {
      return NextResponse.json(
        {
          error:
            'Unauthorized: Delete operations are restricted to super admin only',
        },
        { status: 403 }
      );
    }

    const { id } = await params;
    const user = await prisma.adminUser.findUnique({
      where: { id },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (user.role === 'super_admin' || user.role === 'super_admin_viewer') {
      return NextResponse.json(
        { error: 'Cannot delete super admin users' },
        { status: 400 }
      );
    }

    await prisma.adminUser.delete({
      where: { id },
    });

    return NextResponse.json({ message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    return NextResponse.json(
      { error: 'Failed to delete user' },
      { status: 500 }
    );
  }
}
