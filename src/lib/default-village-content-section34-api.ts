import { NextRequest, NextResponse } from 'next/server';
import type { PrismaClient } from '@prisma/client';
import {
  getOrCreateSection3,
  getOrCreateSection4,
  normalizeSection3Payload,
  normalizeSection4Payload,
  saveSection3Payload,
  saveSection4Payload,
  withTplIds,
  type Section3Payload,
  type Section4Payload,
} from '@/lib/default-village-content-section34';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AuthResult =
  | { error: NextResponse; session?: undefined }
  | { error?: undefined; session: any };

function adminId(auth: AuthResult): string | null {
  return (auth.session?.user as { id?: string } | undefined)?.id || null;
}

function idxFromId(id: string, prefix: string): number {
  const n = Number(String(id).replace(prefix, ''));
  return Number.isNaN(n) ? -1 : n;
}

async function handleArrayResource(opts: {
  prisma: PrismaClient;
  request: NextRequest;
  method: string;
  path: string;
  base: string;
  prefix: string;
  requireViewer: () => Promise<AuthResult>;
  requireEditor: () => Promise<AuthResult>;
  load: () => Promise<{ rows: Array<Record<string, unknown>>; save: (rows: Array<Record<string, unknown>>) => Promise<void> }>;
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
      const out = withTplIds(next, prefix);
      return NextResponse.json(out[out.length - 1]);
    }
    if (method === 'PUT') {
      // collection PUT with id in body (impact metrics style)
      const auth = await requireEditor();
      if (auth.error) return auth.error;
      const body = await request.json();
      const id = String(body.id || '');
      const idx = idxFromId(id, prefix);
      if (idx < 0 || !rows[idx]) {
        return NextResponse.json({ error: 'Not found' }, { status: 404 });
      }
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
      const next = rows.filter((_, i) => i !== idx);
      await save(next);
      return NextResponse.json({ success: true });
    }
  }

  // /resource/:id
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
    const next = rows.filter((_, i) => i !== idx);
    await save(next);
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: 'Method not allowed' }, { status: 405 });
}

export async function handleSection34Resources(opts: {
  prisma: PrismaClient;
  request: NextRequest;
  path: string;
  method: string;
  requireViewer: () => Promise<AuthResult>;
  requireEditor: () => Promise<AuthResult>;
}): Promise<NextResponse | null> {
  const { prisma, request, path, method, requireViewer, requireEditor } = opts;

  const makeS3 = (key: keyof Section3Payload) => async () => {
    const doc = await getOrCreateSection3(prisma);
    return {
      rows: [...((doc.payload[key] as Array<Record<string, unknown>>) || [])],
      save: async (rows: Array<Record<string, unknown>>) => {
        const fresh = await getOrCreateSection3(prisma);
        const payload: Section3Payload = normalizeSection3Payload({
          ...fresh.payload,
          [key]: rows,
        });
        // admin id filled by calling saveSection3 after auth in handleArray — use last editor from session via null OK
        await saveSection3Payload(prisma, payload, null);
      },
    };
  };

  const makeS4 = (key: 'schemes' | 'wardCoverage' | 'beneficiaryStories') => async () => {
    const doc = await getOrCreateSection4(prisma);
    return {
      rows: [...((doc.payload[key] as Array<Record<string, unknown>>) || [])],
      save: async (rows: Array<Record<string, unknown>>) => {
        const fresh = await getOrCreateSection4(prisma);
        const payload: Section4Payload = normalizeSection4Payload({
          ...fresh.payload,
          [key]: rows,
        });
        await saveSection4Payload(prisma, payload, null);
      },
    };
  };

  const projects = await handleArrayResource({
    prisma,
    request,
    method,
    path,
    base: 'projects',
    prefix: 'tpl-project-',
    requireViewer,
    requireEditor,
    load: makeS3('projects'),
  });
  if (projects) return projects;

  const beforeAfter = await handleArrayResource({
    prisma,
    request,
    method,
    path,
    base: 'before-after-gallery',
    prefix: 'tpl-ba-',
    requireViewer,
    requireEditor,
    load: makeS3('beforeAfter'),
  });
  if (beforeAfter) return beforeAfter;

  const sankalp = await handleArrayResource({
    prisma,
    request,
    method,
    path,
    base: 'sankalp-items',
    prefix: 'tpl-sankalp-',
    requireViewer,
    requireEditor,
    load: makeS3('sankalp'),
  });
  if (sankalp) return sankalp;

  const impact = await handleArrayResource({
    prisma,
    request,
    method,
    path,
    base: 'impact-dashboard-metrics',
    prefix: 'tpl-impact-',
    requireViewer,
    requireEditor,
    load: makeS3('impactMetrics'),
  });
  if (impact) return impact;

  const schemes = await handleArrayResource({
    prisma,
    request,
    method,
    path,
    base: 'government-schemes',
    prefix: 'tpl-scheme-',
    requireViewer,
    requireEditor,
    load: makeS4('schemes'),
  });
  if (schemes) return schemes;

  const wards = await handleArrayResource({
    prisma,
    request,
    method,
    path,
    base: 'ward-coverage',
    prefix: 'tpl-ward-',
    requireViewer,
    requireEditor,
    load: makeS4('wardCoverage'),
  });
  if (wards) return wards;

  const stories = await handleArrayResource({
    prisma,
    request,
    method,
    path,
    base: 'beneficiary-stories',
    prefix: 'tpl-story-',
    requireViewer,
    requireEditor,
    load: makeS4('beneficiaryStories'),
  });
  if (stories) return stories;

  // Application process is a singleton config
  if (path === 'application-process') {
    if (method === 'GET') {
      const auth = await requireViewer();
      if (auth.error) return auth.error;
      const doc = await getOrCreateSection4(prisma);
      return NextResponse.json({
        id: 'tpl-application-process',
        ...(doc.payload.applicationProcess || {}),
      });
    }
    if (method === 'POST' || method === 'PUT') {
      const auth = await requireEditor();
      if (auth.error) return auth.error;
      const body = await request.json();
      const doc = await getOrCreateSection4(prisma);
      const { id: _id, ...rest } = body as Record<string, unknown>;
      const payload = normalizeSection4Payload({
        ...doc.payload,
        applicationProcess: { ...(doc.payload.applicationProcess || {}), ...rest },
      });
      await saveSection4Payload(prisma, payload, adminId(auth));
      return NextResponse.json({
        id: 'tpl-application-process',
        ...payload.applicationProcess,
      });
    }
  }

  return null;
}
