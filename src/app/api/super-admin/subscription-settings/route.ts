import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { canDelete, isSuperAdmin } from '@/lib/auth-helpers';
import {
  DEFAULT_CONTACT_ADDRESS,
  DEFAULT_CONTACT_EMAIL,
  DEFAULT_CONTACT_PHONE,
  DEFAULT_COPYRIGHT_TEXT,
  DEFAULT_SITE_NAME_EN,
  DEFAULT_SITE_NAME_MR,
  DEFAULT_SITE_TAGLINE,
  DEFAULT_SUBSCRIPTION_DAYS,
  DEFAULT_TRIAL_DAYS,
  DEFAULT_WHATSAPP_TEMPLATE,
  getOrCreatePlatformSettings,
} from '@/lib/subscription';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const settings = await getOrCreatePlatformSettings();
    return NextResponse.json(settings);
  } catch (error) {
    console.error('Error fetching subscription settings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch subscription settings' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!canDelete(session)) {
      return NextResponse.json(
        { error: 'Unauthorized: Only super_admin can update settings' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const trialDays = Number(body.trialDays);
    const defaultSubscriptionDays = Number(body.defaultSubscriptionDays);
    const whatsappNumber = String(body.whatsappNumber ?? '').replace(/\D/g, '');
    const whatsappMessageTemplate = String(
      body.whatsappMessageTemplate ?? DEFAULT_WHATSAPP_TEMPLATE
    ).trim();
    const siteNameMr = String(body.siteNameMr ?? DEFAULT_SITE_NAME_MR).trim();
    const siteNameEn = String(body.siteNameEn ?? DEFAULT_SITE_NAME_EN).trim();
    const siteTagline = String(body.siteTagline ?? DEFAULT_SITE_TAGLINE).trim();
    const contactEmail = String(body.contactEmail ?? DEFAULT_CONTACT_EMAIL).trim();
    const contactPhone = String(body.contactPhone ?? DEFAULT_CONTACT_PHONE).trim();
    const contactAddress = String(
      body.contactAddress ?? DEFAULT_CONTACT_ADDRESS
    ).trim();
    const copyrightText = String(
      body.copyrightText ?? DEFAULT_COPYRIGHT_TEXT
    ).trim();

    if (!Number.isFinite(trialDays) || trialDays < 1 || trialDays > 3650) {
      return NextResponse.json(
        { error: 'trialDays must be between 1 and 3650' },
        { status: 400 }
      );
    }
    if (
      !Number.isFinite(defaultSubscriptionDays) ||
      defaultSubscriptionDays < 1 ||
      defaultSubscriptionDays > 3650
    ) {
      return NextResponse.json(
        { error: 'defaultSubscriptionDays must be between 1 and 3650' },
        { status: 400 }
      );
    }
    if (!whatsappMessageTemplate) {
      return NextResponse.json(
        { error: 'whatsappMessageTemplate is required' },
        { status: 400 }
      );
    }
    if (!siteNameMr || !siteNameEn || !contactEmail || !contactPhone || !copyrightText) {
      return NextResponse.json(
        { error: 'Site name, contact email/phone, and copyright are required' },
        { status: 400 }
      );
    }

    await getOrCreatePlatformSettings();

    const settings = await prisma.platformSettings.update({
      where: { key: 'default' },
      data: {
        trialDays: Math.floor(trialDays) || DEFAULT_TRIAL_DAYS,
        defaultSubscriptionDays:
          Math.floor(defaultSubscriptionDays) || DEFAULT_SUBSCRIPTION_DAYS,
        whatsappNumber,
        whatsappMessageTemplate,
        siteNameMr: siteNameMr || DEFAULT_SITE_NAME_MR,
        siteNameEn: siteNameEn || DEFAULT_SITE_NAME_EN,
        siteTagline: siteTagline || DEFAULT_SITE_TAGLINE,
        contactEmail: contactEmail || DEFAULT_CONTACT_EMAIL,
        contactPhone: contactPhone || DEFAULT_CONTACT_PHONE,
        contactAddress: contactAddress || DEFAULT_CONTACT_ADDRESS,
        copyrightText: copyrightText || DEFAULT_COPYRIGHT_TEXT,
      },
    });

    return NextResponse.json(settings);
  } catch (error) {
    console.error('Error updating subscription settings:', error);
    return NextResponse.json(
      { error: 'Failed to update subscription settings' },
      { status: 500 }
    );
  }
}
