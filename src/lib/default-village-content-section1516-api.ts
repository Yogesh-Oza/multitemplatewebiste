import { NextRequest, NextResponse } from 'next/server';
import type { PrismaClient } from '@prisma/client';
import {
  getOrCreateSection15,
  getOrCreateSection16,
  normalizeSection15Payload,
  normalizeSection16Payload,
  saveSection15Payload,
  saveSection16Payload,
  withTplIds,
  type Section15Payload,
  type Section16Payload,
} from '@/lib/default-village-content-section1516';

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
  allowPatch?: boolean;
}): Promise<NextResponse | null> {
  const {
    request,
    method: rawMethod,
    path,
    base,
    prefix,
    requireViewer,
    requireEditor,
    load,
    allowPatch,
  } = opts;
  if (!(path === base || path.startsWith(base + '/'))) return null;

  const method = allowPatch && rawMethod === 'PATCH' ? 'PUT' : rawMethod;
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

async function handleSingleton(opts: {
  path: string;
  base: string;
  method: string;
  request: NextRequest;
  requireViewer: () => Promise<AuthResult>;
  requireEditor: () => Promise<AuthResult>;
  tplId: string;
  get: () => Promise<Record<string, unknown>>;
  set: (next: Record<string, unknown>) => Promise<void>;
}): Promise<NextResponse | null> {
  if (opts.path !== opts.base) return null;
  const { method, request, requireViewer, requireEditor, tplId, get, set } = opts;
  if (method === 'GET') {
    const auth = await requireViewer();
    if (auth.error) return auth.error;
    const data = await get();
    return NextResponse.json({ id: tplId, ...data });
  }
  if (method === 'POST' || method === 'PUT') {
    const auth = await requireEditor();
    if (auth.error) return auth.error;
    const body = await request.json();
    const { id: _id, ...rest } = body as Record<string, unknown>;
    const current = await get();
    const next = { ...current, ...rest };
    await set(next);
    return NextResponse.json({ id: tplId, ...next });
  }
  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}

export async function handleSection1516Resources(opts: {
  prisma: PrismaClient;
  request: NextRequest;
  path: string;
  method: string;
  requireViewer: () => Promise<AuthResult>;
  requireEditor: () => Promise<AuthResult>;
}): Promise<NextResponse | null> {
  const { prisma, request, path, method, requireViewer, requireEditor } = opts;

  const makeS15Arr = (key: keyof Section15Payload) => async () => {
    const doc = await getOrCreateSection15(prisma);
    const val = doc.payload[key];
    const rows = Array.isArray(val) ? [...(val as Array<Record<string, unknown>>)] : [];
    return {
      rows,
      save: async (nextRows: Array<Record<string, unknown>>) => {
        const fresh = await getOrCreateSection15(prisma);
        await saveSection15Payload(
          prisma,
          normalizeSection15Payload({ ...fresh.payload, [key]: nextRows }),
          null
        );
      },
    };
  };

  const makeS16Arr = (key: keyof Section16Payload) => async () => {
    const doc = await getOrCreateSection16(prisma);
    const val = doc.payload[key];
    const rows = Array.isArray(val) ? [...(val as Array<Record<string, unknown>>)] : [];
    return {
      rows,
      save: async (nextRows: Array<Record<string, unknown>>) => {
        const fresh = await getOrCreateSection16(prisma);
        await saveSection16Payload(
          prisma,
          normalizeSection16Payload({ ...fresh.payload, [key]: nextRows }),
          null
        );
      },
    };
  };

  // Singletons
  {
    const res = await handleSingleton({
      path,
      base: 'office-details',
      method,
      request,
      requireViewer,
      requireEditor,
      tplId: 'tpl-office',
      get: async () => {
        const doc = await getOrCreateSection15(prisma);
        return { ...doc.payload.officeDetails };
      },
      set: async (next) => {
        const fresh = await getOrCreateSection15(prisma);
        await saveSection15Payload(
          prisma,
          normalizeSection15Payload({ ...fresh.payload, officeDetails: next }),
          null
        );
      },
    });
    if (res) return res;
  }
  {
    const res = await handleSingleton({
      path,
      base: 'map-settings',
      method,
      request,
      requireViewer,
      requireEditor,
      tplId: 'tpl-map',
      get: async () => {
        const doc = await getOrCreateSection15(prisma);
        return { ...doc.payload.mapSettings };
      },
      set: async (next) => {
        const fresh = await getOrCreateSection15(prisma);
        await saveSection15Payload(
          prisma,
          normalizeSection15Payload({ ...fresh.payload, mapSettings: next }),
          null
        );
      },
    });
    if (res) return res;
  }
  {
    const res = await handleSingleton({
      path,
      base: 'dashboard/overview',
      method,
      request,
      requireViewer,
      requireEditor,
      tplId: 'tpl-dov',
      get: async () => {
        const doc = await getOrCreateSection16(prisma);
        return { ...doc.payload.overview };
      },
      set: async (next) => {
        const fresh = await getOrCreateSection16(prisma);
        await saveSection16Payload(
          prisma,
          normalizeSection16Payload({ ...fresh.payload, overview: next }),
          null
        );
      },
    });
    if (res) return res;
  }

  const maps: Array<{
    base: string;
    prefix: string;
    load: () => Promise<{
      rows: Array<Record<string, unknown>>;
      save: (rows: Array<Record<string, unknown>>) => Promise<void>;
    }>;
  }> = [
    { base: 'team-members', prefix: 'tpl-tm-', load: makeS15Arr('teamMembers') },
    { base: 'departments', prefix: 'tpl-dept-', load: makeS15Arr('departments') },
    { base: 'volunteer-contacts', prefix: 'tpl-vol-', load: makeS15Arr('volunteers') },
    { base: 'dashboard/kpis', prefix: 'tpl-dkpi-', load: makeS16Arr('kpis') },
    { base: 'dashboard/progress', prefix: 'tpl-dprog-', load: makeS16Arr('progressIndicators') },
    { base: 'dashboard/wards', prefix: 'tpl-dward-', load: makeS16Arr('wards') },
    { base: 'dashboard/achievements', prefix: 'tpl-dach-', load: makeS16Arr('achievements') },
    { base: 'dashboard/content-stats', prefix: 'tpl-dstat-', load: makeS16Arr('contentStats') },
    { base: 'dashboard/activities', prefix: 'tpl-dact-', load: makeS16Arr('activities') },
  ];

  for (const m of maps) {
    const res = await handleArrayResource({
      request,
      method,
      path,
      base: m.base,
      prefix: m.prefix,
      requireViewer,
      requireEditor,
      load: m.load,
      allowPatch: true,
    });
    if (res) return res;
  }

  return null;
}
