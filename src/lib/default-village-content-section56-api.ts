import { NextRequest, NextResponse } from 'next/server';
import type { PrismaClient } from '@prisma/client';
import {
  getOrCreateSection5,
  getOrCreateSection6,
  normalizeSection5Payload,
  normalizeSection6Payload,
  saveSection5Payload,
  saveSection6Payload,
  withTplIds,
  type Section5Payload,
  type Section6Payload,
} from '@/lib/default-village-content-section56';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AuthResult =
  | { error: NextResponse; session?: undefined }
  | { error?: undefined; session: any };

function idxFromId(id: string, prefix: string): number {
  const n = Number(String(id).replace(prefix, ''));
  return Number.isNaN(n) ? -1 : n;
}

async function handleArrayResource(opts: {
  request: NextRequest;
  method: string;
  path: string;
  base: string;
  prefix: string;
  requireViewer: () => Promise<AuthResult>;
  requireEditor: () => Promise<AuthResult>;
  load: () => Promise<{
    rows: Array<Record<string, unknown>>;
    save: (rows: Array<Record<string, unknown>>) => Promise<void>;
  }>;
}): Promise<NextResponse | null> {
  const { request, method, path, base, prefix, requireViewer, requireEditor, load } = opts;
  if (!(path === base || path.startsWith(base + '/'))) return null;

  const itemId = path.startsWith(base + '/') ? path.slice(base.length + 1) : '';
  const { rows, save } = await load();
  const listed = withTplIds(rows, prefix);

  if (!itemId) {
    if (method === 'GET') {
      const auth = await requireViewer();
      if (auth.error) return auth.error;
      return NextResponse.json(listed);
    }
    if (method === 'POST') {
      const auth = await requireEditor();
      if (auth.error) return auth.error;
      const body = await request.json();
      const { id: _id, ...rest } = body as Record<string, unknown>;
      const next = [...rows, { ...rest, isActive: rest.isActive !== false }];
      await save(next);
      return NextResponse.json(withTplIds(next, prefix).at(-1));
    }
    if (method === 'PUT') {
      const auth = await requireEditor();
      if (auth.error) return auth.error;
      const body = await request.json();
      const idx = idxFromId(String(body.id || ''), prefix);
      if (idx < 0 || !rows[idx]) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      const { id: _id, ...rest } = body as Record<string, unknown>;
      const next = [...rows];
      next[idx] = { ...next[idx], ...rest };
      await save(next);
      return NextResponse.json(withTplIds(next, prefix)[idx]);
    }
    if (method === 'DELETE') {
      const auth = await requireEditor();
      if (auth.error) return auth.error;
      const id = new URL(request.url).searchParams.get('id') || '';
      const idx = idxFromId(id, prefix);
      if (idx < 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });
      await save(rows.filter((_, i) => i !== idx));
      return NextResponse.json({ success: true });
    }
  }

  const idx = idxFromId(itemId, prefix);
  if (method === 'GET') {
    const auth = await requireViewer();
    if (auth.error) return auth.error;
    if (idx < 0 || !listed[idx]) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    return NextResponse.json(listed[idx]);
  }
  if (method === 'PUT') {
    const auth = await requireEditor();
    if (auth.error) return auth.error;
    if (idx < 0 || !rows[idx]) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    const body = await request.json();
    const { id: _id, ...rest } = body as Record<string, unknown>;
    const next = [...rows];
    next[idx] = { ...next[idx], ...rest };
    await save(next);
    return NextResponse.json(withTplIds(next, prefix)[idx]);
  }
  if (method === 'DELETE') {
    const auth = await requireEditor();
    if (auth.error) return auth.error;
    if (idx < 0) return NextResponse.json({ error: 'Not found' }, { status: 404 });
    await save(rows.filter((_, i) => i !== idx));
    return NextResponse.json({ success: true });
  }
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}

async function handleCompositeInfra(opts: {
  request: NextRequest;
  method: string;
  path: string;
  base: string;
  key: 'waterSanitation' | 'roadsLighting' | 'educationHealth';
  prisma: PrismaClient;
  requireViewer: () => Promise<AuthResult>;
  requireEditor: () => Promise<AuthResult>;
}): Promise<NextResponse | null> {
  const { request, method, path, base, key, prisma, requireViewer, requireEditor } = opts;
  if (path !== base) return null;

  if (method === 'GET') {
    const auth = await requireViewer();
    if (auth.error) return auth.error;
    const doc = await getOrCreateSection6(prisma);
    const block = doc.payload[key];
    return NextResponse.json({
      snapshot: block.snapshot,
      facilities: withTplIds(block.facilities, `tpl-${key}-`),
      isDemo: false,
    });
  }

  if (method === 'POST' || method === 'PUT') {
    const auth = await requireEditor();
    if (auth.error) return auth.error;
    const body = await request.json();
    const doc = await getOrCreateSection6(prisma);
    const block = { ...doc.payload[key] };

    if (body.type === 'snapshot') {
      block.snapshot = { ...(block.snapshot || {}), ...(body.payload || body) };
    } else if (body.type === 'facility') {
      const facilities = [...block.facilities];
      if (body.payload?.id || body.id) {
        const id = String(body.payload?.id || body.id);
        const idx = idxFromId(id, `tpl-${key}-`);
        if (idx >= 0 && facilities[idx]) {
          facilities[idx] = { ...facilities[idx], ...(body.payload || body) };
        } else {
          const { id: _id, ...rest } = (body.payload || body) as Record<string, unknown>;
          facilities.push(rest);
        }
      } else {
        const { id: _id, type: _t, payload, ...rest } = body as Record<string, unknown>;
        facilities.push({ ...(payload as object), ...rest });
      }
      block.facilities = facilities;
    } else {
      // raw replace
      if (body.snapshot) block.snapshot = body.snapshot;
      if (Array.isArray(body.facilities)) block.facilities = body.facilities;
    }

    const payload = normalizeSection6Payload({ ...doc.payload, [key]: block });
    await saveSection6Payload(prisma, payload, null);
    return NextResponse.json({
      snapshot: payload[key].snapshot,
      facilities: withTplIds(payload[key].facilities, `tpl-${key}-`),
      isDemo: false,
    });
  }

  if (method === 'DELETE') {
    const auth = await requireEditor();
    if (auth.error) return auth.error;
    const id = new URL(request.url).searchParams.get('id') || '';
    const doc = await getOrCreateSection6(prisma);
    const idx = idxFromId(id, `tpl-${key}-`);
    const facilities = doc.payload[key].facilities.filter((_, i) => i !== idx);
    const payload = normalizeSection6Payload({
      ...doc.payload,
      [key]: { ...doc.payload[key], facilities },
    });
    await saveSection6Payload(prisma, payload, null);
    return NextResponse.json({ success: true });
  }

  return null;
}

