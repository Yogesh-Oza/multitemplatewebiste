import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { canDelete, isSuperAdmin } from '@/lib/auth-helpers';
import { prisma } from '@/lib/prisma';
import { isPaymentMode } from '@/lib/payment-modes';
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
        paymentAmount: true,
        paymentMode: true,
        paymentReference: true,
        paymentNote: true,
        paymentDate: true,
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

    const paymentAmount = Number(body.paymentAmount);
    if (!Number.isFinite(paymentAmount) || paymentAmount < 0) {
      return NextResponse.json(
        { error: 'Payment amount is required (0 or more)' },
        { status: 400 }
      );
    }

    const paymentMode =
      typeof body.paymentMode === 'string' ? body.paymentMode.trim().toLowerCase() : '';
    if (!isPaymentMode(paymentMode)) {
      return NextResponse.json(
        { error: 'Select a valid payment mode (UPI, Cheque, Cash, etc.)' },
        { status: 400 }
      );
    }

    const paymentReference =
      typeof body.paymentReference === 'string'
        ? body.paymentReference.trim().slice(0, 120)
        : '';
    const paymentNote =
      typeof body.paymentNote === 'string' ? body.paymentNote.trim().slice(0, 500) : '';

    let paymentDate: Date | null = null;
    if (typeof body.paymentDate === 'string' && body.paymentDate) {
      const parsed = new Date(body.paymentDate);
      if (!Number.isNaN(parsed.getTime())) paymentDate = parsed;
    }
    if (!paymentDate) paymentDate = new Date();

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
        paymentAmount,
        paymentMode,
        paymentReference: paymentReference || null,
        paymentNote: paymentNote || null,
        paymentDate,
      },
    });

    return NextResponse.json({
      id: record.id,
      code: plaintext,
      days: record.days,
      expiresAt: record.expiresAt,
      paymentAmount: record.paymentAmount,
      paymentMode: record.paymentMode,
      paymentReference: record.paymentReference,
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
