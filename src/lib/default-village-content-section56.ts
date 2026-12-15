import type { Prisma, PrismaClient } from '@prisma/client';
import type { SubdomainSeedShape } from '@/lib/governance-default-seed';

export const SECTION5_KEY = 'section5';
export const SECTION6_KEY = 'section6';

function asJson(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

function asArray(v: unknown): Array<Record<string, unknown>> {
  return Array.isArray(v) ? (v as Array<Record<string, unknown>>) : [];
}

export type Section5Payload = {
  meetingNotifications: Array<Record<string, unknown>>;
  circulars: Array<Record<string, unknown>>;
  importantDeadlines: Array<Record<string, unknown>>;
  downloadableFiles: Array<Record<string, unknown>>;
  calendarEvents: Array<Record<string, unknown>>;
  communications: Array<Record<string, unknown>>;
  gramSabhaMeetings: Array<Record<string, unknown>>;
};

export type Section6Payload = {
  waterSanitation: { snapshot: Record<string, unknown> | null; facilities: Array<Record<string, unknown>> };
  roadsLighting: { snapshot: Record<string, unknown> | null; facilities: Array<Record<string, unknown>> };
  educationHealth: { snapshot: Record<string, unknown> | null; facilities: Array<Record<string, unknown>> };
  facilities: Array<Record<string, unknown>>;
  infrastructureFacilities: Array<Record<string, unknown>>;
  smartVillageMetrics: Array<Record<string, unknown>>;
  serviceStatusItems: Array<Record<string, unknown>>;
  infrastructurePageSettings: Record<string, unknown> | null;
};

const today = () => new Date().toISOString().slice(0, 10);

export const BUILTIN_SECTION5: Section5Payload = {
  meetingNotifications: [
    {
      title: 'मासिक ग्रामसभा',
      titleEn: 'Monthly Gram Sabha',
      type: 'gram-sabha',
      date: today(),
      time: '10:00',
      venue: 'ग्रामपंचायत सभागृह',
      venueEn: 'GP Hall',
      agenda: ['बजेट आढावा'],
      agendaEn: ['Budget review'],
      status: 'upcoming',
      priority: 'high',
      attendees: 0,
      quorum: 50,
      documents: [],
      lastUpdated: today(),
      isActive: true,
      order: 0,
    },
  ],
  circulars: [
    {
      title: 'कार्यालयीन परिपत्रक',
      titleEn: 'Office Circular',
      type: 'circular',
      department: 'ग्रामपंचायत',
      departmentEn: 'Gram Panchayat',
      number: 'GP/001',
      date: today(),
      priority: 'medium',
      status: 'active',
      description: 'सामान्य सूचना',
      descriptionEn: 'General notice',
      content: 'तपशील',
      contentEn: 'Details',
      attachments: [],
      issuedBy: 'सरपंच',
      issuedByEn: 'Sarpanch',
      lastUpdated: today(),
      isActive: true,
      order: 0,
    },
  ],
  importantDeadlines: [],
  downloadableFiles: [],
  calendarEvents: [],
  communications: [],
  gramSabhaMeetings: [
    {
      date: today(),
      agenda: 'मासिक बैठक',
      agendaEn: 'Monthly meeting',
      attendanceCount: 40,
      quorumMet: true,
      resolutions: [],
      documents: [],
      isActive: true,
    },
  ],
};

export const BUILTIN_SECTION6: Section6Payload = {
  waterSanitation: {
    snapshot: null,
    facilities: [
      {
        title: 'पाणीपुरवठा योजना',
        titleEn: 'Water supply scheme',
        category: 'पाणी',
        status: 'सक्रिय',
        statusEn: 'Active',
        location: 'गाव',
        locationEn: 'Village',
        capacity: '—',
        capacityEn: '—',
        updatedOn: today(),
        contactNumber: '',
        contactLabel: 'संपर्क',
        contactLabelEn: 'Contact',
        actionLabel: 'तपशील',
        actionLabelEn: 'Details',
        order: 0,
        isActive: true,
      },
    ],
  },
  roadsLighting: { snapshot: null, facilities: [] },
  educationHealth: { snapshot: null, facilities: [] },
  facilities: [
    {
      name: 'वाचनालय',
      nameEn: 'Library',
      description: 'ग्राम वाचनालय',
      descriptionEn: 'Village library',
      category: 'अन्य',
      type: 'library',
      location: 'गाव',
      isActive: true,
    },
  ],
  infrastructureFacilities: [],
  smartVillageMetrics: [
    {
      title: 'वीज उपलब्धता',
      titleEn: 'Power availability',
      type: 'electricity',
      status: 'उपलब्ध',
      statusEn: 'Available',
      uptime: 95,
      order: 0,
      isActive: true,
    },
  ],
  serviceStatusItems: [],
  infrastructurePageSettings: null,
};

export function normalizeSection5Payload(raw: unknown): Section5Payload {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  if (!Object.keys(p).length) return { ...BUILTIN_SECTION5 };
  return {
    meetingNotifications: asArray(p.meetingNotifications),
    circulars: asArray(p.circulars),
    importantDeadlines: asArray(p.importantDeadlines),
    downloadableFiles: asArray(p.downloadableFiles),
    calendarEvents: asArray(p.calendarEvents),
    communications: asArray(p.communications),
    gramSabhaMeetings: asArray(p.gramSabhaMeetings),
  };
}

export function normalizeSection6Payload(raw: unknown): Section6Payload {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  if (!Object.keys(p).length) return structuredClone(BUILTIN_SECTION6);

  const nest = (key: string) => {
    const v = p[key];
    if (v && typeof v === 'object') {
      const o = v as Record<string, unknown>;
      return {
        snapshot:
          o.snapshot && typeof o.snapshot === 'object'
            ? (o.snapshot as Record<string, unknown>)
            : null,
        facilities: asArray(o.facilities),
      };
    }
    return { snapshot: null, facilities: [] as Array<Record<string, unknown>> };
  };

  return {
    waterSanitation: nest('waterSanitation'),
    roadsLighting: nest('roadsLighting'),
    educationHealth: nest('educationHealth'),
    facilities: asArray(p.facilities),
    infrastructureFacilities: asArray(p.infrastructureFacilities),
    smartVillageMetrics: asArray(p.smartVillageMetrics),
    serviceStatusItems: asArray(p.serviceStatusItems),
    infrastructurePageSettings:
      p.infrastructurePageSettings && typeof p.infrastructurePageSettings === 'object'
        ? (p.infrastructurePageSettings as Record<string, unknown>)
        : null,
  };
}

export async function getOrCreateSection5(prisma: PrismaClient) {
  const existing = await prisma.defaultVillageContent.findUnique({ where: { key: SECTION5_KEY } });
  if (existing) {
    return { ...existing, payload: normalizeSection5Payload(existing.payload) };
  }
  const created = await prisma.defaultVillageContent.create({
    data: { key: SECTION5_KEY, payload: asJson(BUILTIN_SECTION5) },
  });
  return { ...created, payload: BUILTIN_SECTION5 };
}

export async function getOrCreateSection6(prisma: PrismaClient) {
  const existing = await prisma.defaultVillageContent.findUnique({ where: { key: SECTION6_KEY } });
  if (existing) {
    return { ...existing, payload: normalizeSection6Payload(existing.payload) };
  }
  const created = await prisma.defaultVillageContent.create({
    data: { key: SECTION6_KEY, payload: asJson(BUILTIN_SECTION6) },
  });
  return { ...created, payload: structuredClone(BUILTIN_SECTION6) };
}

export async function saveSection5Payload(
  prisma: PrismaClient,
  payload: Section5Payload,
  adminId: string | null
) {
  const normalized = normalizeSection5Payload(payload);
  return prisma.defaultVillageContent.upsert({
    where: { key: SECTION5_KEY },
    create: { key: SECTION5_KEY, payload: asJson(normalized), updatedByAdminId: adminId },
    update: { payload: asJson(normalized), updatedByAdminId: adminId },
  });
}

export async function saveSection6Payload(
  prisma: PrismaClient,
  payload: Section6Payload,
  adminId: string | null
) {
  const normalized = normalizeSection6Payload(payload);
  return prisma.defaultVillageContent.upsert({
    where: { key: SECTION6_KEY },
    create: { key: SECTION6_KEY, payload: asJson(normalized), updatedByAdminId: adminId },
    update: { payload: asJson(normalized), updatedByAdminId: adminId },
  });
}

export function withTplIds<T extends Record<string, unknown>>(
  rows: T[],
  prefix: string
): Array<T & { id: string }> {
  return rows.map((row, i) => ({
    ...row,
    id: typeof row.id === 'string' && row.id.startsWith(prefix) ? row.id : `${prefix}${i}`,
  }));
}

export async function seedSection5DefaultsForSubdomain(
  prisma: PrismaClient,
  s: SubdomainSeedShape
): Promise<void> {
  const { payload } = await getOrCreateSection5(prisma);
  const sid = s.id;

  if (
    (await prisma.meetingNotification.count({ where: { subdomainId: sid } })) === 0 &&
    payload.meetingNotifications.length
  ) {
    for (let i = 0; i < payload.meetingNotifications.length; i++) {
      const m = payload.meetingNotifications[i];
      await prisma.meetingNotification.create({
        data: {
          subdomainId: sid,
          title: String(m.title || ''),
          titleEn: String(m.titleEn || ''),
          type: String(m.type || 'gram-sabha'),
          date: String(m.date || today()),
          time: String(m.time || '10:00'),
          venue: String(m.venue || ''),
          venueEn: String(m.venueEn || ''),
          agenda: (m.agenda as object) || [],
          agendaEn: (m.agendaEn as object) || [],
          status: String(m.status || 'upcoming'),
          priority: String(m.priority || 'medium'),
          attendees: Number(m.attendees || 0),
          quorum: Number(m.quorum || 0),
          documents: (m.documents as object) || [],
          lastUpdated: String(m.lastUpdated || today()),
          isActive: m.isActive !== false,
          order: typeof m.order === 'number' ? m.order : i,
        },
      });
    }
  }

  if ((await prisma.circular.count({ where: { subdomainId: sid } })) === 0 && payload.circulars.length) {
    for (let i = 0; i < payload.circulars.length; i++) {
      const c = payload.circulars[i];
      await prisma.circular.create({
        data: {
          subdomainId: sid,
          title: String(c.title || ''),
          titleEn: String(c.titleEn || ''),
          type: String(c.type || 'circular'),
          department: String(c.department || ''),
          departmentEn: String(c.departmentEn || ''),
          number: String(c.number || ''),
          date: String(c.date || today()),
          priority: String(c.priority || 'medium'),
          status: String(c.status || 'active'),
          description: String(c.description || ''),
          descriptionEn: String(c.descriptionEn || ''),
          content: String(c.content || ''),
          contentEn: String(c.contentEn || ''),
          attachments: (c.attachments as object) || [],
          issuedBy: String(c.issuedBy || ''),
          issuedByEn: String(c.issuedByEn || ''),
          lastUpdated: String(c.lastUpdated || today()),
          isActive: c.isActive !== false,
          order: typeof c.order === 'number' ? c.order : i,
        },
      });
    }
  }

  if (
    (await prisma.gramSabhaMeeting.count({ where: { subdomainId: sid } })) === 0 &&
    payload.gramSabhaMeetings.length
  ) {
    for (const g of payload.gramSabhaMeetings) {
      await prisma.gramSabhaMeeting.create({
        data: {
          subdomainId: sid,
          date: new Date(String(g.date || today())),
          agenda: String(g.agenda || ''),
          agendaEn: String(g.agendaEn || ''),
          attendanceCount: Number(g.attendanceCount || 0),
          quorumMet: Boolean(g.quorumMet),
          resolutions: (g.resolutions as object) || [],
          documents: (g.documents as object) || [],
          isActive: g.isActive !== false,
        },
      });
    }
  }
}

export async function seedSection6DefaultsForSubdomain(
  prisma: PrismaClient,
  s: SubdomainSeedShape
): Promise<void> {
  const { payload } = await getOrCreateSection6(prisma);
  const sid = s.id;

  if (
    (await prisma.waterSanitationFacility.count({ where: { subdomainId: sid } })) === 0 &&
    payload.waterSanitation.facilities.length
  ) {
    for (let i = 0; i < payload.waterSanitation.facilities.length; i++) {
      const f = payload.waterSanitation.facilities[i];
      await prisma.waterSanitationFacility.create({
        data: {
          subdomainId: sid,
          title: String(f.title || ''),
          titleEn: String(f.titleEn || ''),
          category: String(f.category || ''),
          status: String(f.status || ''),
          statusEn: String(f.statusEn || ''),
          location: String(f.location || ''),
          locationEn: String(f.locationEn || ''),
          capacity: String(f.capacity || ''),
          capacityEn: String(f.capacityEn || ''),
          updatedOn: String(f.updatedOn || today()),
          contactNumber: String(f.contactNumber || ''),
          contactLabel: String(f.contactLabel || ''),
          contactLabelEn: String(f.contactLabelEn || ''),
          actionLabel: String(f.actionLabel || ''),
          actionLabelEn: String(f.actionLabelEn || ''),
          order: typeof f.order === 'number' ? f.order : i,
          isActive: f.isActive !== false,
        },
      });
    }
  }

  if ((await prisma.facility.count({ where: { subdomainId: sid } })) === 0 && payload.facilities.length) {
    for (const f of payload.facilities) {
      await prisma.facility.create({
        data: {
          subdomainId: sid,
          name: String(f.name || ''),
          nameEn: String(f.nameEn || ''),
          description: String(f.description || ''),
          descriptionEn: String(f.descriptionEn || ''),
          category: String(f.category || 'अन्य'),
          type: f.type ? String(f.type) : null,
          location: f.location ? String(f.location) : null,
          isActive: f.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.smartVillageMetric.count({ where: { subdomainId: sid } })) === 0 &&
    payload.smartVillageMetrics.length
  ) {
    for (let i = 0; i < payload.smartVillageMetrics.length; i++) {
      const m = payload.smartVillageMetrics[i];
      await prisma.smartVillageMetric.create({
        data: {
          subdomainId: sid,
          title: String(m.title || ''),
          titleEn: String(m.titleEn || ''),
          type: String(m.type || 'other'),
          status: String(m.status || ''),
          statusEn: String(m.statusEn || ''),
          uptime: typeof m.uptime === 'number' ? m.uptime : null,
          order: typeof m.order === 'number' ? m.order : i,
          isActive: m.isActive !== false,
        },
      });
    }
  }
}