export async function handleSection56Resources(opts: {
  prisma: PrismaClient;
  request: NextRequest;
  path: string;
  method: string;
  requireViewer: () => Promise<AuthResult>;
  requireEditor: () => Promise<AuthResult>;
}): Promise<NextResponse | null> {
  const { prisma, request, path, method, requireViewer, requireEditor } = opts;

  const makeS5 = (key: keyof Section5Payload) => async () => {
    const doc = await getOrCreateSection5(prisma);
    return {
      rows: [...((doc.payload[key] as Array<Record<string, unknown>>) || [])],
      save: async (rows: Array<Record<string, unknown>>) => {
        const fresh = await getOrCreateSection5(prisma);
        await saveSection5Payload(
          prisma,
          normalizeSection5Payload({ ...fresh.payload, [key]: rows }),
          null
        );
      },
    };
  };

  const makeS6Arr = (
    key: 'facilities' | 'infrastructureFacilities' | 'smartVillageMetrics' | 'serviceStatusItems'
  ) => async () => {
    const doc = await getOrCreateSection6(prisma);
    return {
      rows: [...((doc.payload[key] as Array<Record<string, unknown>>) || [])],
      save: async (rows: Array<Record<string, unknown>>) => {
        const fresh = await getOrCreateSection6(prisma);
        await saveSection6Payload(
          prisma,
          normalizeSection6Payload({ ...fresh.payload, [key]: rows }),
          null
        );
      },
    };
  };

  const s5Maps: Array<[string, keyof Section5Payload, string]> = [
    ['meeting-notifications', 'meetingNotifications', 'tpl-meet-'],
    ['circulars', 'circulars', 'tpl-circ-'],
    ['important-deadlines', 'importantDeadlines', 'tpl-deadline-'],
    ['downloadable-files', 'downloadableFiles', 'tpl-dl-'],
    ['calendar-events', 'calendarEvents', 'tpl-cal-'],
    ['communications', 'communications', 'tpl-comm-'],
    ['admin/communications', 'communications', 'tpl-comm-'],
    ['gram-sabha/meetings', 'gramSabhaMeetings', 'tpl-gs-'],
  ];

  for (const [base, key, prefix] of s5Maps) {
    const res = await handleArrayResource({
      request,
      method,
      path,
      base,
      prefix,
      requireViewer,
      requireEditor,
      load: makeS5(key),
    });
    if (res) return res;
  }

  for (const [base, key] of [
    ['water-sanitation', 'waterSanitation'],
    ['roads-lighting', 'roadsLighting'],
    ['education-health', 'educationHealth'],
  ] as const) {
    const res = await handleCompositeInfra({
      request,
      method,
      path,
      base,
      key,
      prisma,
      requireViewer,
      requireEditor,
    });
    if (res) return res;
  }

  for (const [base, key, prefix] of [
    ['facilities', 'facilities', 'tpl-fac-'],
    ['infrastructure-facilities', 'infrastructureFacilities', 'tpl-infra-'],
    ['smart-village-metrics', 'smartVillageMetrics', 'tpl-svm-'],
    ['service-status-items', 'serviceStatusItems', 'tpl-ssi-'],
  ] as const) {
    const res = await handleArrayResource({
      request,
      method,
      path,
      base,
      prefix,
      requireViewer,
      requireEditor,
      load: makeS6Arr(key),
    });
    if (res) return res;
  }

  if (path === 'infrastructure-page-settings') {
    if (method === 'GET') {
      const auth = await requireViewer();
      if (auth.error) return auth.error;
      const doc = await getOrCreateSection6(prisma);
      return NextResponse.json({
        id: 'tpl-infra-page',
        ...(doc.payload.infrastructurePageSettings || {}),
      });
    }
    if (method === 'POST' || method === 'PUT') {
      const auth = await requireEditor();
      if (auth.error) return auth.error;
      const body = await request.json();
      const doc = await getOrCreateSection6(prisma);
      const { id: _id, ...rest } = body as Record<string, unknown>;
      const payload = normalizeSection6Payload({
        ...doc.payload,
        infrastructurePageSettings: {
          ...(doc.payload.infrastructurePageSettings || {}),
          ...rest,
        },
      });
      await saveSection6Payload(prisma, payload, null);
      return NextResponse.json({ id: 'tpl-infra-page', ...payload.infrastructurePageSettings });
    }
  }

  return null;
}
