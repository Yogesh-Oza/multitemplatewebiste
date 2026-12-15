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
