import type { Prisma, PrismaClient } from '@prisma/client';
import type { SubdomainSeedShape } from '@/lib/governance-default-seed';

export const SECTION13_KEY = 'section13';
export const SECTION14_KEY = 'section14';

function asJson(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

function asArray(v: unknown): Array<Record<string, unknown>> {
  return Array.isArray(v) ? (v as Array<Record<string, unknown>>) : [];
}

export type Section13Payload = {
  metrics: Array<Record<string, unknown>>;
  initiatives: Array<Record<string, unknown>>;
  wastePrograms: Array<Record<string, unknown>>;
  waterProjects: Array<Record<string, unknown>>;
  adoptedTrees: Array<Record<string, unknown>>;
  events: Array<Record<string, unknown>>;
  contacts: Array<Record<string, unknown>>;
};

export type Section14Payload = {
  galleryItems: Array<Record<string, unknown>>;
  thenNowItems: Array<Record<string, unknown>>;
};

const today = () => new Date().toISOString().slice(0, 10);

export const BUILTIN_SECTION13: Section13Payload = {
  metrics: [
    {
      metric: 'लागवड झालेली झाडे',
      metricEn: 'Trees planted',
      description: 'गावातील एकूण झाडे',
      descriptionEn: 'Total trees in village',
      current: 500,
      target: 1000,
      unit: 'झाडे',
      unitEn: 'trees',
      progress: 50,
      color: 'green',
      icon: 'TreePine',
      isActive: true,
      order: 0,
    },
  ],
  initiatives: [
    {
      title: 'वृक्षारोपण मोहीम',
      titleEn: 'Tree plantation drive',
      description: 'गावात झाडे लावणे',
      descriptionEn: 'Planting trees in the village',
      status: 'चालू',
      statusEn: 'Ongoing',
      category: 'tree',
      categoryEn: 'Tree',
      treesPlanted: 100,
      target: 500,
      participants: 50,
      startDate: today(),
      endDate: today(),
      impact: 'हरित कवच',
      impactEn: 'Green cover',
      isActive: true,
      order: 0,
    },
    {
      title: 'प्लास्टिक-मुक्त अभियान',
      titleEn: 'Plastic-free campaign',
      description: 'एकल-वापर प्लास्टिक कमी करणे',
      descriptionEn: 'Reduce single-use plastic',
      status: 'चालू',
      statusEn: 'Ongoing',
      category: 'plastic',
      categoryEn: 'Plastic',
      treesPlanted: 0,
      target: 0,
      participants: 30,
      startDate: today(),
      endDate: today(),
      impact: 'स्वच्छ गाव',
      impactEn: 'Clean village',
      isActive: true,
      order: 1,
    },
  ],
  wastePrograms: [
    {
      type: 'ओला-सुका कचरा',
      typeEn: 'Wet-dry segregation',
      description: 'घरगुती कचरा वर्गीकरण',
      descriptionEn: 'Household waste segregation',
      households: 80,
      totalHouseholds: 100,
      percentage: 80,
      status: 'चालू',
      statusEn: 'Ongoing',
      benefits: ['स्वच्छता'],
      benefitsEn: ['Cleanliness'],
      isActive: true,
      order: 0,
    },
  ],
  waterProjects: [
    {
      project: 'पावसाचे पाणी साठवण',
      projectEn: 'Rainwater harvesting',
      description: 'छतावरील पाणी साठवण',
      descriptionEn: 'Rooftop rainwater storage',
      capacity: '10,000 लिटर',
      capacityEn: '10,000 litres',
      locations: 5,
      status: 'चालू',
      statusEn: 'Ongoing',
      impact: 'पाणी बचत',
      impactEn: 'Water saved',
      isActive: true,
      order: 0,
    },
  ],
  adoptedTrees: [
    {
      treeName: 'निंब',
      treeNameEn: 'Neem',
      location: 'ग्रामपंचायत आवार',
      locationEn: 'GP campus',
      adoptedBy: 'स्थानिक नागरिक',
      adoptedByEn: 'Local citizen',
      plantedDate: today(),
      status: 'वाढते',
      statusEn: 'Growing',
      height: '२ फूट',
      heightEn: '2 ft',
      sponsor: '—',
      careInstructions: 'आठवड्यातून पाणी',
      careInstructionsEn: 'Water weekly',
      imageUrl: null,
      isActive: true,
      order: 0,
    },
  ],
  events: [
    {
      title: 'पीक सल्ला सत्र',
      titleEn: 'Crop advisory session',
      description: 'शेतकऱ्यांसाठी बाजारभाव आणि सल्ला',
      descriptionEn: 'Market rates and advice for farmers',
      date: today(),
      time: '10:00',
      location: 'ग्रामसभा हॉल',
      locationEn: 'Gram Sabha hall',
      participants: 40,
      type: 'agriculture',
      typeEn: 'Agriculture',
      isActive: true,
      order: 0,
    },
  ],
  contacts: [
    {
      section: 'environment',
      officeName: 'पर्यावरण कक्ष',
      officeNameEn: 'Environment cell',
      phone: '',
      email: null,
      isActive: true,
    },
  ],
};

export const BUILTIN_SECTION14: Section14Payload = {
  galleryItems: [
    {
      title: 'सण उत्सव',
      titleEn: 'Festival',
      description: 'गाव सण',
      descriptionEn: 'Village festival',
      type: 'photo',
      mediaUrl: '',
      category: 'photos',
      isActive: true,
      order: 0,
    },
    {
      title: 'विकास काम व्हिडिओ',
      titleEn: 'Development video',
      description: 'विकास कामे',
      descriptionEn: 'Development works',
      type: 'video',
      mediaUrl: '',
      category: 'videos',
      isActive: true,
      order: 1,
    },
    {
      title: 'मीडिया कव्हरेज',
      titleEn: 'Media coverage',
      description: 'पत्रकार परिषद',
      descriptionEn: 'Press meet',
      type: 'photo',
      mediaUrl: '',
      category: 'press',
      isActive: true,
      order: 2,
    },
    {
      title: 'मिनी डॉक्युमेंटरी',
      titleEn: 'Mini documentary',
      description: 'गावातील बदल',
      descriptionEn: 'Village change',
      type: 'video',
      mediaUrl: '',
      category: 'mini-docs',
      isActive: true,
      order: 3,
    },
  ],
  thenNowItems: [
    {
      title: 'रस्ता सुधारणा',
      titleEn: 'Road improvement',
      beforeImage: '',
      afterImage: '',
      description: 'तेव्हा आणि आता',
      descriptionEn: 'Then and now',
      impact: 'सुगम वाहतूक',
      impactEn: 'Better transport',
      year: String(new Date().getFullYear()),
      cost: '',
      category: 'पायाभूत सुविधा',
      categoryEn: 'Infrastructure',
      isActive: true,
      order: 0,
    },
  ],
};

export function normalizeSection13Payload(raw: unknown): Section13Payload {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  if (!Object.keys(p).length) return structuredClone(BUILTIN_SECTION13);
  return {
    metrics: asArray(p.metrics),
    initiatives: asArray(p.initiatives),
    wastePrograms: asArray(p.wastePrograms),
    waterProjects: asArray(p.waterProjects),
    adoptedTrees: asArray(p.adoptedTrees),
    events: asArray(p.events),
    contacts: asArray(p.contacts),
  };
}

export function normalizeSection14Payload(raw: unknown): Section14Payload {
  const p = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  if (!Object.keys(p).length) return structuredClone(BUILTIN_SECTION14);
  return {
    galleryItems: asArray(p.galleryItems),
    thenNowItems: asArray(p.thenNowItems),
  };
}

export async function getOrCreateSection13(prisma: PrismaClient) {
  const existing = await prisma.defaultVillageContent.findUnique({ where: { key: SECTION13_KEY } });
  if (existing) {
    return { ...existing, payload: normalizeSection13Payload(existing.payload) };
  }
  const created = await prisma.defaultVillageContent.create({
    data: { key: SECTION13_KEY, payload: asJson(BUILTIN_SECTION13) },
  });
  return { ...created, payload: structuredClone(BUILTIN_SECTION13) };
}

export async function getOrCreateSection14(prisma: PrismaClient) {
  const existing = await prisma.defaultVillageContent.findUnique({ where: { key: SECTION14_KEY } });
  if (existing) {
    return { ...existing, payload: normalizeSection14Payload(existing.payload) };
  }
  const created = await prisma.defaultVillageContent.create({
    data: { key: SECTION14_KEY, payload: asJson(BUILTIN_SECTION14) },
  });
  return { ...created, payload: structuredClone(BUILTIN_SECTION14) };
}

export async function saveSection13Payload(
  prisma: PrismaClient,
  payload: Section13Payload,
  adminId: string | null
) {
  const normalized = normalizeSection13Payload(payload);
  return prisma.defaultVillageContent.upsert({
    where: { key: SECTION13_KEY },
    create: { key: SECTION13_KEY, payload: asJson(normalized), updatedByAdminId: adminId },
    update: { payload: asJson(normalized), updatedByAdminId: adminId },
  });
}

export async function saveSection14Payload(
  prisma: PrismaClient,
  payload: Section14Payload,
  adminId: string | null
) {
  const normalized = normalizeSection14Payload(payload);
  return prisma.defaultVillageContent.upsert({
    where: { key: SECTION14_KEY },
    create: { key: SECTION14_KEY, payload: asJson(normalized), updatedByAdminId: adminId },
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

export async function seedSection13DefaultsForSubdomain(
  prisma: PrismaClient,
  s: SubdomainSeedShape
): Promise<void> {
  const { payload } = await getOrCreateSection13(prisma);
  const sid = s.id;

  if (
    (await prisma.environmentalMetric.count({ where: { subdomainId: sid } })) === 0 &&
    payload.metrics.length
  ) {
    for (let i = 0; i < payload.metrics.length; i++) {
      const row = payload.metrics[i];
      await prisma.environmentalMetric.create({
        data: {
          subdomainId: sid,
          metric: String(row.metric || ''),
          metricEn: String(row.metricEn || ''),
          description: String(row.description || ''),
          descriptionEn: String(row.descriptionEn || ''),
          current: Number(row.current) || 0,
          target: Number(row.target) || 0,
          unit: String(row.unit || ''),
          unitEn: String(row.unitEn || ''),
          progress: Number(row.progress) || 0,
          color: String(row.color || 'green'),
          icon: String(row.icon || 'TreePine'),
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.greenInitiative.count({ where: { subdomainId: sid } })) === 0 &&
    payload.initiatives.length
  ) {
    for (let i = 0; i < payload.initiatives.length; i++) {
      const row = payload.initiatives[i];
      await prisma.greenInitiative.create({
        data: {
          subdomainId: sid,
          title: String(row.title || ''),
          titleEn: String(row.titleEn || ''),
          description: String(row.description || ''),
          descriptionEn: String(row.descriptionEn || ''),
          status: String(row.status || ''),
          statusEn: String(row.statusEn || ''),
          category: String(row.category || ''),
          categoryEn: String(row.categoryEn || ''),
          treesPlanted: Number(row.treesPlanted) || 0,
          target: Number(row.target) || 0,
          participants: Number(row.participants) || 0,
          startDate: String(row.startDate || today()),
          endDate: String(row.endDate || today()),
          impact: String(row.impact || ''),
          impactEn: String(row.impactEn || ''),
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.wasteManagementProgram.count({ where: { subdomainId: sid } })) === 0 &&
    payload.wastePrograms.length
  ) {
    for (let i = 0; i < payload.wastePrograms.length; i++) {
      const row = payload.wastePrograms[i];
      await prisma.wasteManagementProgram.create({
        data: {
          subdomainId: sid,
          type: String(row.type || ''),
          typeEn: String(row.typeEn || ''),
          description: String(row.description || ''),
          descriptionEn: String(row.descriptionEn || ''),
          households: Number(row.households) || 0,
          totalHouseholds: Number(row.totalHouseholds) || 0,
          percentage: Number(row.percentage) || 0,
          status: String(row.status || ''),
          statusEn: String(row.statusEn || ''),
          benefits: (row.benefits as object) || [],
          benefitsEn: (row.benefitsEn as object) || [],
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.waterConservationProject.count({ where: { subdomainId: sid } })) === 0 &&
    payload.waterProjects.length
  ) {
    for (let i = 0; i < payload.waterProjects.length; i++) {
      const row = payload.waterProjects[i];
      await prisma.waterConservationProject.create({
        data: {
          subdomainId: sid,
          project: String(row.project || ''),
          projectEn: String(row.projectEn || ''),
          description: String(row.description || ''),
          descriptionEn: String(row.descriptionEn || ''),
          capacity: String(row.capacity || ''),
          capacityEn: String(row.capacityEn || ''),
          locations: Number(row.locations) || 0,
          status: String(row.status || ''),
          statusEn: String(row.statusEn || ''),
          impact: String(row.impact || ''),
          impactEn: String(row.impactEn || ''),
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.adoptedTree.count({ where: { subdomainId: sid } })) === 0 &&
    payload.adoptedTrees.length
  ) {
    for (let i = 0; i < payload.adoptedTrees.length; i++) {
      const row = payload.adoptedTrees[i];
      await prisma.adoptedTree.create({
        data: {
          subdomainId: sid,
          treeName: String(row.treeName || ''),
          treeNameEn: String(row.treeNameEn || ''),
          location: String(row.location || ''),
          locationEn: String(row.locationEn || ''),
          adoptedBy: String(row.adoptedBy || ''),
          adoptedByEn: String(row.adoptedByEn || ''),
          plantedDate: String(row.plantedDate || today()),
          status: String(row.status || ''),
          statusEn: String(row.statusEn || ''),
          height: String(row.height || ''),
          heightEn: String(row.heightEn || ''),
          sponsor: String(row.sponsor || ''),
          careInstructions: String(row.careInstructions || ''),
          careInstructionsEn: row.careInstructionsEn ? String(row.careInstructionsEn) : null,
          imageUrl: row.imageUrl ? String(row.imageUrl) : null,
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.environmentEvent.count({ where: { subdomainId: sid } })) === 0 &&
    payload.events.length
  ) {
    for (let i = 0; i < payload.events.length; i++) {
      const row = payload.events[i];
      await prisma.environmentEvent.create({
        data: {
          subdomainId: sid,
          title: String(row.title || ''),
          titleEn: String(row.titleEn || ''),
          description: String(row.description || ''),
          descriptionEn: String(row.descriptionEn || ''),
          date: String(row.date || today()),
          time: String(row.time || ''),
          location: String(row.location || ''),
          locationEn: String(row.locationEn || ''),
          participants: Number(row.participants) || 0,
          type: String(row.type || ''),
          typeEn: String(row.typeEn || ''),
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  if (
    (await prisma.environmentContactInfo.count({ where: { subdomainId: sid } })) === 0 &&
    payload.contacts.length
  ) {
    for (const row of payload.contacts) {
      await prisma.environmentContactInfo.create({
        data: {
          subdomainId: sid,
          section: String(row.section || 'environment'),
          officeName: String(row.officeName || ''),
          officeNameEn: String(row.officeNameEn || ''),
          phone: String(row.phone || ''),
          email: row.email ? String(row.email) : null,
          isActive: row.isActive !== false,
        },
      });
    }
  }
}

export async function seedSection14DefaultsForSubdomain(
  prisma: PrismaClient,
  s: SubdomainSeedShape
): Promise<void> {
  const { payload } = await getOrCreateSection14(prisma);
  const sid = s.id;

  // Fill gallery only when empty — add §14 category samples (photos/videos/press/mini-docs)
  if ((await prisma.gallery.count({ where: { subdomainId: sid } })) === 0 && payload.galleryItems.length) {
    for (let i = 0; i < payload.galleryItems.length; i++) {
      const row = payload.galleryItems[i];
      const mediaUrl = String(row.mediaUrl || '');
      if (!mediaUrl) continue; // skip empty media placeholders
      await prisma.gallery.create({
        data: {
          subdomainId: sid,
          title: String(row.title || ''),
          titleEn: String(row.titleEn || ''),
          description: String(row.description || ''),
          descriptionEn: String(row.descriptionEn || ''),
          type: String(row.type || 'photo'),
          mediaUrl,
          category: row.category ? String(row.category) : null,
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }

  // then-now: only if before-after gallery empty (section3 may already seed)
  if (
    (await prisma.beforeAfterGallery.count({ where: { subdomainId: sid } })) === 0 &&
    payload.thenNowItems.length
  ) {
    for (let i = 0; i < payload.thenNowItems.length; i++) {
      const row = payload.thenNowItems[i];
      const beforeImage = String(row.beforeImage || '');
      const afterImage = String(row.afterImage || '');
      if (!beforeImage || !afterImage) continue;
      await prisma.beforeAfterGallery.create({
        data: {
          subdomainId: sid,
          title: String(row.title || ''),
          titleEn: String(row.titleEn || ''),
          beforeImage,
          afterImage,
          description: String(row.description || ''),
          descriptionEn: String(row.descriptionEn || ''),
          impact: String(row.impact || ''),
          impactEn: String(row.impactEn || ''),
          year: String(row.year || ''),
          cost: String(row.cost || ''),
          category: String(row.category || ''),
          categoryEn: String(row.categoryEn || ''),
          order: typeof row.order === 'number' ? row.order : i,
          isActive: row.isActive !== false,
        },
      });
    }
  }
}
