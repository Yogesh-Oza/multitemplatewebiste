import type { PrismaClient } from '@prisma/client';
import type { SubdomainSeedShape } from '@/lib/governance-default-seed';

export const DEFAULT_VILLAGE_CONTENT_KEY = 'section1';

export type Section1HeroTemplate = {
  mainHeading?: string;
  mainHeadingEn?: string;
  subtitle?: string;
  subtitleEn?: string;
  villageLogo?: string;
  heroImages?: Array<{
    imageUrl: string;
    title?: string;
    description?: string;
    order?: number;
  }>;
};

export type Section1QuickInfoStat = {
  value: string;
  label: string;
  labelEn: string;
  icon?: string;
};

export type Section1QuickInfoTemplate = {
  title?: string;
  titleEn?: string;
  description?: string;
  descriptionEn?: string;
  villageLogo?: string;
  stats?: Section1QuickInfoStat[];
};

export type Section1NewsItemTemplate = {
  title: string;
  description: string;
  date: string;
  imageUrl: string;
  category: string;
  categoryColor?: string;
  isUrgent?: boolean;
  order?: number;
};

export type Section1WeatherTemplate = {
  googleLink?: string;
  locationLabel?: string;
  embedUrl?: string;
};

export type Section1DailyMessageTemplate = {
  message?: string;
  authorTitle?: string;
  date?: string;
  category?: string;
  icon?: string;
  color?: string;
};

export type Section1WelcomeVideoTemplate = {
  url?: string;
  title?: string;
  description?: string;
  isActive?: boolean;
  type?: 'youtube' | 'upload';
  uploadedFile?: string;
};

export type Section1ProgressMetricTemplate = {
  key: string;
  label: string;
  labelEn: string;
  value: number;
  unit: string;
  target: number;
  icon: string;
  color: string;
  order?: number;
};

export type Section1DefaultTemplate = {
  hero: Section1HeroTemplate;
  quickInfo: Section1QuickInfoTemplate;
  news: Section1NewsItemTemplate[];
  weather: Section1WeatherTemplate;
  dailyMessage: Section1DailyMessageTemplate;
  welcomeVideo: Section1WelcomeVideoTemplate;
  progressMetrics: Section1ProgressMetricTemplate[];
};

export const BUILTIN_SECTION1_DEFAULTS: Section1DefaultTemplate = {
  hero: {
    mainHeading: 'आमच्या गावात स्वागत आहे',
    mainHeadingEn: 'Welcome to Our Village',
    subtitle: 'Smart Village, Empowered People',
    subtitleEn: 'Smart Village, Empowered People',
    villageLogo: '',
    heroImages: [],
  },
  quickInfo: {
    title: 'गाव एक दृष्टिक्षेपात',
    titleEn: 'Village at a Glance',
    description: 'ग्रामपंचायतची त्वरित माहिती',
    descriptionEn: 'Quick information about the Gram Panchayat',
    villageLogo: '',
    stats: [
      { value: '0', label: 'लोकसंख्या', labelEn: 'Population', icon: '👥' },
      { value: '0', label: 'घरसंख्या', labelEn: 'Houses', icon: '🏠' },
      { value: '0%', label: 'साक्षरता दर', labelEn: 'Literacy Rate', icon: '📚' },
      { value: '0', label: 'प्रभाग', labelEn: 'Wards', icon: '🗺️' },
      { value: '0', label: 'एकूण क्षेत्रफळ', labelEn: 'Total Area', icon: '🌾' },
      { value: '-', label: 'पाण्याचे स्रोत', labelEn: 'Water Sources', icon: '💧' },
    ],
  },
  news: [],
  weather: {
    googleLink: '',
    locationLabel: '',
    embedUrl: '',
  },
  dailyMessage: {
    message: 'ग्रामविकास हा सर्वांचा सहभाग असलेला प्रवास आहे.',
    authorTitle: 'सरपंच',
    date: '',
    category: 'governance',
    icon: 'User',
    color: 'from-blue-500 to-indigo-600',
  },
  welcomeVideo: {
    url: '',
    title: 'गावाचे स्वागत व्हिडिओ',
    description: 'सरपंच किंवा युवकांकडून गावाच्या यशाबद्दल छोटा व्हिडिओ क्लिप',
    isActive: false,
    type: 'youtube',
    uploadedFile: '',
  },
  progressMetrics: [
    {
      key: 'samruddha',
      label: 'समृद्ध पंचायत',
      labelEn: 'Samruddha Panchayat',
      value: 0,
      unit: '%',
      target: 100,
      icon: 'CheckCircle',
      color: 'green',
      order: 0,
    },
    {
      key: 'sanitation',
      label: 'स्वच्छता',
      labelEn: 'Cleanliness',
      value: 0,
      unit: '%',
      target: 100,
      icon: 'CheckCircle',
      color: 'green',
      order: 1,
    },
    {
      key: 'tap_water',
      label: 'नळजोडणी',
      labelEn: 'Tap Water Connection',
      value: 0,
      unit: '%',
      target: 100,
      icon: 'Droplets',
      color: 'blue',
      order: 2,
    },
  ],
};

