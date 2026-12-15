import { NextRequest, NextResponse } from 'next/server';
import type { PrismaClient } from '@prisma/client';
import { DEFAULT_RTI_CLAUSES } from '@/lib/rti-default-clauses';
import {
  getOrCreateSection7,
  getOrCreateSection8,
  normalizeSection7Payload,
  normalizeSection8Payload,
  saveSection7Payload,
  saveSection8Payload,
  withTplIds,
  type Section7Payload,
  type Section8Payload,
} from '@/lib/default-village-content-section78';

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
  /** Treat PATCH like PUT for village APIs that use PATCH */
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

  const method =
    allowPatch && rawMethod === 'PATCH' ? 'PUT' : rawMethod;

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

export async function handleSection78Resources(opts: {
  prisma: PrismaClient;
  request: NextRequest;
  path: string;
  method: string;
  requireViewer: () => Promise<AuthResult>;
  requireEditor: () => Promise<AuthResult>;
}): Promise<NextResponse | null> {
  const { prisma, request, path, method, requireViewer, requireEditor } = opts;

  const makeS7 = (key: keyof Section7Payload) => async () => {
    const doc = await getOrCreateSection7(prisma);
    return {
      rows: [...((doc.payload[key] as Array<Record<string, unknown>>) || [])],
      save: async (rows: Array<Record<string, unknown>>) => {
        const fresh = await getOrCreateSection7(prisma);
        await saveSection7Payload(
          prisma,
          normalizeSection7Payload({ ...fresh.payload, [key]: rows }),
          null
        );
      },
    };
  };

  const makeS8Arr = (key: 'citizenServices' | 'complaints') => async () => {
    const doc = await getOrCreateSection8(prisma);
    return {
      rows: [...((doc.payload[key] as Array<Record<string, unknown>>) || [])],
      save: async (rows: Array<Record<string, unknown>>) => {
        const fresh = await getOrCreateSection8(prisma);
        await saveSection8Payload(
          prisma,
          normalizeSection8Payload({ ...fresh.payload, [key]: rows }),
          null
        );
      },
    };
  };

  // --- income-expense ---
  {
    const res = await handleArrayResource({
      request,
      method,
      path,
      base: 'income-expense',
      prefix: 'tpl-ie-',
      requireViewer,
      requireEditor,
      load: makeS7('incomeExpense'),
    });
    if (res) return res;
  }

  // --- RTI disclosures ---
  {
    const res = await handleArrayResource({
      request,
      method,
      path,
      base: 'rti/disclosures',
      prefix: 'tpl-rti-',
      requireViewer,
      requireEditor,
      load: makeS7('rtiItems'),
      allowPatch: true,
    });
    if (res) return res;
  }

  // --- RTI seed-defaults ---
  if (path === 'rti/seed-defaults' && method === 'POST') {
    const auth = await requireEditor();
    if (auth.error) return auth.error;
    const doc = await getOrCreateSection7(prisma);
    const existingKeys = new Set(doc.payload.rtiItems.map((r) => String(r.clauseKey || '')));
    let created = 0;
    const next = [...doc.payload.rtiItems];
    for (const c of DEFAULT_RTI_CLAUSES) {
      if (existingKeys.has(c.clauseKey)) continue;
      next.push({
        clauseKey: c.clauseKey,
        titleMr: c.titleMr,
        titleEn: c.titleEn,
        contentMr: '',
        contentEn: '',
        documentUrl: null,
        isMandatory: c.isMandatory,
        complianceStatus: 'pending',
        lastVerifiedAt: null,
        order: next.length,
        isActive: true,
      });
      created += 1;
    }
    await saveSection7Payload(
      prisma,
      normalizeSection7Payload({ ...doc.payload, rtiItems: next }),
      null
    );
    return NextResponse.json({
      created,
      message: created ? `Seeded ${created} clauses` : 'All clauses already present',
    });
  }

  // --- RTI forms ---
  {
    const res = await handleArrayResource({
      request,
      method,
      path,
      base: 'rti/forms',
      prefix: 'tpl-rtif-',
      requireViewer,
      requireEditor,
      load: makeS7('rtiForms'),
      allowPatch: true,
    });
    if (res) return res;
  }

  // --- village-statistics (upsert by year) ---
  if (path === 'village-statistics') {
    if (method === 'GET') {
      const auth = await requireViewer();
      if (auth.error) return auth.error;
      const doc = await getOrCreateSection7(prisma);
      return NextResponse.json(withTplIds(doc.payload.villageStatistics, 'tpl-vs-'));
    }
    if (method === 'POST' || method === 'PUT') {
      const auth = await requireEditor();
      if (auth.error) return auth.error;
      const body = await request.json();
      const year = Number(body.year);
      if (Number.isNaN(year)) {
        return NextResponse.json({ error: 'year is required' }, { status: 400 });
      }
      const doc = await getOrCreateSection7(prisma);
      const rows = [...doc.payload.villageStatistics];
      const idx = rows.findIndex((r) => Number(r.year) === year);
      const nextRow = {
        year,
        population: Number(body.population) || 0,
        voters: Number(body.voters) || 0,
        wards: Number(body.wards) || 0,
        schools: body.schools != null ? Number(body.schools) : null,
        anganwadis: body.anganwadis != null ? Number(body.anganwadis) : null,
        sourceMr: body.sourceMr ?? null,
        sourceEn: body.sourceEn ?? null,
      };
      if (idx >= 0) rows[idx] = { ...rows[idx], ...nextRow };
      else rows.push(nextRow);
      await saveSection7Payload(
        prisma,
        normalizeSection7Payload({ ...doc.payload, villageStatistics: rows }),
        null
      );
      const listed = withTplIds(rows, 'tpl-vs-');
      const outIdx = rows.findIndex((r) => Number(r.year) === year);
      return NextResponse.json(listed[outIdx]);
    }
  }

  // --- citizen-services ---
  {
    const res = await handleArrayResource({
      request,
      method,
      path,
      base: 'citizen-services',
      prefix: 'tpl-cs-',
      requireViewer,
      requireEditor,
      load: makeS8Arr('citizenServices'),
      allowPatch: true,
    });
    if (res) return res;
  }

  // --- complaints ---
  {
    const res = await handleArrayResource({
      request,
      method,
      path,
      base: 'complaints',
      prefix: 'tpl-cmp-',
      requireViewer,
      requireEditor,
      load: makeS8Arr('complaints'),
    });
    if (res) return res;
  }

  // --- QR settings (singleton) ---
  if (path === 'qr-code-settings') {
    if (method === 'GET') {
      const auth = await requireViewer();
      if (auth.error) return auth.error;
      const doc = await getOrCreateSection8(prisma);
      return NextResponse.json({ id: 'tpl-qr', ...doc.payload.qrSettings });
    }
    if (method === 'POST' || method === 'PUT') {
      const auth = await requireEditor();
      if (auth.error) return auth.error;
      const body = await request.json();
      const doc = await getOrCreateSection8(prisma);
      const { id: _id, ...rest } = body as Record<string, unknown>;
      const qrSettings = { ...doc.payload.qrSettings, ...rest };
      await saveSection8Payload(
        prisma,
        normalizeSection8Payload({ ...doc.payload, qrSettings }),
        null
      );
      return NextResponse.json({ id: 'tpl-qr', ...qrSettings });
    }
  }

  return null;
}
