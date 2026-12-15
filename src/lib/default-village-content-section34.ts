import type { Prisma, PrismaClient } from '@prisma/client';
import type { SubdomainSeedShape } from '@/lib/governance-default-seed';

function asJson(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

export const SECTION3_KEY = 'section3';
export const SECTION4_KEY = 'section4';

export type Section3Payload = {
  projects: Array<Record<string, unknown>>;
  beforeAfter: Array<Record<string, unknown>>;
  sankalp: Array<Record<string, unknown>>;
  impactMetrics: Array<Record<string, unknown>>;
};

export type Section4Payload = {
  schemes: Array<Record<string, unknown>>;
  applicationProcess: Record<string, unknown> | null;
  wardCoverage: Array<Record<string, unknown>>;
  beneficiaryStories: Array<Record<string, unknown>>;
};

export const BUILTIN_SECTION3: Section3Payload = {
  projects: [
    {
      title: 'ग्राम रस्ता सुधारणा',
      titleEn: 'Village Road Improvement',
      description: 'मुख्य रस्त्याची दुरुस्ती आणि डांबरीकरण',
      descriptionEn: 'Main road repair and paving',
      startDate: new Date().toISOString().slice(0, 10),
      status: 'completed',
      budget: 500000,
      category: 'पायाभूत सुविधा',
      categoryEn: 'Infrastructure',
      photosBefore: [],
      photosAfter: [],
      impactMetrics: [{ label: 'लाभार्थी कुटुंबे', value: 120 }],
      isFeatured: true,
      order: 0,
      isActive: true,
    },
    {
      title: 'नळजोडणी विस्तार',
      titleEn: 'Tap Water Extension',
      description: 'नवीन वॉर्डमध्ये नळजोडणी',
      descriptionEn: 'Tap connections in new ward',
      startDate: new Date().toISOString().slice(0, 10),
      status: 'ongoing',
      budget: 350000,
      category: 'पाणी',
      categoryEn: 'Water',
      photosBefore: [],
      photosAfter: [],
      impactMetrics: [],
      isFeatured: false,
      order: 1,
      isActive: true,
    },
    {
      title: 'सौर पथदिवे',
      titleEn: 'Solar Street Lights',
      description: 'सौर पथदिवे बसवणे',
      descriptionEn: 'Install solar street lights',
      startDate: new Date().toISOString().slice(0, 10),
      status: 'upcoming',
      budget: 200000,
      category: 'ऊर्जा',
      categoryEn: 'Energy',
      photosBefore: [],
      photosAfter: [],
      impactMetrics: [],
      isFeatured: false,
      order: 2,
      isActive: true,
    },
  ],
  beforeAfter: [],
  sankalp: [],
  impactMetrics: [
    {
      title: 'पूर्ण प्रकल्प',
      titleEn: 'Completed Projects',
      value: 5,
      target: 10,
      unit: 'प्रकल्प',
      unitEn: 'Projects',
      color: 'green',
      icon: 'CheckCircle',
      order: 0,
      isActive: true,
    },
  ],
};

export const BUILTIN_SECTION4: Section4Payload = {
  schemes: [
    {
      title: 'प्रधानमंत्री आवास योजना',
      titleEn: 'PM Awas Yojana',
      description: 'घरबांधणीसाठी आर्थिक सहाय्य',
      descriptionEn: 'Housing assistance',
      category: 'केंद्र',
      eligibility: 'BPL कुटुंबे',
      eligibilityEn: 'BPL families',
      benefits: 'घरबांधणी अनुदान',
      benefitsEn: 'Housing subsidy',
      documents: 'आधार, रेशन कार्ड',
      documentsEn: 'Aadhaar, ration card',
      applicationProcess: 'ग्रामपंचायत कार्यालयात अर्ज',
      applicationProcessEn: 'Apply at GP office',
      contactInfo: 'ग्रामसेवक',
      contactInfoEn: 'Village officer',
      isActive: true,
      order: 0,
    },
  ],
  applicationProcess: {
    steps: [],
    requiredDocuments: [],
    applicationFormUrl: '',
    sampleFormUrl: '',
    isActive: true,
  },
  wardCoverage: [],
  beneficiaryStories: [],
};

function asArray(v: unknown): Array<Record<string, unknown>> {
  return Array.isArray(v) ? (v as Array<Record<string, unknown>>) : [];
}

export function normalizeSection3Payload(raw: unknown): Section3Payload {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const hasOwn = Object.keys(p).length > 0;
  if (!hasOwn) return { ...BUILTIN_SECTION3 };
  return {
    projects: asArray(p.projects),
    beforeAfter: asArray(p.beforeAfter),
    sankalp: asArray(p.sankalp),
    impactMetrics: asArray(p.impactMetrics),
  };
}

export function normalizeSection4Payload(raw: unknown): Section4Payload {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const hasOwn = Object.keys(p).length > 0;
  if (!hasOwn) return { ...BUILTIN_SECTION4 };
  return {
    schemes: asArray(p.schemes),
    applicationProcess:
      p.applicationProcess && typeof p.applicationProcess === 'object'
        ? (p.applicationProcess as Record<string, unknown>)
        : BUILTIN_SECTION4.applicationProcess,
    wardCoverage: asArray(p.wardCoverage),
    beneficiaryStories: asArray(p.beneficiaryStories),
  };
}

export async function getOrCreateSection3(prisma: PrismaClient) {
  const existing = await prisma.defaultVillageContent.findUnique({
    where: { key: SECTION3_KEY },
  });
  if (existing) {
    return {
      ...existing,
      payload: normalizeSection3Payload(existing.payload),
    };
  }
  const created = await prisma.defaultVillageContent.create({
    data: {
      key: SECTION3_KEY,
      payload: asJson(BUILTIN_SECTION3),
    },
  });
  return { ...created, payload: BUILTIN_SECTION3 };
}

export async function getOrCreateSection4(prisma: PrismaClient) {
  const existing = await prisma.defaultVillageContent.findUnique({
    where: { key: SECTION4_KEY },
  });
  if (existing) {
    return {
      ...existing,
      payload: normalizeSection4Payload(existing.payload),
    };
  }
  const created = await prisma.defaultVillageContent.create({
    data: {
      key: SECTION4_KEY,
      payload: asJson(BUILTIN_SECTION4),
    },
  });
  return { ...created, payload: BUILTIN_SECTION4 };
}

export async function saveSection3Payload(
  prisma: PrismaClient,
  payload: Section3Payload,
  adminId: string | null
) {
  const normalized = normalizeSection3Payload(payload);
  return prisma.defaultVillageContent.upsert({
    where: { key: SECTION3_KEY },
    create: { key: SECTION3_KEY, payload: asJson(normalized), updatedByAdminId: adminId },
    update: { payload: asJson(normalized), updatedByAdminId: adminId },
  });
}

export async function saveSection4Payload(
  prisma: PrismaClient,
  payload: Section4Payload,
  adminId: string | null
) {
  const normalized = normalizeSection4Payload(payload);
  return prisma.defaultVillageContent.upsert({
    where: { key: SECTION4_KEY },
    create: { key: SECTION4_KEY, payload: asJson(normalized), updatedByAdminId: adminId },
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

/** Idempotent seed for section 3 models when empty */
export async function seedSection3DefaultsForSubdomain(
  prisma: PrismaClient,
  s: SubdomainSeedShape
): Promise<void> {
  const { payload } = await getOrCreateSection3(prisma);
  const sid = s.id;

  const projectCount = await prisma.project.count({ where: { subdomainId: sid } });
  if (projectCount === 0 && payload.projects.length) {
    for (let i = 0; i < payload.projects.length; i++) {
      const p = payload.projects[i];
      await prisma.project.create({
        data: {
          subdomainId: sid,
          title: String(p.title || 'प्रकल्प'),
          titleEn: String(p.titleEn || 'Project'),
          description: String(p.description || ''),
          descriptionEn: String(p.descriptionEn || ''),
          startDate: new Date(String(p.startDate || new Date().toISOString())),
          endDate: p.endDate ? new Date(String(p.endDate)) : null,
          status: String(p.status || 'upcoming'),
          budget: typeof p.budget === 'number' ? p.budget : null,
          photosBefore: Array.isArray(p.photosBefore) ? (p.photosBefore as string[]) : [],
          photosAfter: Array.isArray(p.photosAfter) ? (p.photosAfter as string[]) : [],
          impactMetrics: (p.impactMetrics as object) || [],
          category: String(p.category || 'इतर'),
          categoryEn: String(p.categoryEn || 'Other'),
          isFeatured: Boolean(p.isFeatured),
          isActive: p.isActive !== false,
          order: typeof p.order === 'number' ? p.order : i,
        },
      });
    }
  }

  const beforeCount = await prisma.beforeAfterGallery.count({ where: { subdomainId: sid } });
  if (beforeCount === 0 && payload.beforeAfter.length) {
    for (let i = 0; i < payload.beforeAfter.length; i++) {
      const b = payload.beforeAfter[i];
      await prisma.beforeAfterGallery.create({
        data: {
          subdomainId: sid,
          title: String(b.title || ''),
          titleEn: String(b.titleEn || ''),
          beforeImage: String(b.beforeImage || ''),
          afterImage: String(b.afterImage || ''),
          description: String(b.description || ''),
          descriptionEn: String(b.descriptionEn || ''),
          impact: String(b.impact || ''),
          impactEn: String(b.impactEn || ''),
          year: String(b.year || ''),
          cost: String(b.cost || ''),
          category: String(b.category || ''),
          categoryEn: String(b.categoryEn || ''),
          order: typeof b.order === 'number' ? b.order : i,
          isActive: b.isActive !== false,
        },
      });
    }
  }

  const sankalpCount = await prisma.sankalpItem.count({ where: { subdomainId: sid } });
  if (sankalpCount === 0 && payload.sankalp.length) {
    for (let i = 0; i < payload.sankalp.length; i++) {
      const item = payload.sankalp[i];
      await prisma.sankalpItem.create({
        data: {
          subdomainId: sid,
          title: String(item.title || ''),
          titleEn: String(item.titleEn || ''),
          description: String(item.description || ''),
          descriptionEn: String(item.descriptionEn || ''),
          currentValue: Number(item.currentValue || 0),
          targetValue: Number(item.targetValue || 0),
          unit: String(item.unit || ''),
          icon: String(item.icon || 'Target'),
          color: String(item.color || 'from-green-500 to-emerald-600'),
          status: String(item.status || 'pending'),
          priority: String(item.priority || 'medium'),
          order: typeof item.order === 'number' ? item.order : i,
          isActive: item.isActive !== false,
        },
      });
    }
  }

  const impactCount = await prisma.impactDashboardMetric.count({
    where: { subdomainId: sid },
  });
  if (impactCount === 0 && payload.impactMetrics.length) {
    for (let i = 0; i < payload.impactMetrics.length; i++) {
      const m = payload.impactMetrics[i];
      await prisma.impactDashboardMetric.create({
        data: {
          subdomainId: sid,
          title: String(m.title || ''),
          titleEn: String(m.titleEn || ''),
          value: Number(m.value || 0),
          target: Number(m.target || 0),
          unit: String(m.unit || ''),
          unitEn: String(m.unitEn || ''),
          color: String(m.color || 'blue'),
          icon: String(m.icon || 'Target'),
          order: typeof m.order === 'number' ? m.order : i,
          isActive: m.isActive !== false,
        },
      });
    }
  }
}

/** Idempotent seed for section 4 models when empty */
export async function seedSection4DefaultsForSubdomain(
  prisma: PrismaClient,
  s: SubdomainSeedShape
): Promise<void> {
  const { payload } = await getOrCreateSection4(prisma);
  const sid = s.id;

  const schemeCount = await prisma.governmentScheme.count({ where: { subdomainId: sid } });
  if (schemeCount === 0 && payload.schemes.length) {
    for (const sc of payload.schemes) {
      await prisma.governmentScheme.create({
        data: {
          subdomainId: sid,
          title: String(sc.title || ''),
          titleEn: String(sc.titleEn || ''),
          description: String(sc.description || ''),
          descriptionEn: String(sc.descriptionEn || ''),
          category: String(sc.category || ''),
          eligibility: String(sc.eligibility || ''),
          eligibilityEn: String(sc.eligibilityEn || ''),
          benefits: String(sc.benefits || ''),
          benefitsEn: String(sc.benefitsEn || ''),
          documents: String(sc.documents || ''),
          documentsEn: String(sc.documentsEn || ''),
          applicationProcess: String(sc.applicationProcess || ''),
          applicationProcessEn: String(sc.applicationProcessEn || ''),
          contactInfo: String(sc.contactInfo || ''),
          contactInfoEn: String(sc.contactInfoEn || ''),
          website: sc.website ? String(sc.website) : null,
          imageUrl: sc.imageUrl ? String(sc.imageUrl) : null,
          startDate: sc.startDate ? String(sc.startDate) : null,
          endDate: sc.endDate ? String(sc.endDate) : null,
          isActive: sc.isActive !== false,
        },
      });
    }
  }

  const appCount = await prisma.applicationProcessConfig.count({
    where: { subdomainId: sid },
  });
  if (appCount === 0 && payload.applicationProcess) {
    const ap = payload.applicationProcess;
    await prisma.applicationProcessConfig.create({
      data: {
        subdomainId: sid,
        steps: (ap.steps as object) || [],
        requiredDocuments: (ap.requiredDocuments as object) || [],
        applicationFormUrl: ap.applicationFormUrl ? String(ap.applicationFormUrl) : null,
        sampleFormUrl: ap.sampleFormUrl ? String(ap.sampleFormUrl) : null,
        isActive: ap.isActive !== false,
      },
    });
  }

  const wardCount = await prisma.wardCoverageData.count({ where: { subdomainId: sid } });
  if (wardCount === 0 && payload.wardCoverage.length) {
    for (let i = 0; i < payload.wardCoverage.length; i++) {
      const w = payload.wardCoverage[i];
      await prisma.wardCoverageData.create({
        data: {
          subdomainId: sid,
          wardNumber: String(w.wardNumber || ''),
          wardName: String(w.wardName || ''),
          wardNameEn: String(w.wardNameEn || ''),
          totalHouseholds: Number(w.totalHouseholds || 0),
          beneficiaries: Number(w.beneficiaries || 0),
          coveragePercentage: Number(w.coveragePercentage || 0),
          schemes: (w.schemes as object) || [],
          lastUpdated: String(w.lastUpdated || new Date().toISOString().slice(0, 10)),
          order: typeof w.order === 'number' ? w.order : i,
          isActive: w.isActive !== false,
        },
      });
    }
  }

  const storyCount = await prisma.beneficiaryStory.count({ where: { subdomainId: sid } });
  if (storyCount === 0 && payload.beneficiaryStories.length) {
    for (let i = 0; i < payload.beneficiaryStories.length; i++) {
      const st = payload.beneficiaryStories[i];
      await prisma.beneficiaryStory.create({
        data: {
          subdomainId: sid,
          name: String(st.name || ''),
          nameEn: String(st.nameEn || ''),
          age: Number(st.age || 0),
          scheme: String(st.scheme || ''),
          schemeEn: String(st.schemeEn || ''),
          story: String(st.story || ''),
          storyEn: String(st.storyEn || ''),
          impact: String(st.impact || ''),
          impactEn: String(st.impactEn || ''),
          beforeImage: String(st.beforeImage || ''),
          afterImage: String(st.afterImage || ''),
          location: String(st.location || ''),
          locationEn: String(st.locationEn || ''),
          date: String(st.date || ''),
          benefits: (st.benefits as object) || [],
          rating: Number(st.rating || 5),
          isStar: Boolean(st.isStar),
          order: typeof st.order === 'number' ? st.order : i,
          isActive: st.isActive !== false,
        },
      });
    }
  }
}
