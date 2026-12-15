import { NextRequest, NextResponse } from 'next/server';
import type { PrismaClient } from '@prisma/client';
import {
  getOrCreateSection11,
  getOrCreateSection12,
  normalizeSection11Payload,
  normalizeSection12Payload,
  saveSection11Payload,
  saveSection12Payload,
  withTplIds,
  type Section11Payload,
  type Section12Payload,
} from '@/lib/default-village-content-section1112';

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
  wrapKey?: string;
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
    wrapKey,
  } = opts;
  if (!(path === base || path.startsWith(base + '/'))) return null;

  const method = allowPatch && rawMethod === 'PATCH' ? 'PUT' : rawMethod;
  const itemId = path.startsWith(base + '/') ? path.slice(base.length + 1) : '';
  const { rows, save } = await load();
  const listed = withTplIds(rows, prefix);

  const wrap = (data: unknown) => (wrapKey ? { [wrapKey]: data, isDemo: false } : data);

  if (!itemId) {
    if (method === 'GET') {
      const auth = await requireViewer();
      if (auth.error) return auth.error;
      return NextResponse.json(wrap(listed));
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

export async function handleSection1112Resources(opts: {
  prisma: PrismaClient;
  request: NextRequest;
  path: string;
  method: string;
  requireViewer: () => Promise<AuthResult>;
  requireEditor: () => Promise<AuthResult>;
}): Promise<NextResponse | null> {
  const { prisma, request, path, method, requireViewer, requireEditor } = opts;

  const makeS11 = (key: keyof Section11Payload) => async () => {
    const doc = await getOrCreateSection11(prisma);
    return {
      rows: [...((doc.payload[key] as Array<Record<string, unknown>>) || [])],
      save: async (rows: Array<Record<string, unknown>>) => {
        const fresh = await getOrCreateSection11(prisma);
        await saveSection11Payload(
          prisma,
          normalizeSection11Payload({ ...fresh.payload, [key]: rows }),
          null
        );
      },
    };
  };

  const makeS12 = (key: keyof Section12Payload) => async () => {
    const doc = await getOrCreateSection12(prisma);
    const val = doc.payload[key];
    const rows = Array.isArray(val) ? [...(val as Array<Record<string, unknown>>)] : [];
    return {
      rows,
      save: async (nextRows: Array<Record<string, unknown>>) => {
        const fresh = await getOrCreateSection12(prisma);
        await saveSection12Payload(
          prisma,
          normalizeSection12Payload({ ...fresh.payload, [key]: nextRows }),
          null
        );
      },
    };
  };

  const maps: Array<{
    base: string;
    prefix: string;
    load: () => Promise<{
      rows: Array<Record<string, unknown>>;
      save: (rows: Array<Record<string, unknown>>) => Promise<void>;
    }>;
    wrapKey?: string;
  }> = [
    { base: 'schools', prefix: 'tpl-sch-', load: makeS11('schools'), wrapKey: 'schools' },
    {
      base: 'scholarship-schemes',
      prefix: 'tpl-schp-',
      load: makeS11('scholarships'),
      wrapKey: 'schemes',
    },
    {
      base: 'career-guidance',
      prefix: 'tpl-cg-',
      load: makeS11('careerGuidance'),
      wrapKey: 'sessions',
    },
    {
      base: 'nss-activities',
      prefix: 'tpl-nss-',
      load: makeS11('nssActivities'),
      wrapKey: 'activities',
    },
    {
      base: 'student-achievements',
      prefix: 'tpl-ach-',
      load: makeS11('studentAchievements'),
      wrapKey: 'achievements',
    },
    {
      base: 'youth-success-stories',
      prefix: 'tpl-yss-',
      load: makeS11('youthStories'),
      wrapKey: 'stories',
    },
    {
      base: 'education-contact',
      prefix: 'tpl-edc-',
      load: makeS11('educationContacts'),
      wrapKey: 'contacts',
    },
    // Section 12 contacts (helpline / whatsapp / escalation). Complaints stay on section8 remapper.
    { base: 'contacts', prefix: 'tpl-hlp-', load: makeS12('contacts') },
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
      wrapKey: m.wrapKey,
      allowPatch: true,
    });
    if (res) return res;
  }

  return null;
}
