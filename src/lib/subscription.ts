import { createHash, randomBytes } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  hasPremiumAccess,
  isFreeApiPath,
  type SubscriptionFields,
  type SubscriptionStatus,
} from '@/lib/subscription-access';

export type { SubscriptionFields, SubscriptionStatus };

export const DEFAULT_TRIAL_DAYS = 90;
export const DEFAULT_SUBSCRIPTION_DAYS = 365;
export const DEFAULT_WHATSAPP_TEMPLATE =
  'नमस्कार, मी {villageName} ({domain}) साठी सब्स्क्रिप्शन खरेदी करू इच्छितो.\n\nसंपर्क: {contactPerson}\nईमेल: {email}\nफोन: {phone}\nSubdomain ID: {subdomainId}';

export const DEFAULT_SITE_NAME_MR = 'महागप.इन';
export const DEFAULT_SITE_NAME_EN = 'MahaGP.in';
export const DEFAULT_SITE_TAGLINE =
  'महाराष्ट्रातील सर्वोत्तम वेबसाइट टेम्प्लेट प्लॅटफॉर्म';
export const DEFAULT_CONTACT_EMAIL = 'info@mahagp.in';
export const DEFAULT_CONTACT_PHONE = '+91 77439 66987';
export const DEFAULT_CONTACT_ADDRESS = 'महाराष्ट्र, भारत';
export const DEFAULT_COPYRIGHT_TEXT = '© {year} MahaGP.in. All rights reserved.';

export function formatCopyrightText(
  template?: string | null,
  year = new Date().getFullYear()
): string {
  const raw = (template || DEFAULT_COPYRIGHT_TEXT).trim() || DEFAULT_COPYRIGHT_TEXT;
  return raw.replace(/\{year\}/gi, String(year));
}

export type PublicPlatformSettings = {
  siteNameMr: string;
  siteNameEn: string;
  siteTagline: string;
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  copyrightText: string;
};

export function toPublicPlatformSettings(settings: {
  siteNameMr?: string | null;
  siteNameEn?: string | null;
  siteTagline?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  contactAddress?: string | null;
  copyrightText?: string | null;
}): PublicPlatformSettings {
  return {
    siteNameMr: settings.siteNameMr || DEFAULT_SITE_NAME_MR,
    siteNameEn: settings.siteNameEn || DEFAULT_SITE_NAME_EN,
    siteTagline: settings.siteTagline || DEFAULT_SITE_TAGLINE,
    contactEmail: settings.contactEmail || DEFAULT_CONTACT_EMAIL,
    contactPhone: settings.contactPhone || DEFAULT_CONTACT_PHONE,
    contactAddress: settings.contactAddress || DEFAULT_CONTACT_ADDRESS,
    copyrightText: formatCopyrightText(settings.copyrightText),
  };
}

export {
  FREE_API_PATH_PREFIXES,
  FREE_GR_SECTION_IDS,
  getDaysRemaining,
  getEffectiveEndDate,
  getSubscriptionStatus,
  hasPremiumAccess,
  isAdminBlocked,
  isFreeAdminRoute,
  isFreeApiPath,
  isFreeAdminNavHref,
} from '@/lib/subscription-access';

function toDate(value?: Date | string | null): Date | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

function getSubdomainSlugFromRequest(request: NextRequest): string | null {
  const subdomainHeader = request.headers.get('x-subdomain');
  if (subdomainHeader) return subdomainHeader;

  const hostname = request.headers.get('host') || '';
  const host = hostname.split(':')[0];
  const parts = host.split('.');
  if (parts.length >= 2 && parts[0] !== 'www' && parts[0] !== 'localhost') {
    return parts[0];
  }
  return null;
}

