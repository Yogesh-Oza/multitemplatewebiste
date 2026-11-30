import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { canDelete, isSuperAdmin } from '@/lib/auth-helpers';
import { prisma } from '@/lib/prisma';
import {
  generateActivationCodePlaintext,
  getOrCreatePlatformSettings,
  hashActivationCode,
} from '@/lib/subscription';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, context: RouteContext) {
  try {
    const session = await getServerSession(authOptions);
    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await context.params;
    const subdomain = await prisma.subdomain.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!subdomain) {
      return NextResponse.json({ error: 'Subdomain not found' }, { status: 404 });
    }

    const codes = await prisma.subscriptionActivationCode.findMany({
      where: { subdomainId: id },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        codePrefix: true,
        days: true,
        createdByAdminId: true,
        expiresAt: true,
        usedAt: true,
        usedByAdminId: true,
        isRevoked: true,
        createdAt: true,
      },
    });

    return NextResponse.json(codes);
  } catch (error) {
    console.error('Error listing activation codes:', error);
    return NextResponse.json(
      { error: 'Failed to list activation codes' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const session = await getServerSession(authOptions);
    if (!canDelete(session)) {
      return NextResponse.json(
        { error: 'Unauthorized: Only super_admin can generate codes' },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const subdomain = await prisma.subdomain.findUnique({
      where: { id },
      select: {
        id: true,
        subdomain: true,
        villageName: true,
      },
    });
    if (!subdomain) {
      return NextResponse.json({ error: 'Subdomain not found' }, { status: 404 });
    }

    const body = await request.json().catch(() => ({}));
    const settings = await getOrCreatePlatformSettings();
    const days = Number(body.days ?? settings.defaultSubscriptionDays);
    const codeExpiresInDays =
      body.codeExpiresInDays === null || body.codeExpiresInDays === undefined
        ? 7
        : Number(body.codeExpiresInDays);

    if (!Number.isFinite(days) || days < 1 || days > 3650) {
      return NextResponse.json(
        { error: 'days must be between 1 and 3650' },
        { status: 400 }
      );
    }

    let expiresAt: Date | null = null;
    if (Number.isFinite(codeExpiresInDays) && codeExpiresInDays > 0) {
      expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + Math.floor(codeExpiresInDays));
    }

    const plaintext = generateActivationCodePlaintext();
    const codeHash = hashActivationCode(plaintext);
    const adminId = (session?.user as { id?: string })?.id;
    if (!adminId) {
      return NextResponse.json({ error: 'Session user id missing' }, { status: 401 });
    }

    const record = await prisma.subscriptionActivationCode.create({
      data: {
        codeHash,
        codePrefix: plaintext.slice(0, 7),
        subdomainId: id,
        days: Math.floor(days),
        createdByAdminId: adminId,
        expiresAt,
      },
    });

    return NextResponse.json({
      id: record.id,
      code: plaintext,
      days: record.days,
      expiresAt: record.expiresAt,
      subdomain: subdomain.subdomain,
      villageName: subdomain.villageName,
      createdAt: record.createdAt,
      message: 'Save this code now — it will not be shown again.',
    });
  } catch (error) {
    console.error('Error generating activation code:', error);
    return NextResponse.json(
      { error: 'Failed to generate activation code' },
      { status: 500 }
    );
  }
}
