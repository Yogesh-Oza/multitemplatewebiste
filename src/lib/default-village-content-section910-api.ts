import { NextRequest, NextResponse } from 'next/server';
import type { PrismaClient } from '@prisma/client';
import {
  getOrCreateSection9,
  getOrCreateSection10,
  normalizeSection9Payload,
  normalizeSection10Payload,
  saveSection9Payload,
  saveSection10Payload,
  withTplIds,
  type Section9Payload,
  type Section10Payload,
} from '@/lib/default-village-content-section910';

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

export async function handleSection910Resources(opts: {
  prisma: PrismaClient;
  request: NextRequest;
  path: string;
  method: string;
  requireViewer: () => Promise<AuthResult>;
  requireEditor: () => Promise<AuthResult>;
}): Promise<NextResponse | null> {
  const { prisma, request, path, method, requireViewer, requireEditor } = opts;

  const makeS9 = (key: keyof Section9Payload) => async () => {
    const doc = await getOrCreateSection9(prisma);
    return {
      rows: [...((doc.payload[key] as Array<Record<string, unknown>>) || [])],
      save: async (rows: Array<Record<string, unknown>>) => {
        const fresh = await getOrCreateSection9(prisma);
        await saveSection9Payload(
          prisma,
          normalizeSection9Payload({ ...fresh.payload, [key]: rows }),
          null
        );
      },
    };
  };

  const makeS10 = (key: keyof Section10Payload) => async () => {
    const doc = await getOrCreateSection10(prisma);
    return {
      rows: [...((doc.payload[key] as Array<Record<string, unknown>>) || [])],
      save: async (rows: Array<Record<string, unknown>>) => {
        const fresh = await getOrCreateSection10(prisma);
        await saveSection10Payload(
          prisma,
          normalizeSection10Payload({ ...fresh.payload, [key]: rows }),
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
    allowPatch?: boolean;
  }> = [
    { base: 'history-cards', prefix: 'tpl-hc-', load: makeS9('historyCards') },
    { base: 'timeline-items', prefix: 'tpl-ti-', load: makeS9('timelineItems') },
    { base: 'cultural-heritage', prefix: 'tpl-ch-', load: makeS9('culturalHeritage') },
    { base: 'programs', prefix: 'tpl-prog-', load: makeS9('programs') },
    { base: 'gallery', prefix: 'tpl-gal-', load: makeS9('gallery') },
    { base: 'fpo-groups', prefix: 'tpl-fpo-', load: makeS9('fpoGroups'), wrapKey: 'groups' },
    {
      base: 'job-opportunities',
      prefix: 'tpl-job-',
      load: makeS10('jobOpportunities'),
      wrapKey: 'jobs',
    },
    { base: 'tenders', prefix: 'tpl-tnd-', load: makeS10('tenders'), wrapKey: 'tenders' },
    {
      base: 'training-programs',
      prefix: 'tpl-trn-',
      load: makeS10('trainingPrograms'),
      wrapKey: 'programs',
    },
    {
      base: 'village-talent',
      prefix: 'tpl-tal-',
      load: makeS10('villageTalents'),
      wrapKey: 'talents',
    },
    { base: 'employment', prefix: 'tpl-emp-', load: makeS10('employmentEntries') },
    {
      base: 'employment-contact',
      prefix: 'tpl-empc-',
      load: makeS10('employmentContacts'),
    },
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