function asObject(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

export function normalizeSection1Template(
  raw?: Partial<Section1DefaultTemplate> | null
): Section1DefaultTemplate {
  const hero = { ...BUILTIN_SECTION1_DEFAULTS.hero, ...asObject(raw?.hero) } as Section1HeroTemplate;
  const quickInfo = {
    ...BUILTIN_SECTION1_DEFAULTS.quickInfo,
    ...asObject(raw?.quickInfo),
  } as Section1QuickInfoTemplate;
  if (!Array.isArray(quickInfo.stats) || quickInfo.stats.length === 0) {
    quickInfo.stats = BUILTIN_SECTION1_DEFAULTS.quickInfo.stats;
  }

  const news = asArray(raw?.news).filter(
    (n): n is Section1NewsItemTemplate =>
      !!n && typeof n === 'object' && typeof (n as Section1NewsItemTemplate).title === 'string'
  );

  const weather = {
    ...BUILTIN_SECTION1_DEFAULTS.weather,
    ...asObject(raw?.weather),
  } as Section1WeatherTemplate;

  const dailyMessage = {
    ...BUILTIN_SECTION1_DEFAULTS.dailyMessage,
    ...asObject(raw?.dailyMessage),
  } as Section1DailyMessageTemplate;

  const welcomeVideo = {
    ...BUILTIN_SECTION1_DEFAULTS.welcomeVideo,
    ...asObject(raw?.welcomeVideo),
  } as Section1WelcomeVideoTemplate;

  let progressMetrics = asArray(raw?.progressMetrics).filter(
    (m): m is Section1ProgressMetricTemplate =>
      !!m &&
      typeof m === 'object' &&
      typeof (m as Section1ProgressMetricTemplate).key === 'string' &&
      typeof (m as Section1ProgressMetricTemplate).label === 'string'
  ) as Section1ProgressMetricTemplate[];

  if (progressMetrics.length === 0) {
    progressMetrics = BUILTIN_SECTION1_DEFAULTS.progressMetrics;
  }

  return {
    hero,
    quickInfo,
    news,
    weather,
    dailyMessage,
    welcomeVideo,
    progressMetrics,
  };
}

export async function getOrCreateSection1DefaultContent(
  prisma: PrismaClient
): Promise<Section1DefaultTemplate & { id: string; updatedAt: Date; updatedByAdminId: string | null }> {
  const existing = await prisma.defaultVillageContent.findUnique({
    where: { key: DEFAULT_VILLAGE_CONTENT_KEY },
  });

  if (existing) {
    const template = normalizeSection1Template({
      hero: existing.hero as Section1HeroTemplate,
      quickInfo: existing.quickInfo as Section1QuickInfoTemplate,
      news: existing.news as Section1NewsItemTemplate[],
      weather: existing.weather as Section1WeatherTemplate,
      dailyMessage: existing.dailyMessage as Section1DailyMessageTemplate,
      welcomeVideo: existing.welcomeVideo as Section1WelcomeVideoTemplate,
      progressMetrics: existing.progressMetrics as Section1ProgressMetricTemplate[],
    });
    return {
      id: existing.id,
      updatedAt: existing.updatedAt,
      updatedByAdminId: existing.updatedByAdminId,
      ...template,
    };
  }

  const created = await prisma.defaultVillageContent.create({
    data: {
      key: DEFAULT_VILLAGE_CONTENT_KEY,
      hero: BUILTIN_SECTION1_DEFAULTS.hero,
      quickInfo: BUILTIN_SECTION1_DEFAULTS.quickInfo,
      news: BUILTIN_SECTION1_DEFAULTS.news,
      weather: BUILTIN_SECTION1_DEFAULTS.weather,
      dailyMessage: BUILTIN_SECTION1_DEFAULTS.dailyMessage,
      welcomeVideo: BUILTIN_SECTION1_DEFAULTS.welcomeVideo,
      progressMetrics: BUILTIN_SECTION1_DEFAULTS.progressMetrics,
    },
  });

  return {
    id: created.id,
    updatedAt: created.updatedAt,
    updatedByAdminId: created.updatedByAdminId,
    ...BUILTIN_SECTION1_DEFAULTS,
  };
}

/**
 * Idempotent seed for all GR sections that have platform templates.
 * Section 1 uses Default Village Data JSON; sections 2–16 rely on
 * governance-default-seed (called by applyDefaultGovernanceTemplateToSubdomain).
 * Extend with seedSectionN… as JSON templates are added — always fill-only-when-empty.
 */
export async function seedAllGrSectionDefaultsForSubdomain(
  prisma: PrismaClient,
  s: SubdomainSeedShape
): Promise<void> {
  await seedSection1DefaultsForSubdomain(prisma, s);
  const {
    seedSection3DefaultsForSubdomain,
    seedSection4DefaultsForSubdomain,
  } = await import('@/lib/default-village-content-section34');
  await seedSection3DefaultsForSubdomain(prisma, s);
  await seedSection4DefaultsForSubdomain(prisma, s);
  const {
    seedSection5DefaultsForSubdomain,
    seedSection6DefaultsForSubdomain,
  } = await import('@/lib/default-village-content-section56');
  await seedSection5DefaultsForSubdomain(prisma, s);
  await seedSection6DefaultsForSubdomain(prisma, s);
  const {
    seedSection7DefaultsForSubdomain,
    seedSection8DefaultsForSubdomain,
  } = await import('@/lib/default-village-content-section78');
  await seedSection7DefaultsForSubdomain(prisma, s);
  await seedSection8DefaultsForSubdomain(prisma, s);
  const {
    seedSection9DefaultsForSubdomain,
    seedSection10DefaultsForSubdomain,
  } = await import('@/lib/default-village-content-section910');
  await seedSection9DefaultsForSubdomain(prisma, s);
  await seedSection10DefaultsForSubdomain(prisma, s);
  const {
    seedSection11DefaultsForSubdomain,
    seedSection12DefaultsForSubdomain,
  } = await import('@/lib/default-village-content-section1112');
  await seedSection11DefaultsForSubdomain(prisma, s);
  await seedSection12DefaultsForSubdomain(prisma, s);
  const {
    seedSection13DefaultsForSubdomain,
    seedSection14DefaultsForSubdomain,
  } = await import('@/lib/default-village-content-section1314');
  await seedSection13DefaultsForSubdomain(prisma, s);
  await seedSection14DefaultsForSubdomain(prisma, s);
  const {
    seedSection15DefaultsForSubdomain,
    seedSection16DefaultsForSubdomain,
  } = await import('@/lib/default-village-content-section1516');
  await seedSection15DefaultsForSubdomain(prisma, s);
  await seedSection16DefaultsForSubdomain(prisma, s);
}

/**
 * Idempotent: only inserts Section 1 starter rows when that content type is empty
 * for the subdomain. Does not overwrite village-admin edits.
 */
export async function seedSection1DefaultsForSubdomain(
  prisma: PrismaClient,
  s: SubdomainSeedShape,
  templateInput?: Section1DefaultTemplate | null
): Promise<void> {
  const template =
    templateInput ||
    normalizeSection1Template(await getOrCreateSection1DefaultContent(prisma));

  const sid = s.id;
  const villageNameFallback = s.subdomain;

  // HomepageSettings
  const settingsCount = await prisma.homepageSettings.count({ where: { subdomainId: sid } });
  if (settingsCount === 0) {
    await prisma.homepageSettings.create({
      data: {
        subdomainId: sid,
        mainHeading: template.hero.mainHeading || BUILTIN_SECTION1_DEFAULTS.hero.mainHeading!,
        mainHeadingEn:
          template.hero.mainHeadingEn || BUILTIN_SECTION1_DEFAULTS.hero.mainHeadingEn!,
        subtitle: template.hero.subtitle || BUILTIN_SECTION1_DEFAULTS.hero.subtitle!,
        subtitleEn: template.hero.subtitleEn || BUILTIN_SECTION1_DEFAULTS.hero.subtitleEn!,
        isActive: true,
      },
    });
  }

  // Hero images
  const heroCount = await prisma.heroImage.count({ where: { subdomainId: sid } });
  if (heroCount === 0 && template.hero.heroImages?.length) {
    await prisma.heroImage.createMany({
      data: template.hero.heroImages
        .filter((h) => h.imageUrl?.trim())
        .map((h, i) => ({
          subdomainId: sid,
          imageUrl: h.imageUrl,
          title: h.title || null,
          description: h.description || null,
          order: h.order ?? i,
          isActive: true,
        })),
    });
  }

  // VillageInfo (quick info + logo + welcome video)
  const villageInfoCount = await prisma.villageInfo.count({ where: { subdomainId: sid } });
  if (villageInfoCount === 0) {
    const logo = template.quickInfo.villageLogo || template.hero.villageLogo || null;
    await prisma.villageInfo.create({
      data: {
        subdomainId: sid,
        title: template.quickInfo.title || `${villageNameFallback} ग्रामपंचायत`,
        titleEn: template.quickInfo.titleEn || `${villageNameFallback} Gram Panchayat`,
        description:
          template.quickInfo.description || `${villageNameFallback} ग्रामपंचायतची माहिती`,
        descriptionEn:
          template.quickInfo.descriptionEn ||
          `Information about ${villageNameFallback} Gram Panchayat`,
        villageLogo: logo,
        stats: template.quickInfo.stats || BUILTIN_SECTION1_DEFAULTS.quickInfo.stats!,
        welcomeVideo: template.welcomeVideo || BUILTIN_SECTION1_DEFAULTS.welcomeVideo,
      } as any,
    });
  }

  // News
  const newsCount = await prisma.newsItem.count({ where: { subdomainId: sid } });
  if (newsCount === 0 && template.news.length > 0) {
    await prisma.newsItem.createMany({
      data: template.news.map((n, i) => ({
        subdomainId: sid,
        title: n.title,
        description: n.description || '',
        date: n.date || new Date().toLocaleDateString('en-IN'),
        imageUrl: n.imageUrl || '/images/placeholder.png',
        category: n.category || 'सामान्य',
        categoryColor: n.categoryColor || 'bg-blue-500',
        isUrgent: !!n.isUrgent,
        order: n.order ?? i,
        isActive: true,
      })),
    });
  }

  // Weather SectionContent
  const weatherExisting = await prisma.sectionContent.findUnique({
    where: {
      subdomainId_sectionId_subSectionId: {
        subdomainId: sid,
        sectionId: 'home',
        subSectionId: 'weather-widget',
      },
    },
  });
  if (!weatherExisting) {
    const w = template.weather || {};
    const hasWeather = !!(w.googleLink || w.embedUrl || w.locationLabel);
    if (hasWeather) {
      await prisma.sectionContent.create({
        data: {
          subdomainId: sid,
          sectionId: 'home',
          subSectionId: 'weather-widget',
          content: {
            googleLink: w.googleLink || '',
            locationLabel: w.locationLabel || '',
            embedUrl: w.embedUrl || '',
          },
        },
      });
    }
  }

  // Daily message
  const dailyCount = await prisma.dailyMessage.count({ where: { subdomainId: sid } });
  if (dailyCount === 0 && template.dailyMessage?.message?.trim()) {
    const d = template.dailyMessage;
    await prisma.dailyMessage.create({
      data: {
        subdomainId: sid,
        message: d.message!,
        authorTitle: d.authorTitle || 'सरपंच',
        date: d.date || new Date().toLocaleDateString('en-IN'),
        category: d.category || 'governance',
        icon: d.icon || 'User',
        color: d.color || 'from-blue-500 to-indigo-600',
        isActive: true,
      },
    });
  }

  // Progress metrics
  const progressCount = await prisma.progressMetric.count({ where: { subdomainId: sid } });
  if (progressCount === 0 && template.progressMetrics.length > 0) {
    await prisma.progressMetric.createMany({
      data: template.progressMetrics.map((m, i) => ({
        subdomainId: sid,
        key: m.key,
        label: m.label,
        labelEn: m.labelEn,
        value: Number(m.value) || 0,
        unit: m.unit || '%',
        target: Number(m.target) || 100,
        icon: m.icon || 'CheckCircle',
        color: m.color || 'green',
        order: m.order ?? i,
        isActive: true,
      })),
    });
  }
}
