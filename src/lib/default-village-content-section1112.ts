import type { Prisma, PrismaClient } from '@prisma/client';
import type { SubdomainSeedShape } from '@/lib/governance-default-seed';

export const SECTION11_KEY = 'section11';
export const SECTION12_KEY = 'section12';

function asJson(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

function asArray(v: unknown): Array<Record<string, unknown>> {
  return Array.isArray(v) ? (v as Array<Record<string, unknown>>) : [];
}

export type Section11Payload = {
  schools: Array<Record<string, unknown>>;
  scholarships: Array<Record<string, unknown>>;
  careerGuidance: Array<Record<string, unknown>>;
  nssActivities: Array<Record<string, unknown>>;
  studentAchievements: Array<Record<string, unknown>>;
  youthStories: Array<Record<string, unknown>>;
  educationContacts: Array<Record<string, unknown>>;
};

export type Section12Payload = {
  complaints: Array<Record<string, unknown>>;
  contacts: Array<Record<string, unknown>>;
  escalationMatrix: Array<Record<string, unknown>>;
  helplineSettings: Record<string, unknown>;
  feedbackConfig: Record<string, unknown>;
};

const today = () => new Date().toISOString().slice(0, 10);

export const BUILTIN_SECTION11: Section11Payload = {
  schools: [
    {
      name: 'जिल्हा परिषद शाळा',
      nameEn: 'ZP School',
      type: 'प्राथमिक',
      typeEn: 'Primary',
      students: 120,
      teachers: 6,
      classes: '१–७',
      established: '1985',
      contact: '',
      address: 'गाव',
      addressEn: 'Village',
      facilities: [],
      facilitiesEn: [],
      achievements: [],
      achievementsEn: [],
      imageUrl: null,
      isActive: true,
      order: 0,
    },
  ],
  scholarships: [
    {
      name: 'गुणवंत शिष्यवृत्ती',
      nameEn: 'Merit scholarship',
      description: 'गुणवंत विद्यार्थ्यांसाठी',
      descriptionEn: 'For meritorious students',
      amount: '₹5,000',
      eligibility: '७०% गुण',
      eligibilityEn: '70% marks',
      lastDate: today(),
      category: 'merit',
      categoryEn: 'Merit',
      applicationUrl: null,
      isActive: true,
      order: 0,
    },
  ],
  careerGuidance: [
    {
      title: 'करिअर मार्गदर्शन सत्र',
      titleEn: 'Career guidance session',
      description: 'युवकांसाठी मार्गदर्शन',
      descriptionEn: 'Guidance for youth',
      duration: '२ तास',
      durationEn: '2 hours',
      date: today(),
      time: '10:00',
      speaker: 'मार्गदर्शक',
      speakerEn: 'Mentor',
      type: 'workshop',
      typeEn: 'Workshop',
      registrationUrl: null,
      isActive: true,
      order: 0,
    },
  ],
  nssActivities: [
    {
      title: 'स्वच्छता मोहीम',
      titleEn: 'Cleanliness drive',
      description: 'NSS उपक्रम',
      descriptionEn: 'NSS activity',
      date: today(),
      participants: 40,
      impact: 'गाव स्वच्छता',
      impactEn: 'Village cleanliness',
      status: 'completed',
      isActive: true,
      order: 0,
    },
  ],
  studentAchievements: [
    {
      name: 'महिन्याचा विद्यार्थी',
      nameEn: 'Student of the Month',
      class: '८वी',
      classEn: '8th',
      achievement: 'उत्कृष्ट कामगिरी',
      achievementEn: 'Outstanding performance',
      year: String(new Date().getFullYear()),
      category: 'student-of-month',
      categoryEn: 'Student of the Month',
      school: 'ZP School',
      schoolEn: 'ZP School',
      imageUrl: null,
      isActive: true,
      order: 0,
    },
  ],
  youthStories: [
    {
      name: 'स्थानिक युवक',
      nameEn: 'Local youth',
      age: 22,
      story: 'यशोगाथा',
      storyEn: 'Success story',
      achievement: 'उद्योजकता',
      achievementEn: 'Entrepreneurship',
      current: 'व्यवसाय',
      currentEn: 'Business',
      status: 'active',
      imageUrl: null,
      isActive: true,
      order: 0,
    },
  ],
  educationContacts: [
    {
      section: 'education',
      officeName: 'शिक्षण विभाग',
      officeNameEn: 'Education Department',
      phone: '',
      email: null,
      address: 'ग्रामपंचायत कार्यालय',
      addressEn: 'Gram Panchayat Office',
      isActive: true,
    },
  ],
};

export const BUILTIN_SECTION12: Section12Payload = {
  complaints: [
    {
      type: 'complaint',
      subject: 'नमुना तक्रार',
      description: 'डीफॉल्ट टेम्पलेट उदाहरण — गावात सीड होत नाही',
      citizenName: 'Demo Citizen',
      phone: '9000000000',
      email: null,
      status: 'pending',
      priority: 'medium',
      trackingCode: 'DEMO-GP-0001',
      escalatedTo: null,
      history: [{ status: 'pending', date: today(), note: 'Received' }],
      attachments: [],
      isPublic: false,
    },
  ],
  contacts: [
    {
      type: 'helpline',
      name: 'टोल-फ्री हेल्पलाइन',
      nameEn: 'Toll-free helpline',
      designation: 'ग्रामपंचायत',
      designationEn: 'Gram Panchayat',
      phone: '1800-000-000',
      email: null,
      isActive: true,
    },
    {
      type: 'whatsapp',
      name: 'WhatsApp हेल्पलाइन',
      nameEn: 'WhatsApp helpline',
      designation: 'तक्रार कक्ष',
      designationEn: 'Grievance desk',
      phone: '',
      email: null,
      isActive: true,
    },
    {
      type: 'escalation',
      name: 'सरपंच',
      nameEn: 'Sarpanch',
      designation: 'स्तर १',
      designationEn: 'Level 1',
      phone: '',
      email: null,
      isActive: true,
    },
  ],
  escalationMatrix: [
    { level: 1, roleMr: 'ग्रामसेवक', roleEn: 'Gram Sevak', days: 7 },
    { level: 2, roleMr: 'सरपंच', roleEn: 'Sarpanch', days: 15 },
  ],
  helplineSettings: {
    tollFree: '1800-000-000',
    whatsapp: '',
  },
  feedbackConfig: {
    portalEnabled: true,
  },
};

export function normalizeSection11Payload(raw: unknown): Section11Payload {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  if (!Object.keys(p).length) return structuredClone(BUILTIN_SECTION11);
  return {
    schools: asArray(p.schools),
    scholarships: asArray(p.scholarships),
    careerGuidance: asArray(p.careerGuidance),
    nssActivities: asArray(p.nssActivities),
    studentAchievements: asArray(p.studentAchievements),
    youthStories: asArray(p.youthStories),
    educationContacts: asArray(p.educationContacts),
  };
}

export function normalizeSection12Payload(raw: unknown): Section12Payload {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  if (!Object.keys(p).length) return structuredClone(BUILTIN_SECTION12);
  return {
    complaints: asArray(p.complaints),
    contacts: asArray(p.contacts),
    escalationMatrix: asArray(p.escalationMatrix),
    helplineSettings:
      p.helplineSettings && typeof p.helplineSettings === 'object'
        ? (p.helplineSettings as Record<string, unknown>)
        : { ...BUILTIN_SECTION12.helplineSettings },
    feedbackConfig:
      p.feedbackConfig && typeof p.feedbackConfig === 'object'
        ? (p.feedbackConfig as Record<string, unknown>)
        : { ...BUILTIN_SECTION12.feedbackConfig },
  };
}

export async function getOrCreateSection11(prisma: PrismaClient) {
  const existing = await prisma.defaultVillageContent.findUnique({ where: { key: SECTION11_KEY } });
  if (existing) {
    return { ...existing, payload: normalizeSection11Payload(existing.payload) };
  }
  const created = await prisma.defaultVillageContent.create({
    data: { key: SECTION11_KEY, payload: asJson(BUILTIN_SECTION11) },
  });
  return { ...created, payload: structuredClone(BUILTIN_SECTION11) };
}

export async function getOrCreateSection12(prisma: PrismaClient) {
  const existing = await prisma.defaultVillageContent.findUnique({ where: { key: SECTION12_KEY } });
  if (existing) {
    return { ...existing, payload: normalizeSection12Payload(existing.payload) };
  }
  const created = await prisma.defaultVillageContent.create({
    data: { key: SECTION12_KEY, payload: asJson(BUILTIN_SECTION12) },
  });
  return { ...created, payload: structuredClone(BUILTIN_SECTION12) };
}

export async function saveSection11Payload(
  prisma: PrismaClient,
  payload: Section11Payload,
  adminId: string | null
) {
  const normalized = normalizeSection11Payload(payload);
  return prisma.defaultVillageContent.upsert({
    where: { key: SECTION11_KEY },
    create: { key: SECTION11_KEY, payload: asJson(normalized), updatedByAdminId: adminId },
    update: { payload: asJson(normalized), updatedByAdminId: adminId },
  });
}

export async function saveSection12Payload(
  prisma: PrismaClient,
  payload: Section12Payload,
  adminId: string | null
) {
  const normalized = normalizeSection12Payload(payload);
  return prisma.defaultVillageContent.upsert({
    where: { key: SECTION12_KEY },
    create: { key: SECTION12_KEY, payload: asJson(normalized), updatedByAdminId: adminId },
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

export async function seedSection11DefaultsForSubdomain(
  prisma: PrismaClient,
  s: SubdomainSeedShape
): Promise<void> {
  const { payload } = await getOrCreateSection11(prisma);
  const sid = s.id;

  if ((await prisma.school.count({ where: { subdomainId: sid } })) === 0 && payload.schools.length) {
    for (let i = 0; i < payload.schools.length; i++) {
      const row = payload.schools[i];
      await prisma.school.create({
        data: {
          subdomainId: sid,
          name: String(row.name || ''),
          nameEn: String(row.nameEn || ''),
          type: String(row.type || ''),
          typeEn: String(row.typeEn || ''),
          students: Number(row.students) || 0,
          teachers: Number(row.teachers) || 0,
          classes: String(row.classes || ''),
          established: String(row.established || ''),
          contact: String(row.contact || ''),
          address: String(row.address || ''),
          addressEn: String(row.addressEn || ''),
          facilities: (row.facilities as object) || [],
          facilitiesEn: (row.facilitiesEn as object) || [],
          achievements: (row.achievements as object) || [],
          achievementsEn: (row.achievementsEn as object) || [],
          imageUrl: row.imageUrl ? String(row.imageUrl) : null,
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.scholarshipScheme.count({ where: { subdomainId: sid } })) === 0 &&
    payload.scholarships.length
  ) {
    for (let i = 0; i < payload.scholarships.length; i++) {
      const row = payload.scholarships[i];
      await prisma.scholarshipScheme.create({
        data: {
          subdomainId: sid,
          name: String(row.name || ''),
          nameEn: String(row.nameEn || ''),
          description: String(row.description || ''),
          descriptionEn: String(row.descriptionEn || ''),
          amount: String(row.amount || ''),
          eligibility: String(row.eligibility || ''),
          eligibilityEn: String(row.eligibilityEn || ''),
          lastDate: String(row.lastDate || today()),
          category: String(row.category || ''),
          categoryEn: String(row.categoryEn || ''),
          applicationUrl: row.applicationUrl ? String(row.applicationUrl) : null,
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.careerGuidance.count({ where: { subdomainId: sid } })) === 0 &&
    payload.careerGuidance.length
  ) {
    for (let i = 0; i < payload.careerGuidance.length; i++) {
      const row = payload.careerGuidance[i];
      await prisma.careerGuidance.create({
        data: {
          subdomainId: sid,
          title: String(row.title || ''),
          titleEn: String(row.titleEn || ''),
          description: String(row.description || ''),
          descriptionEn: String(row.descriptionEn || ''),
          duration: String(row.duration || ''),
          durationEn: String(row.durationEn || ''),
          date: String(row.date || today()),
          time: String(row.time || ''),
          speaker: String(row.speaker || ''),
          speakerEn: String(row.speakerEn || ''),
          type: String(row.type || ''),
          typeEn: String(row.typeEn || ''),
          registrationUrl: row.registrationUrl ? String(row.registrationUrl) : null,
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.nSSActivity.count({ where: { subdomainId: sid } })) === 0 &&
    payload.nssActivities.length
  ) {
    for (let i = 0; i < payload.nssActivities.length; i++) {
      const row = payload.nssActivities[i];
      await prisma.nSSActivity.create({
        data: {
          subdomainId: sid,
          title: String(row.title || ''),
          titleEn: String(row.titleEn || ''),
          description: String(row.description || ''),
          descriptionEn: String(row.descriptionEn || ''),
          date: String(row.date || today()),
          participants: Number(row.participants) || 0,
          impact: String(row.impact || ''),
          impactEn: String(row.impactEn || ''),
          status: String(row.status || 'upcoming'),
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.studentAchievement.count({ where: { subdomainId: sid } })) === 0 &&
    payload.studentAchievements.length
  ) {
    for (let i = 0; i < payload.studentAchievements.length; i++) {
      const row = payload.studentAchievements[i];
      await prisma.studentAchievement.create({
        data: {
          subdomainId: sid,
          name: String(row.name || ''),
          nameEn: String(row.nameEn || ''),
          class: String(row.class || ''),
          classEn: String(row.classEn || ''),
          achievement: String(row.achievement || ''),
          achievementEn: String(row.achievementEn || ''),
          year: String(row.year || ''),
          category: String(row.category || ''),
          categoryEn: String(row.categoryEn || ''),
          school: String(row.school || ''),
          schoolEn: String(row.schoolEn || ''),
          imageUrl: row.imageUrl ? String(row.imageUrl) : null,
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.youthSuccessStory.count({ where: { subdomainId: sid } })) === 0 &&
    payload.youthStories.length
  ) {
    for (let i = 0; i < payload.youthStories.length; i++) {
      const row = payload.youthStories[i];
      await prisma.youthSuccessStory.create({
        data: {
          subdomainId: sid,
          name: String(row.name || ''),
          nameEn: String(row.nameEn || ''),
          age: Number(row.age) || 0,
          story: String(row.story || ''),
          storyEn: String(row.storyEn || ''),
          achievement: String(row.achievement || ''),
          achievementEn: String(row.achievementEn || ''),
          current: String(row.current || ''),
          currentEn: String(row.currentEn || ''),
          status: String(row.status || 'active'),
          imageUrl: row.imageUrl ? String(row.imageUrl) : null,
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.educationContactInfo.count({ where: { subdomainId: sid } })) === 0 &&
    payload.educationContacts.length
  ) {
    for (const row of payload.educationContacts) {
      await prisma.educationContactInfo.create({
        data: {
          subdomainId: sid,
          section: String(row.section || 'education'),
          officeName: String(row.officeName || ''),
          officeNameEn: String(row.officeNameEn || ''),
          phone: String(row.phone || ''),
          email: row.email ? String(row.email) : null,
          address: String(row.address || ''),
          addressEn: String(row.addressEn || ''),
          isActive: row.isActive !== false,
        },
      });
    }
  }
}

export async function seedSection12DefaultsForSubdomain(
  prisma: PrismaClient,
  s: SubdomainSeedShape
): Promise<void> {
  const { payload } = await getOrCreateSection12(prisma);
  const sid = s.id;

  // Do not seed citizen complaints into villages

  const helplineTypes = ['helpline', 'whatsapp', 'escalation'];
  const existingHelpline = await prisma.contact.count({
    where: { subdomainId: sid, type: { in: helplineTypes } },
  });
  if (existingHelpline === 0 && payload.contacts.length) {
    for (const row of payload.contacts) {
      await prisma.contact.create({
        data: {
          subdomainId: sid,
          type: String(row.type || 'helpline'),
          name: String(row.name || ''),
          nameEn: String(row.nameEn || ''),
          designation: row.designation ? String(row.designation) : null,
          designationEn: row.designationEn ? String(row.designationEn) : null,
          phone: row.phone ? String(row.phone) : null,
          email: row.email ? String(row.email) : null,
          address: row.address ? String(row.address) : null,
          addressEn: row.addressEn ? String(row.addressEn) : null,
          isActive: row.isActive !== false,
        },
      });
    }
  }
}
