import type { Prisma, PrismaClient } from '@prisma/client';
import type { SubdomainSeedShape } from '@/lib/governance-default-seed';

export const SECTION15_KEY = 'section15';
export const SECTION16_KEY = 'section16';

function asJson(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

function asArray(v: unknown): Array<Record<string, unknown>> {
  return Array.isArray(v) ? (v as Array<Record<string, unknown>>) : [];
}

function asObj(v: unknown, fallback: Record<string, unknown>): Record<string, unknown> {
  return v && typeof v === 'object' && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : { ...fallback };
}

export type Section15Payload = {
  officeDetails: Record<string, unknown>;
  mapSettings: Record<string, unknown>;
  teamMembers: Array<Record<string, unknown>>;
  departments: Array<Record<string, unknown>>;
  volunteers: Array<Record<string, unknown>>;
  feedbackConfig: Record<string, unknown>;
};

export type Section16Payload = {
  overview: Record<string, unknown>;
  kpis: Array<Record<string, unknown>>;
  progressIndicators: Array<Record<string, unknown>>;
  wards: Array<Record<string, unknown>>;
  achievements: Array<Record<string, unknown>>;
  contentStats: Array<Record<string, unknown>>;
  activities: Array<Record<string, unknown>>;
};

export const BUILTIN_SECTION15: Section15Payload = {
  officeDetails: {
    address: 'ग्रामपंचायत कार्यालय, गाव',
    addressEn: 'Gram Panchayat Office, Village',
    phone: '',
    email: '',
    workingHours: 'सकाळी १० ते सायं ५',
    workingHoursEn: '10 AM to 5 PM',
    isActive: true,
  },
  mapSettings: {
    embedUrl: '',
    latitude: null,
    longitude: null,
    isActive: true,
  },
  teamMembers: [],
  departments: [
    {
      name: 'भागीदार NGO',
      nameEn: 'Partner NGO',
      description: 'गाव विकासासाठी सहकार्य',
      descriptionEn: 'Collaboration for village development',
      head: '',
      headEn: '',
      phone: '',
      email: '',
      address: '',
      addressEn: '',
      workingHours: '',
      workingHoursEn: '',
      services: [],
      servicesEn: [],
      imageUrl: '',
      isActive: true,
    },
  ],
  volunteers: [],
  feedbackConfig: { portalEnabled: true },
};

export const BUILTIN_SECTION16: Section16Payload = {
  overview: {
    title: 'माझे गाव, माझी प्रगती',
    titleEn: 'My Village, My Progress',
    subtitle: 'विकास आणि प्रगतीचा डॅशबोर्ड',
    subtitleEn: 'Development & Progress Dashboard',
    description: '',
    descriptionEn: '',
    highlightText: '',
    highlightTextEn: '',
    isActive: true,
  },
  kpis: [
    {
      title: 'लोकसंख्या',
      titleEn: 'Population',
      description: 'गावातील एकूण लोकसंख्या',
      descriptionEn: 'Total village population',
      value: 2500,
      unit: '',
      unitEn: '',
      icon: 'Users',
      color: 'blue',
      order: 0,
      isActive: true,
    },
    {
      title: 'साक्षरता',
      titleEn: 'Literacy',
      description: 'साक्षरता टक्केवारी',
      descriptionEn: 'Literacy percentage',
      value: 78,
      unit: '%',
      unitEn: '%',
      icon: 'Target',
      color: 'green',
      order: 1,
      isActive: true,
    },
  ],
  progressIndicators: [
    {
      title: 'तक्रार निराकरण',
      titleEn: 'Grievance resolution',
      value: 85,
      unit: '%',
      icon: 'CheckCircle2',
      color: 'green',
      order: 0,
      isActive: true,
    },
    {
      title: 'वृक्षारोपण',
      titleEn: 'Tree plantation',
      value: 60,
      unit: '%',
      icon: 'TreePine',
      color: 'green',
      order: 1,
      isActive: true,
    },
  ],
  wards: [
    {
      name: 'वॉर्ड १',
      nameEn: 'Ward 1',
      population: 500,
      households: 120,
      sanitation: 80,
      waterSupply: 75,
      electricity: 90,
      projects: 3,
      complaints: 5,
      resolvedComplaints: 4,
      order: 0,
      isActive: true,
    },
  ],
  achievements: [
    {
      title: 'स्वच्छता पुरस्कार',
      titleEn: 'Sanitation award',
      description: 'गाव स्वच्छता अभियान',
      descriptionEn: 'Village cleanliness drive',
      impact: 'स्वच्छ गाव',
      impactEn: 'Clean village',
      category: 'स्वच्छता',
      categoryEn: 'Sanitation',
      year: String(new Date().getFullYear()),
      icon: 'Award',
      order: 0,
      isActive: true,
    },
  ],
  contentStats: [],
  activities: [],
};

export function normalizeSection15Payload(raw: unknown): Section15Payload {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  if (!Object.keys(p).length) return structuredClone(BUILTIN_SECTION15);
  return {
    officeDetails: asObj(p.officeDetails, BUILTIN_SECTION15.officeDetails),
    mapSettings: asObj(p.mapSettings, BUILTIN_SECTION15.mapSettings),
    teamMembers: asArray(p.teamMembers),
    departments: asArray(p.departments),
    volunteers: asArray(p.volunteers),
    feedbackConfig: asObj(p.feedbackConfig, BUILTIN_SECTION15.feedbackConfig),
  };
}

export function normalizeSection16Payload(raw: unknown): Section16Payload {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  if (!Object.keys(p).length) return structuredClone(BUILTIN_SECTION16);
  return {
    overview: asObj(p.overview, BUILTIN_SECTION16.overview),
    kpis: asArray(p.kpis),
    progressIndicators: asArray(p.progressIndicators),
    wards: asArray(p.wards),
    achievements: asArray(p.achievements),
    contentStats: asArray(p.contentStats),
    activities: asArray(p.activities),
  };
}

export async function getOrCreateSection15(prisma: PrismaClient) {
  const existing = await prisma.defaultVillageContent.findUnique({ where: { key: SECTION15_KEY } });
  if (existing) {
    return { ...existing, payload: normalizeSection15Payload(existing.payload) };
  }
  const created = await prisma.defaultVillageContent.create({
    data: { key: SECTION15_KEY, payload: asJson(BUILTIN_SECTION15) },
  });
  return { ...created, payload: structuredClone(BUILTIN_SECTION15) };
}

export async function getOrCreateSection16(prisma: PrismaClient) {
  const existing = await prisma.defaultVillageContent.findUnique({ where: { key: SECTION16_KEY } });
  if (existing) {
    return { ...existing, payload: normalizeSection16Payload(existing.payload) };
  }
  const created = await prisma.defaultVillageContent.create({
    data: { key: SECTION16_KEY, payload: asJson(BUILTIN_SECTION16) },
  });
  return { ...created, payload: structuredClone(BUILTIN_SECTION16) };
}

export async function saveSection15Payload(
  prisma: PrismaClient,
  payload: Section15Payload,
  adminId: string | null
) {
  const normalized = normalizeSection15Payload(payload);
  return prisma.defaultVillageContent.upsert({
    where: { key: SECTION15_KEY },
    create: { key: SECTION15_KEY, payload: asJson(normalized), updatedByAdminId: adminId },
    update: { payload: asJson(normalized), updatedByAdminId: adminId },
  });
}

export async function saveSection16Payload(
  prisma: PrismaClient,
  payload: Section16Payload,
  adminId: string | null
) {
  const normalized = normalizeSection16Payload(payload);
  return prisma.defaultVillageContent.upsert({
    where: { key: SECTION16_KEY },
    create: { key: SECTION16_KEY, payload: asJson(normalized), updatedByAdminId: adminId },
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

export async function seedSection15DefaultsForSubdomain(
  prisma: PrismaClient,
  s: SubdomainSeedShape
): Promise<void> {
  const { payload } = await getOrCreateSection15(prisma);
  const sid = s.id;

  if ((await prisma.officeDetails.count({ where: { subdomainId: sid } })) === 0) {
    const o = payload.officeDetails;
    await prisma.officeDetails.create({
      data: {
        subdomainId: sid,
        address: String(o.address || ''),
        addressEn: String(o.addressEn || ''),
        phone: String(o.phone || ''),
        email: String(o.email || ''),
        workingHours: String(o.workingHours || ''),
        workingHoursEn: String(o.workingHoursEn || ''),
        isActive: o.isActive !== false,
      },
    });
  }

  if ((await prisma.mapSettings.count({ where: { subdomainId: sid } })) === 0) {
    const m = payload.mapSettings;
    await prisma.mapSettings.create({
      data: {
        subdomainId: sid,
        embedUrl: String(m.embedUrl || ''),
        latitude: m.latitude ? String(m.latitude) : null,
        longitude: m.longitude ? String(m.longitude) : null,
        isActive: m.isActive !== false,
      },
    });
  }

  if (
    (await prisma.teamMember.count({ where: { subdomainId: sid } })) === 0 &&
    payload.teamMembers.length
  ) {
    for (let i = 0; i < payload.teamMembers.length; i++) {
      const row = payload.teamMembers[i];
      await prisma.teamMember.create({
        data: {
          subdomainId: sid,
          name: String(row.name || ''),
          nameEn: String(row.nameEn || ''),
          designation: String(row.designation || ''),
          designationEn: String(row.designationEn || ''),
          phone: String(row.phone || ''),
          email: row.email ? String(row.email) : null,
          imageUrl: row.imageUrl ? String(row.imageUrl) : null,
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.department.count({ where: { subdomainId: sid } })) === 0 &&
    payload.departments.length
  ) {
    for (const row of payload.departments) {
      await prisma.department.create({
        data: {
          subdomainId: sid,
          name: String(row.name || ''),
          nameEn: String(row.nameEn || ''),
          description: String(row.description || ''),
          descriptionEn: String(row.descriptionEn || ''),
          head: String(row.head || ''),
          headEn: String(row.headEn || ''),
          phone: row.phone ? String(row.phone) : null,
          email: row.email ? String(row.email) : null,
          address: row.address ? String(row.address) : null,
          addressEn: row.addressEn ? String(row.addressEn) : null,
          workingHours: row.workingHours ? String(row.workingHours) : null,
          workingHoursEn: row.workingHoursEn ? String(row.workingHoursEn) : null,
          services: Array.isArray(row.services) ? (row.services as string[]) : [],
          servicesEn: Array.isArray(row.servicesEn) ? (row.servicesEn as string[]) : [],
          imageUrl: row.imageUrl ? String(row.imageUrl) : null,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  const existingVolunteers = await prisma.contact.count({
    where: { subdomainId: sid, type: 'volunteer' },
  });
  if (existingVolunteers === 0 && payload.volunteers.length) {
    for (const row of payload.volunteers) {
      await prisma.contact.create({
        data: {
          subdomainId: sid,
          type: 'volunteer',
          name: String(row.name || ''),
          nameEn: String(row.nameEn || ''),
          designation: row.designation ? String(row.designation) : 'स्वयंसेवक',
          designationEn: row.designationEn ? String(row.designationEn) : 'Volunteer',
          phone: row.phone ? String(row.phone) : null,
          email: row.email ? String(row.email) : null,
          isActive: row.isActive !== false,
        },
      });
    }
  }
}

export async function seedSection16DefaultsForSubdomain(
  prisma: PrismaClient,
  s: SubdomainSeedShape
): Promise<void> {
  const { payload } = await getOrCreateSection16(prisma);
  const sid = s.id;

  if ((await prisma.dashboardOverview.count({ where: { subdomainId: sid } })) === 0) {
    const o = payload.overview;
    await prisma.dashboardOverview.create({
      data: {
        subdomainId: sid,
        title: String(o.title || BUILTIN_SECTION16.overview.title),
        titleEn: String(o.titleEn || BUILTIN_SECTION16.overview.titleEn),
        subtitle: String(o.subtitle || BUILTIN_SECTION16.overview.subtitle),
        subtitleEn: String(o.subtitleEn || BUILTIN_SECTION16.overview.subtitleEn),
        description: o.description ? String(o.description) : null,
        descriptionEn: o.descriptionEn ? String(o.descriptionEn) : null,
        highlightText: o.highlightText ? String(o.highlightText) : null,
        highlightTextEn: o.highlightTextEn ? String(o.highlightTextEn) : null,
        isActive: o.isActive !== false,
      },
    });
  }

  if (
    (await prisma.dashboardKpiMetric.count({ where: { subdomainId: sid } })) === 0 &&
    payload.kpis.length
  ) {
    for (let i = 0; i < payload.kpis.length; i++) {
      const row = payload.kpis[i];
      await prisma.dashboardKpiMetric.create({
        data: {
          subdomainId: sid,
          title: String(row.title || ''),
          titleEn: String(row.titleEn || ''),
          description: String(row.description || ''),
          descriptionEn: String(row.descriptionEn || ''),
          value: Number(row.value) || 0,
          unit: row.unit ? String(row.unit) : null,
          unitEn: row.unitEn ? String(row.unitEn) : null,
          icon: String(row.icon || 'Target'),
          color: String(row.color || 'blue'),
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.dashboardProgressIndicator.count({ where: { subdomainId: sid } })) === 0 &&
    payload.progressIndicators.length
  ) {
    for (let i = 0; i < payload.progressIndicators.length; i++) {
      const row = payload.progressIndicators[i];
      await prisma.dashboardProgressIndicator.create({
        data: {
          subdomainId: sid,
          title: String(row.title || ''),
          titleEn: String(row.titleEn || ''),
          value: Number(row.value) || 0,
          unit: String(row.unit || '%'),
          icon: String(row.icon || 'Target'),
          color: String(row.color || 'blue'),
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.dashboardWardComparison.count({ where: { subdomainId: sid } })) === 0 &&
    payload.wards.length
  ) {
    for (let i = 0; i < payload.wards.length; i++) {
      const row = payload.wards[i];
      await prisma.dashboardWardComparison.create({
        data: {
          subdomainId: sid,
          name: String(row.name || ''),
          nameEn: String(row.nameEn || ''),
          population: Number(row.population) || 0,
          households: Number(row.households) || 0,
          sanitation: Number(row.sanitation) || 0,
          waterSupply: Number(row.waterSupply) || 0,
          electricity: Number(row.electricity) || 0,
          projects: Number(row.projects) || 0,
          complaints: Number(row.complaints) || 0,
          resolvedComplaints: Number(row.resolvedComplaints) || 0,
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.dashboardAchievement.count({ where: { subdomainId: sid } })) === 0 &&
    payload.achievements.length
  ) {
    for (let i = 0; i < payload.achievements.length; i++) {
      const row = payload.achievements[i];
      await prisma.dashboardAchievement.create({
        data: {
          subdomainId: sid,
          title: String(row.title || ''),
          titleEn: String(row.titleEn || ''),
          description: String(row.description || ''),
          descriptionEn: String(row.descriptionEn || ''),
          impact: String(row.impact || ''),
          impactEn: String(row.impactEn || ''),
          category: String(row.category || ''),
          categoryEn: String(row.categoryEn || ''),
          year: String(row.year || ''),
          icon: String(row.icon || 'Award'),
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }
}
