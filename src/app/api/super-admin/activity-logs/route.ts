import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import {
  canAccessActivityLogs,
  getActivityViewerScope,
} from '@/lib/auth-helpers';

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!canAccessActivityLogs(session)) {
      return NextResponse.json(
        { error: 'Unauthorized - Super admin access required' },
        { status: 401 }
      );
    }

    const scope = getActivityViewerScope(session);
    if (session && (session.user as any)?.role === 'activity_viewer' && !scope) {
      return NextResponse.json(
        { error: 'Activity viewer is not assigned to a district / sub-district' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);

    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');
    const skip = (page - 1) * limit;

    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';
    const orderBy: any = { [sortBy]: sortOrder };

    const startDate = searchParams.get('startDate');
    const endDate = searchParams.get('endDate');
    const userId = searchParams.get('userId');
    const userEmail = searchParams.get('userEmail');
    const userName = searchParams.get('userName');
    let districtName = searchParams.get('districtName');
    let subDistrictName = searchParams.get('subDistrictName');
    const action = searchParams.get('action');
    const model = searchParams.get('model');
    const subdomainId = searchParams.get('subdomainId');

    // Force scope for activity viewers — cannot widen filters
    if (scope) {
      districtName = scope.districtName;
      subDistrictName = scope.subDistrictName;
    }

    const where: any = {};

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = new Date(startDate);
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        where.createdAt.lte = end;
      }
    }

    if (userId) {
      where.userId = userId;
    }
    if (userEmail) {
      where.userEmail = { $regex: userEmail, $options: 'i' } as any;
    }
    if (userName) {
      where.userName = { $regex: userName, $options: 'i' } as any;
    }

    if (districtName) {
      where.districtName = districtName;
    }
    if (subDistrictName) {
      where.subDistrictName = subDistrictName;
    }

    if (action) {
      where.action = action;
    }
    if (model) {
      where.model = model;
    }
    if (subdomainId) {
      where.subdomainId = subdomainId;
    }

    const total = await prisma.activityLog.count({ where });

    const logs = await prisma.activityLog.findMany({
      where,
      orderBy,
      skip,
      take: limit,
      select: {
        id: true,
        action: true,
        model: true,
        modelId: true,
        userName: true,
        userEmail: true,
        subdomainName: true,
        villageName: true,
        districtName: true,
        subDistrictName: true,
        description: true,
        createdAt: true,
      },
    });

    const totalPages = Math.ceil(total / limit);

    return NextResponse.json({
      logs,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
      scope: scope
        ? {
            districtName: scope.districtName,
            subDistrictName: scope.subDistrictName,
            locked: true,
          }
        : null,
    });
  } catch (error) {
    console.error('Error fetching activity logs:', error);
    return NextResponse.json(
      { error: 'Failed to fetch activity logs' },
      { status: 500 }
    );
  }
}
