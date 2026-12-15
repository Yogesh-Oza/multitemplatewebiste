'use client';

import { useEffect } from 'react';

const PREFIX = '/api/super-admin/default-village-content/resources';

/** Village admin API paths that should hit the platform default-template store instead. */
const REMAP_PREFIXES = [
  '/api/hero-images',
  '/api/homepage-settings',
  '/api/village-info',
  '/api/admin/village-info',
  '/api/news-items',
  '/api/daily-messages',
  '/api/progress-metrics',
  '/api/admin/gr-sections/content',
  '/api/admin/gr-sections/tracker',
  '/api/admin/gr-sections/activity',
  // Section 3–4
  '/api/projects',
  '/api/before-after-gallery',
  '/api/sankalp-items',
  '/api/impact-dashboard-metrics',
  '/api/government-schemes',
  '/api/application-process',
  '/api/ward-coverage',
  '/api/beneficiary-stories',
  // Section 5–6
  '/api/meeting-notifications',
  '/api/circulars',
  '/api/important-deadlines',
  '/api/downloadable-files',
  '/api/calendar-events',
  '/api/communications',
  '/api/admin/communications',
  '/api/gram-sabha/meetings',
  '/api/water-sanitation',
  '/api/roads-lighting',
  '/api/education-health',
  '/api/facilities',
  '/api/infrastructure-facilities',
  '/api/smart-village-metrics',
  '/api/service-status-items',
  '/api/infrastructure-page-settings',
  // Section 7–8
  '/api/income-expense',
  '/api/rti/disclosures',
  '/api/rti/forms',
  '/api/rti/seed-defaults',
  '/api/village-statistics',
  '/api/citizen-services',
  '/api/complaints',
  '/api/qr-code-settings',
  // Section 9–10
  '/api/history-cards',
  '/api/timeline-items',
  '/api/cultural-heritage',
  '/api/programs',
  '/api/gallery',
  '/api/fpo-groups',
  '/api/job-opportunities',
  '/api/tenders',
  '/api/training-programs',
  '/api/village-talent',
  '/api/employment-contact',
  '/api/employment',
  // Section 11–12
  '/api/schools',
  '/api/scholarship-schemes',
  '/api/career-guidance',
  '/api/nss-activities',
  '/api/student-achievements',
  '/api/youth-success-stories',
  '/api/education-contact',
  '/api/contacts',
  // Section 13–14
  '/api/environmental-metrics',
  '/api/green-initiatives',
  '/api/waste-management',
  '/api/water-conservation',
  '/api/adopted-trees',
  '/api/environment-events',
  '/api/environment-contact',
  // Section 15–16
  '/api/office-details',
  '/api/map-settings',
  '/api/team-members',
  '/api/departments',
  '/api/volunteer-contacts',
  '/api/dashboard/overview',
  '/api/dashboard/kpis',
  '/api/dashboard/progress',
  '/api/dashboard/wards',
  '/api/dashboard/achievements',
  '/api/dashboard/content-stats',
  '/api/dashboard/activities',
];

function remapUrl(raw: string): string {
  try {
    const u = new URL(raw, window.location.origin);
    const path = u.pathname;
    for (const p of REMAP_PREFIXES) {
      if (path === p || path.startsWith(p + '/')) {
        const rest = path.slice('/api'.length); // e.g. /hero-images or /admin/village-info
        u.pathname = `${PREFIX}${rest}`;
        return u.pathname + u.search;
      }
    }
  } catch {
    // ignore
  }
  return raw;
}

/**
 * While mounted, redirects Section-1 admin form API calls to the
 * Super Admin default-village-content resource APIs so GrSubsectionEditor
 * can be reused without changing each form.
 */
export function DefaultTemplateApiProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  useEffect(() => {
    const original = window.fetch.bind(window);

    window.fetch = ((input: RequestInfo | URL, init?: RequestInit) => {
      if (typeof input === 'string') {
        const next = remapUrl(input);
        return original(next, init);
      }
      if (input instanceof URL) {
        const next = remapUrl(input.toString());
        return original(next, init);
      }
      if (input instanceof Request) {
        const nextUrl = remapUrl(input.url);
        if (nextUrl !== input.url) {
          return original(new Request(nextUrl, input), init);
        }
      }
      return original(input as RequestInfo, init);
    }) as typeof fetch;

    return () => {
      window.fetch = original;
    };
  }, []);

  return <>{children}</>;
}
