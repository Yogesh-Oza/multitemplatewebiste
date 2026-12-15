import type { Prisma, PrismaClient } from '@prisma/client';
import type { SubdomainSeedShape } from '@/lib/governance-default-seed';

export const SECTION9_KEY = 'section9';
export const SECTION10_KEY = 'section10';

function asJson(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

function asArray(v: unknown): Array<Record<string, unknown>> {
  return Array.isArray(v) ? (v as Array<Record<string, unknown>>) : [];
}

export type Section9Payload = {
  historyCards: Array<Record<string, unknown>>;
  timelineItems: Array<Record<string, unknown>>;
  culturalHeritage: Array<Record<string, unknown>>;
  programs: Array<Record<string, unknown>>;
  gallery: Array<Record<string, unknown>>;
  fpoGroups: Array<Record<string, unknown>>;
};

export type Section10Payload = {
  jobOpportunities: Array<Record<string, unknown>>;
  tenders: Array<Record<string, unknown>>;
  trainingPrograms: Array<Record<string, unknown>>;
  villageTalents: Array<Record<string, unknown>>;
  employmentEntries: Array<Record<string, unknown>>;
  employmentContacts: Array<Record<string, unknown>>;
};

const today = () => new Date().toISOString().slice(0, 10);

export const BUILTIN_SECTION9: Section9Payload = {
  historyCards: [
    {
      title: 'गावाची स्थापना',
      titleEn: 'Village founding',
      description: 'गावाचा ऐतिहासिक परिचय',
      descriptionEn: 'Historical introduction of the village',
      gradient: 'from-amber-500 to-orange-600',
      icon: 'History',
      order: 0,
      isActive: true,
    },
  ],
  timelineItems: [
    {
      year: '1950',
      title: 'ग्रामपंचायत स्थापना',
      titleEn: 'GP established',
      description: 'स्थानिक स्वराज्य संस्थेची सुरुवात',
      descriptionEn: 'Local self-government began',
      imageUrl: null,
      side: 'left',
      order: 0,
      isActive: true,
    },
  ],
  culturalHeritage: [
    {
      title: 'ग्राम मंदिर',
      titleEn: 'Village temple',
      description: 'गावातील मुख्य मंदिर',
      descriptionEn: 'Main village temple',
      image: '',
      category: 'heritage',
      isActive: true,
      order: 0,
    },
    {
      title: 'लोकनृत्य परंपरा',
      titleEn: 'Folk dance tradition',
      description: 'स्थानिक लोककला',
      descriptionEn: 'Local folk arts',
      image: '',
      category: 'folk-arts',
      isActive: true,
      order: 1,
    },
  ],
  programs: [
    {
      title: 'गणेशोत्सव',
      titleEn: 'Ganesh Festival',
      description: 'गाव उत्सव',
      descriptionEn: 'Village festival',
      date: today(),
      time: '10:00',
      location: 'ग्रामपंचायत मैदान',
      category: 'सांस्कृतिक',
      imageUrl: null,
      status: 'upcoming',
    },
  ],
  gallery: [
    {
      title: 'जुने गाव दृश्य',
      titleEn: 'Old village view',
      description: 'ऐतिहासिक छायाचित्र',
      descriptionEn: 'Historical photograph',
      type: 'photo',
      mediaUrl: '',
      category: 'virtual-gallery',
      isActive: true,
      order: 0,
    },
  ],
  fpoGroups: [
    {
      name: 'शेतकरी उत्पादक गट',
      nameEn: 'Farmer Producer Group',
      members: 50,
      established: '2020',
      contact: '',
      email: null,
      activities: ['एकत्र विक्री'],
      activitiesEn: ['Collective marketing'],
      achievements: 'डेमो गट',
      achievementsEn: 'Demo group',
      joinUrl: null,
      isActive: true,
      order: 0,
    },
  ],
};

export const BUILTIN_SECTION10: Section10Payload = {
  jobOpportunities: [
    {
      title: 'ग्राम रोजगार मदतनीस',
      titleEn: 'Village employment assistant',
      organization: 'ग्रामपंचायत',
      organizationEn: 'Gram Panchayat',
      location: 'गाव',
      locationEn: 'Village',
      type: 'पूर्णवेळ',
      typeEn: 'Full-time',
      salary: 'नियमित',
      experience: '१ वर्ष',
      experienceEn: '1 year',
      education: '१२वी',
      educationEn: '12th',
      description: 'स्थानिक सहाय्य',
      descriptionEn: 'Local support',
      requirements: [],
      requirementsEn: [],
      postedDate: today(),
      lastDate: today(),
      applicationUrl: null,
      isUrgent: false,
      isActive: true,
      order: 0,
    },
  ],
  tenders: [],
  trainingPrograms: [
    {
      title: 'डिजिटल साक्षरता',
      titleEn: 'Digital literacy',
      description: 'युवक प्रशिक्षण',
      descriptionEn: 'Youth training',
      duration: '१५ दिवस',
      durationEn: '15 days',
      fee: 'मोफत',
      feeEn: 'Free',
      instructor: 'प्रशिक्षक',
      instructorEn: 'Instructor',
      startDate: today(),
      seats: 30,
      enrolled: 0,
      registrationUrl: null,
      isActive: true,
      order: 0,
    },
  ],
  villageTalents: [
    {
      name: 'स्थानिक कारागीर',
      nameEn: 'Local artisan',
      skill: 'हस्तकला',
      skillEn: 'Handicraft',
      experience: '५ वर्ष',
      experienceEn: '5 years',
      rating: 4.5,
      contact: '',
      services: ['दुरुस्ती'],
      servicesEn: ['Repair'],
      isActive: true,
      order: 0,
    },
  ],
  employmentEntries: [
    {
      type: 'farmer-support',
      title: 'पीक सल्ला केंद्र',
      titleEn: 'Crop advisory center',
      organization: 'कृषी विभाग',
      organizationEn: 'Agriculture dept',
      location: 'गाव',
      locationEn: 'Village',
      description: 'शेतकरी सहाय्य',
      descriptionEn: 'Farmer support',
      category: 'farmer-support',
      categoryEn: 'Farmer Support',
      link: null,
      isActive: true,
      order: 0,
    },
    {
      type: 'women-stories',
      title: 'महिला स्वयंसाह्य यशोगाथा',
      titleEn: 'Women SHG success story',
      organization: 'महिला गट',
      organizationEn: 'Women group',
      location: 'गाव',
      locationEn: 'Village',
      description: 'कौशल्य विकास',
      descriptionEn: 'Skill development',
      category: 'women-stories',
      categoryEn: 'Women Stories',
      link: null,
      isActive: true,
      order: 1,
    },
  ],
  employmentContacts: [],
};

export function normalizeSection9Payload(raw: unknown): Section9Payload {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  if (!Object.keys(p).length) return structuredClone(BUILTIN_SECTION9);
  return {
    historyCards: asArray(p.historyCards),
    timelineItems: asArray(p.timelineItems),
    culturalHeritage: asArray(p.culturalHeritage),
    programs: asArray(p.programs),
    gallery: asArray(p.gallery),
    fpoGroups: asArray(p.fpoGroups),
  };
}

export function normalizeSection10Payload(raw: unknown): Section10Payload {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  if (!Object.keys(p).length) return structuredClone(BUILTIN_SECTION10);
  return {
    jobOpportunities: asArray(p.jobOpportunities),
    tenders: asArray(p.tenders),
    trainingPrograms: asArray(p.trainingPrograms),
    villageTalents: asArray(p.villageTalents),
    employmentEntries: asArray(p.employmentEntries),
    employmentContacts: asArray(p.employmentContacts),
  };
}

export async function getOrCreateSection9(prisma: PrismaClient) {
  const existing = await prisma.defaultVillageContent.findUnique({ where: { key: SECTION9_KEY } });
  if (existing) {
    return { ...existing, payload: normalizeSection9Payload(existing.payload) };
  }
  const created = await prisma.defaultVillageContent.create({
    data: { key: SECTION9_KEY, payload: asJson(BUILTIN_SECTION9) },
  });
  return { ...created, payload: structuredClone(BUILTIN_SECTION9) };
}

export async function getOrCreateSection10(prisma: PrismaClient) {
  const existing = await prisma.defaultVillageContent.findUnique({ where: { key: SECTION10_KEY } });
  if (existing) {
    return { ...existing, payload: normalizeSection10Payload(existing.payload) };
  }
  const created = await prisma.defaultVillageContent.create({
    data: { key: SECTION10_KEY, payload: asJson(BUILTIN_SECTION10) },
  });
  return { ...created, payload: structuredClone(BUILTIN_SECTION10) };
}

export async function saveSection9Payload(
  prisma: PrismaClient,
  payload: Section9Payload,
  adminId: string | null
) {
  const normalized = normalizeSection9Payload(payload);
  return prisma.defaultVillageContent.upsert({
    where: { key: SECTION9_KEY },
    create: { key: SECTION9_KEY, payload: asJson(normalized), updatedByAdminId: adminId },
    update: { payload: asJson(normalized), updatedByAdminId: adminId },
  });
}

export async function saveSection10Payload(
  prisma: PrismaClient,
  payload: Section10Payload,
  adminId: string | null
) {
  const normalized = normalizeSection10Payload(payload);
  return prisma.defaultVillageContent.upsert({
    where: { key: SECTION10_KEY },
    create: { key: SECTION10_KEY, payload: asJson(normalized), updatedByAdminId: adminId },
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

export async function seedSection9DefaultsForSubdomain(
  prisma: PrismaClient,
  s: SubdomainSeedShape
): Promise<void> {
  const { payload } = await getOrCreateSection9(prisma);
  const sid = s.id;

  if (
    (await prisma.historyCard.count({ where: { subdomainId: sid } })) === 0 &&
    payload.historyCards.length
  ) {
    for (let i = 0; i < payload.historyCards.length; i++) {
      const row = payload.historyCards[i];
      await prisma.historyCard.create({
        data: {
          subdomainId: sid,
          title: String(row.title || ''),
          titleEn: String(row.titleEn || ''),
          description: String(row.description || ''),
          descriptionEn: String(row.descriptionEn || ''),
          gradient: String(row.gradient || 'from-amber-500 to-orange-600'),
          icon: String(row.icon || 'History'),
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.timelineItem.count({ where: { subdomainId: sid } })) === 0 &&
    payload.timelineItems.length
  ) {
    for (let i = 0; i < payload.timelineItems.length; i++) {
      const row = payload.timelineItems[i];
      await prisma.timelineItem.create({
        data: {
          subdomainId: sid,
          year: String(row.year || ''),
          title: String(row.title || ''),
          titleEn: String(row.titleEn || ''),
          description: String(row.description || ''),
          descriptionEn: String(row.descriptionEn || ''),
          imageUrl: row.imageUrl ? String(row.imageUrl) : null,
          side: String(row.side || 'left'),
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.culturalHeritage.count({ where: { subdomainId: sid } })) === 0 &&
    payload.culturalHeritage.length
  ) {
    for (let i = 0; i < payload.culturalHeritage.length; i++) {
      const row = payload.culturalHeritage[i];
      await prisma.culturalHeritage.create({
        data: {
          subdomainId: sid,
          title: String(row.title || ''),
          titleEn: String(row.titleEn || ''),
          description: String(row.description || ''),
          descriptionEn: String(row.descriptionEn || ''),
          image: String(row.image || ''),
          category: String(row.category || 'heritage'),
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if ((await prisma.program.count({ where: { subdomainId: sid } })) === 0 && payload.programs.length) {
    for (const row of payload.programs) {
      await prisma.program.create({
        data: {
          subdomainId: sid,
          title: String(row.title || ''),
          titleEn: String(row.titleEn || ''),
          description: String(row.description || ''),
          descriptionEn: String(row.descriptionEn || ''),
          date: new Date(String(row.date || today())),
          time: row.time ? String(row.time) : null,
          location: row.location ? String(row.location) : null,
          category: row.category ? String(row.category) : null,
          imageUrl: row.imageUrl ? String(row.imageUrl) : null,
          status: String(row.status || 'upcoming'),
        },
      });
    }
  }

  if ((await prisma.gallery.count({ where: { subdomainId: sid } })) === 0 && payload.gallery.length) {
    for (let i = 0; i < payload.gallery.length; i++) {
      const row = payload.gallery[i];
      await prisma.gallery.create({
        data: {
          subdomainId: sid,
          title: String(row.title || ''),
          titleEn: String(row.titleEn || ''),
          description: String(row.description || ''),
          descriptionEn: String(row.descriptionEn || ''),
          type: String(row.type || 'photo'),
          mediaUrl: String(row.mediaUrl || ''),
          category: row.category ? String(row.category) : null,
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.fPOGroup.count({ where: { subdomainId: sid } })) === 0 &&
    payload.fpoGroups.length
  ) {
    for (let i = 0; i < payload.fpoGroups.length; i++) {
      const row = payload.fpoGroups[i];
      await prisma.fPOGroup.create({
        data: {
          subdomainId: sid,
          name: String(row.name || ''),
          nameEn: String(row.nameEn || ''),
          members: Number(row.members) || 0,
          established: String(row.established || ''),
          contact: String(row.contact || ''),
          email: row.email ? String(row.email) : null,
          activities: (row.activities as object) || [],
          activitiesEn: (row.activitiesEn as object) || [],
          achievements: String(row.achievements || ''),
          achievementsEn: String(row.achievementsEn || ''),
          joinUrl: row.joinUrl ? String(row.joinUrl) : null,
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }
}

export async function seedSection10DefaultsForSubdomain(
  prisma: PrismaClient,
  s: SubdomainSeedShape
): Promise<void> {
  const { payload } = await getOrCreateSection10(prisma);
  const sid = s.id;

  if (
    (await prisma.jobOpportunity.count({ where: { subdomainId: sid } })) === 0 &&
    payload.jobOpportunities.length
  ) {
    for (let i = 0; i < payload.jobOpportunities.length; i++) {
      const row = payload.jobOpportunities[i];
      await prisma.jobOpportunity.create({
        data: {
          subdomainId: sid,
          title: String(row.title || ''),
          titleEn: String(row.titleEn || ''),
          organization: String(row.organization || ''),
          organizationEn: String(row.organizationEn || ''),
          location: String(row.location || ''),
          locationEn: String(row.locationEn || ''),
          type: String(row.type || ''),
          typeEn: String(row.typeEn || ''),
          salary: String(row.salary || ''),
          experience: String(row.experience || ''),
          experienceEn: String(row.experienceEn || ''),
          education: String(row.education || ''),
          educationEn: String(row.educationEn || ''),
          description: String(row.description || ''),
          descriptionEn: String(row.descriptionEn || ''),
          requirements: (row.requirements as object) || [],
          requirementsEn: (row.requirementsEn as object) || [],
          postedDate: String(row.postedDate || today()),
          lastDate: String(row.lastDate || today()),
          applicationUrl: row.applicationUrl ? String(row.applicationUrl) : null,
          isUrgent: Boolean(row.isUrgent),
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if ((await prisma.tender.count({ where: { subdomainId: sid } })) === 0 && payload.tenders.length) {
    for (let i = 0; i < payload.tenders.length; i++) {
      const row = payload.tenders[i];
      await prisma.tender.create({
        data: {
          subdomainId: sid,
          title: String(row.title || ''),
          titleEn: String(row.titleEn || ''),
          description: String(row.description || ''),
          descriptionEn: String(row.descriptionEn || ''),
          value: String(row.value || ''),
          lastDate: String(row.lastDate || today()),
          category: String(row.category || ''),
          categoryEn: String(row.categoryEn || ''),
          requirements: String(row.requirements || ''),
          requirementsEn: String(row.requirementsEn || ''),
          tenderUrl: row.tenderUrl ? String(row.tenderUrl) : null,
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.trainingProgram.count({ where: { subdomainId: sid } })) === 0 &&
    payload.trainingPrograms.length
  ) {
    for (let i = 0; i < payload.trainingPrograms.length; i++) {
      const row = payload.trainingPrograms[i];
      await prisma.trainingProgram.create({
        data: {
          subdomainId: sid,
          title: String(row.title || ''),
          titleEn: String(row.titleEn || ''),
          description: String(row.description || ''),
          descriptionEn: String(row.descriptionEn || ''),
          duration: String(row.duration || ''),
          durationEn: String(row.durationEn || ''),
          fee: String(row.fee || ''),
          feeEn: String(row.feeEn || ''),
          instructor: String(row.instructor || ''),
          instructorEn: String(row.instructorEn || ''),
          startDate: String(row.startDate || today()),
          seats: Number(row.seats) || 0,
          enrolled: Number(row.enrolled) || 0,
          registrationUrl: row.registrationUrl ? String(row.registrationUrl) : null,
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.villageTalent.count({ where: { subdomainId: sid } })) === 0 &&
    payload.villageTalents.length
  ) {
    for (let i = 0; i < payload.villageTalents.length; i++) {
      const row = payload.villageTalents[i];
      await prisma.villageTalent.create({
        data: {
          subdomainId: sid,
          name: String(row.name || ''),
          nameEn: String(row.nameEn || ''),
          skill: String(row.skill || ''),
          skillEn: String(row.skillEn || ''),
          experience: String(row.experience || ''),
          experienceEn: String(row.experienceEn || ''),
          rating: Number(row.rating) || 0,
          contact: String(row.contact || ''),
          services: (row.services as object) || [],
          servicesEn: (row.servicesEn as object) || [],
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.employment.count({ where: { subdomainId: sid } })) === 0 &&
    payload.employmentEntries.length
  ) {
    for (let i = 0; i < payload.employmentEntries.length; i++) {
      const row = payload.employmentEntries[i];
      await prisma.employment.create({
        data: {
          subdomainId: sid,
          type: String(row.type || 'farmer-support'),
          title: String(row.title || ''),
          titleEn: String(row.titleEn || ''),
          organization: String(row.organization || ''),
          organizationEn: String(row.organizationEn || ''),
          location: String(row.location || ''),
          locationEn: String(row.locationEn || ''),
          lastDate: row.lastDate ? new Date(String(row.lastDate)) : null,
          link: row.link ? String(row.link) : null,
          description: String(row.description || ''),
          descriptionEn: String(row.descriptionEn || ''),
          category: String(row.category || row.type || 'farmer-support'),
          categoryEn: String(row.categoryEn || ''),
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  // FPO may already be seeded from section9 — fill-only-when-empty handled there
}