export async function getOrCreatePlatformSettings() {
  const existing = await prisma.platformSettings.findUnique({
    where: { key: 'default' },
  });
  if (existing) return existing;

  return prisma.platformSettings.create({
    data: {
      key: 'default',
      trialDays: DEFAULT_TRIAL_DAYS,
      defaultSubscriptionDays: DEFAULT_SUBSCRIPTION_DAYS,
      whatsappNumber: '',
      whatsappMessageTemplate: DEFAULT_WHATSAPP_TEMPLATE,
      siteNameMr: DEFAULT_SITE_NAME_MR,
      siteNameEn: DEFAULT_SITE_NAME_EN,
      siteTagline: DEFAULT_SITE_TAGLINE,
      contactEmail: DEFAULT_CONTACT_EMAIL,
      contactPhone: DEFAULT_CONTACT_PHONE,
      contactAddress: DEFAULT_CONTACT_ADDRESS,
      copyrightText: DEFAULT_COPYRIGHT_TEXT,
    },
  });
}

export async function computeTrialEndsAt(from = new Date()): Promise<Date> {
  const settings = await getOrCreatePlatformSettings();
  const ends = new Date(from);
  ends.setDate(ends.getDate() + (settings.trialDays || DEFAULT_TRIAL_DAYS));
  return ends;
}

export function hashActivationCode(plaintext: string): string {
  return createHash('sha256').update(plaintext.trim().toUpperCase()).digest('hex');
}

/** Generates a human-friendly one-time code like GP-A1B2-C3D4-E5F6 */
export function generateActivationCodePlaintext(): string {
  const raw = randomBytes(9).toString('hex').toUpperCase();
  const parts = [raw.slice(0, 4), raw.slice(4, 8), raw.slice(8, 12)];
  return `GP-${parts.join('-')}`;
}

export function fillWhatsAppTemplate(
  template: string,
  vars: Record<string, string>
): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => vars[key] ?? '');
}

export function buildWhatsAppUrl(phoneDigits: string, message: string): string {
  const phone = phoneDigits.replace(/\D/g, '');
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export async function getSubdomainSubscriptionByHost(request: NextRequest) {
  const subdomain = getSubdomainSlugFromRequest(request);
  if (!subdomain || subdomain === 'www' || subdomain === 'mahagp') {
    return null;
  }

  return prisma.subdomain.findUnique({
    where: { subdomain },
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
      isActive: true,
      createdAt: true,
    },
  });
}

/**
 * Blocks mutating API calls for expired tenants on premium resources.
 * Returns a NextResponse to return immediately, or null if allowed.
 */
export async function guardVillageMutation(
  request: NextRequest
): Promise<NextResponse | null> {
  const method = request.method.toUpperCase();
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    return null;
  }

  const pathname = new URL(request.url).pathname;
  if (isFreeApiPath(pathname)) {
    return null;
  }

  const subdomain = getSubdomainSlugFromRequest(request);
  if (!subdomain || subdomain === 'www' || subdomain === 'mahagp') {
    return null;
  }

  const data = await prisma.subdomain.findUnique({
    where: { subdomain },
    select: { id: true, trialEndsAt: true, subscriptionEndsAt: true, isActive: true },
  });

  if (!data || !data.isActive) {
    return NextResponse.json({ error: 'Subdomain not found or inactive' }, { status: 404 });
  }

  if (hasPremiumAccess(data)) {
    return null;
  }

  return NextResponse.json(
    {
      error: 'Subscription required',
      code: 'SUBSCRIPTION_REQUIRED',
      message: 'या वैशिष्ट्यासाठी सब्स्क्रिप्शन आवश्यक आहे',
    },
    { status: 403 }
  );
}

export async function extendSubscription(
  subdomainId: string,
  days: number,
  now = new Date()
): Promise<Date> {
  const current = await prisma.subdomain.findUnique({
    where: { id: subdomainId },
    select: { subscriptionEndsAt: true },
  });

  const currentEnd = toDate(current?.subscriptionEndsAt);
  const base = currentEnd && currentEnd > now ? currentEnd : now;
  const nextEnd = new Date(base);
  nextEnd.setDate(nextEnd.getDate() + days);

  await prisma.subdomain.update({
    where: { id: subdomainId },
    data: { subscriptionEndsAt: nextEnd },
  });

  return nextEnd;
}
