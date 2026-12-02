/**
 * Client-safe subscription access helpers (no Node crypto / Prisma).
 */

export type SubscriptionStatus = 'trial' | 'active' | 'expired' | 'blocked';

export type SubscriptionFields = {
  trialEndsAt?: Date | string | null;
  subscriptionEndsAt?: Date | string | null;
  adminBlockedAt?: Date | string | null;
};

/** Only GR §1 Home stays free without subscription */
export const FREE_GR_SECTION_IDS = new Set(['home']);

function toDate(value?: Date | string | null): Date | null {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function getEffectiveEndDate(subdomain: SubscriptionFields, now = new Date()): Date | null {
  const subEnds = toDate(subdomain.subscriptionEndsAt);
  if (subEnds && subEnds > now) return subEnds;
  if (subEnds) return subEnds;
  return null;
}

/**
 * Premium (paid) access only — trial does NOT unlock locked forms.
 * Only an active subscriptionEndsAt grants full admin editing.
 */
export function isAdminBlocked(subdomain: SubscriptionFields): boolean {
  return Boolean(toDate(subdomain.adminBlockedAt));
}

export function hasPremiumAccess(subdomain: SubscriptionFields, now = new Date()): boolean {
  if (isAdminBlocked(subdomain)) return false;
  const subEnds = toDate(subdomain.subscriptionEndsAt);
  return Boolean(subEnds && now < subEnds);
}

export function getSubscriptionStatus(
  subdomain: SubscriptionFields,
  now = new Date()
): SubscriptionStatus {
  if (isAdminBlocked(subdomain)) return 'blocked';

  const trialEnds = toDate(subdomain.trialEndsAt);
  const subEnds = toDate(subdomain.subscriptionEndsAt);

  if (subEnds && now < subEnds) return 'active';
  // No paid sub yet (or paid expired) — still in free/trial window or fully expired
  if (!subEnds && trialEnds && now < trialEnds) return 'trial';
  if (subEnds && now >= subEnds) return 'expired';
  if (trialEnds && now >= trialEnds) return 'expired';
  return 'trial';
}

/** Days left on paid subscription; 0 if not paid / expired */
export function getDaysRemaining(subdomain: SubscriptionFields, now = new Date()): number {
  const end = toDate(subdomain.subscriptionEndsAt);
  if (!end || end <= now) return 0;
  return Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

/** API path prefixes that may mutate without premium access (Home / Homepage only) */
export const FREE_API_PATH_PREFIXES = [
  '/api/village-info',
  '/api/admin/village-info',
  '/api/homepage-settings',
  '/api/hero-images',
  '/api/leaders',
  '/api/progress-metrics',
  '/api/news-items',
  '/api/daily-messages',
  '/api/qr-code-settings',
  '/api/admin/footer-content',
  '/api/footer-content',
  '/api/admin/gr-sections',
  '/api/admin/subscription',
  '/api/auth',
  '/api/upload',
  '/api/super-admin',
  '/api/subdomain',
  '/api/villages',
  '/api/platform-settings',
];

/**
 * Free admin routes:
 * - /admin/village-info (Homepage)
 * - /admin/gr-sections (index) and /admin/gr-sections/home[/...] only
 * - /admin/profile, /admin/subscription
 * - bare /admin (redirect)
 */
export function isFreeAdminRoute(pathname: string): boolean {
  const path = pathname.split('?')[0].replace(/\/$/, '') || '/';

  if (path === '/admin') return true;
  if (path.startsWith('/admin/village-info')) return true;
  if (path.startsWith('/admin/profile')) return true;
  if (path.startsWith('/admin/subscription')) return true;

  if (path === '/admin/gr-sections') return true;

  const grMatch = path.match(/^\/admin\/gr-sections\/([^/]+)(?:\/|$)/);
  if (grMatch) {
    return FREE_GR_SECTION_IDS.has(grMatch[1]);
  }

  return false;
}

export function isFreeApiPath(pathname: string): boolean {
  const path = pathname.split('?')[0];
  return FREE_API_PATH_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(prefix + '/')
  );
}

/** Sidebar hrefs that stay unlocked without premium */
export function isFreeAdminNavHref(href: string): boolean {
  if (href === '/admin/village-info') return true;
  if (href === '/admin/gr-sections') return true;
  if (href === '/admin/subscription') return true;
  if (href === '/admin/profile') return true;
  return false;
}
