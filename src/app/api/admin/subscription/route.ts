import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { prisma } from '@/lib/prisma';
import { validateSubdomain } from '@/lib/subdomain';
import {
  buildWhatsAppUrl,
  extendSubscription,
  fillWhatsAppTemplate,
  getDaysRemaining,
  getOrCreatePlatformSettings,
  getSubscriptionStatus,
  hashActivationCode,
  hasPremiumAccess,
} from '@/lib/subscription';

const redeemAttempts = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, limit = 10, windowMs = 15 * 60 * 1000): boolean {
  const now = Date.now();
  const entry = redeemAttempts.get(key);
  if (!entry || entry.resetAt < now) {
    redeemAttempts.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count += 1;
  return true;
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { isValid, subdomainId } = await validateSubdomain(request);
    if (!isValid || !subdomainId) {
      return NextResponse.json({ error: 'Invalid subdomain' }, { status: 404 });
    }

    const subdomain = await prisma.subdomain.findUnique({
      where: { id: subdomainId },
      select: {
        id: true,
        subdomain: true,
        villageName: true,
        villageNameEn: true,
        contactPerson: true,
        email: true,
        phone: true,
        trialEndsAt: true,
        subscriptionEndsAt: true,
        createdAt: true,
      },
    });

    if (!subdomain) {
      return NextResponse.json({ error: 'Subdomain not found' }, { status: 404 });
    }

    const settings = await getOrCreatePlatformSettings();
    const status = getSubscriptionStatus(subdomain);
    const daysRemaining = getDaysRemaining(subdomain);
    const hasAccess = hasPremiumAccess(subdomain);

    const domain = `${subdomain.subdomain}.mahagp.in`;
    const message = fillWhatsAppTemplate(settings.whatsappMessageTemplate, {
      domain,
      villageName: subdomain.villageName,
      contactPerson: subdomain.contactPerson,
      email: subdomain.email,
      phone: subdomain.phone,
      subdomainId: subdomain.id,
    });

    const whatsappUrl = settings.whatsappNumber
      ? buildWhatsAppUrl(settings.whatsappNumber, message)
      : null;

    return NextResponse.json({
      status,
      hasPremiumAccess: hasAccess,
      daysRemaining,
      trialEndsAt: subdomain.trialEndsAt,
      subscriptionEndsAt: subdomain.subscriptionEndsAt,
      village: {
        id: subdomain.id,
        subdomain: subdomain.subdomain,
        villageName: subdomain.villageName,
        villageNameEn: subdomain.villageNameEn,
        contactPerson: subdomain.contactPerson,
        email: subdomain.email,
        phone: subdomain.phone,
        domain,
      },
      whatsapp: {
        number: settings.whatsappNumber || null,
        message,
        url: whatsappUrl,
      },
    });
  } catch (error) {
    console.error('Error fetching subscription status:', error);
    return NextResponse.json(
      { error: 'Failed to fetch subscription status' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { isValid, subdomainId } = await validateSubdomain(request);
    if (!isValid || !subdomainId) {
      return NextResponse.json({ error: 'Invalid subdomain' }, { status: 404 });
    }

    const rateKey = `${subdomainId}:${(session.user as { id?: string }).id || 'anon'}`;
    if (!checkRateLimit(rateKey)) {
      return NextResponse.json(
        { error: 'Too many attempts. Please try again later.' },
        { status: 429 }
      );
    }

    const body = await request.json();
    const code = String(body.code || '').trim().toUpperCase();
    if (!code || code.length < 8) {
      return NextResponse.json({ error: 'Invalid activation code' }, { status: 400 });
    }

    const codeHash = hashActivationCode(code);
    const record = await prisma.subscriptionActivationCode.findFirst({
      where: {
        subdomainId,
        codeHash,
      },
    });

    if (!record) {
      return NextResponse.json(
        { error: 'अवैध कोड. कृपया योग्य अ‍ॅक्टिव्हेशन कोड टाका.' },
        { status: 400 }
      );
    }
    if (record.isRevoked) {
      return NextResponse.json({ error: 'हा कोड रद्द करण्यात आला आहे.' }, { status: 400 });
    }
    if (record.usedAt) {
      return NextResponse.json({ error: 'हा कोड आधीच वापरला गेला आहे.' }, { status: 400 });
    }
    if (record.expiresAt && record.expiresAt < new Date()) {
      return NextResponse.json({ error: 'या कोडची मुदत संपली आहे.' }, { status: 400 });
    }

    const adminId = (session.user as { id?: string }).id || null;

    // MongoDB: unset DateTime fields are "not set", not null — match both.
    // Re-check unused right before write to avoid false "already used".
    const stillFresh = await prisma.subscriptionActivationCode.findFirst({
      where: {
        id: record.id,
        subdomainId,
        isRevoked: false,
        OR: [{ usedAt: null }, { usedAt: { isSet: false } }],
      },
    });

    if (!stillFresh) {
      return NextResponse.json(
        { error: 'हा कोड आधीच वापरला गेला आहे.' },
        { status: 400 }
      );
    }

    // Extend subscription first, then mark code used (so a failed extend
    // does not burn the one-time code).
    const subscriptionEndsAt = await extendSubscription(subdomainId, record.days);

    await prisma.subscriptionActivationCode.update({
      where: { id: record.id },
      data: {
        usedAt: new Date(),
        ...(adminId ? { usedByAdminId: adminId } : {}),
      },
    });

    return NextResponse.json({
      success: true,
      message: 'सब्स्क्रिप्शन यशस्वीरित्या सक्रिय झाले',
      days: record.days,
      subscriptionEndsAt,
      status: 'active',
      hasPremiumAccess: true,
    });
  } catch (error) {
    console.error('Error redeeming activation code:', error);
    return NextResponse.json(
      { error: 'Failed to redeem activation code' },
      { status: 500 }
    );
  }
}
