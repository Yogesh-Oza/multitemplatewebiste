import { GR_SECTIONS, type RefreshStatus } from '@/lib/gr-sections';
import type { Section1DefaultTemplate } from '@/lib/default-village-content';
import type {
  Section3Payload,
  Section4Payload,
} from '@/lib/default-village-content-section34';

/** Sections with Super Admin JSON template remapping */
const TEMPLATE_EDITABLE_SECTION_IDS = new Set(['home', 'projects', 'schemes']);

function isFilledHome(subId: string, t: Section1DefaultTemplate): boolean {
  switch (subId) {
    case 'hero-banner':
      return !!(
        t.hero.mainHeading?.trim() ||
        t.hero.subtitle?.trim() ||
        (t.hero.heroImages && t.hero.heroImages.length > 0)
      );
    case 'quick-info':
      return !!(t.quickInfo.stats && t.quickInfo.stats.length > 0);
    case 'news-updates':
      return t.news.length > 0;
    case 'weather-widget':
      return !!(t.weather.googleLink?.trim() || t.weather.embedUrl?.trim());
    case 'daily-message':
      return !!t.dailyMessage.message?.trim();
    case 'language-switch':
      return true;
    case 'welcome-video':
      return !!(t.welcomeVideo.url?.trim() || t.welcomeVideo.title?.trim());
    case 'progress-meter':
      return t.progressMetrics.length > 0;
    default:
      return false;
  }
}

function isFilledSection3(subId: string, t: Section3Payload): boolean {
  switch (subId) {
    case 'completed-projects':
      return t.projects.some((p) => p.status === 'completed');
    case 'ongoing-projects':
      return t.projects.some((p) => p.status === 'ongoing');
    case 'proposed-projects':
      return t.projects.some((p) => p.status === 'upcoming');
    case 'before-after-gallery':
      return t.beforeAfter.length > 0;
    case 'sankalp-tracker':
      return t.sankalp.length > 0;
    case 'impact-dashboard':
      return t.impactMetrics.length > 0;
    default:
      return false;
  }
}

function isFilledSection4(subId: string, t: Section4Payload): boolean {
  switch (subId) {
    case 'gov-schemes':
      return t.schemes.length > 0;
    case 'scheme-application':
      return !!(
        t.applicationProcess &&
        (Array.isArray(t.applicationProcess.steps)
          ? t.applicationProcess.steps.length > 0
          : Object.keys(t.applicationProcess).length > 0)
      );
    case 'ward-coverage':
      return t.wardCoverage.length > 0;
    case 'beneficiary-stories':
      return t.beneficiaryStories.length > 0;
    default:
      return false;
  }
}

function buildSectionTracker(
  section: (typeof GR_SECTIONS)[number],
  filledFn: (subId: string) => boolean
) {
  const subsections = section.subsections.map((sub) => {
    const filled = filledFn(sub.id);
    const status: RefreshStatus = sub.infoOnly ? 'ok' : filled ? 'ok' : 'never';
    return {
      id: sub.id,
      titleMr: sub.titleMr,
      titleEn: sub.titleEn,
      helpMr: sub.helpMr,
      infoOnly: !!sub.infoOnly,
      refreshDays: sub.defaultRefreshDays,
      lastUpdatedAt: filled ? new Date().toISOString() : null,
      lastUpdatedBy: filled ? 'platform-default' : null,
      status,
      daysSince: filled ? 0 : null,
      daysLeft: filled ? sub.defaultRefreshDays : null,
      filled,
    };
  });

  const editable = subsections.filter((s) => !s.infoOnly);
  const filledCount = editable.filter((s) => s.filled).length;
  const worstStatus: RefreshStatus =
    filledCount === 0 ? 'never' : filledCount < editable.length ? 'warning' : 'ok';

  return {
    id: section.id,
    number: section.number,
    titleMr: section.titleMr,
    titleEn: section.titleEn,
    icon: section.icon,
    comingSoon: false,
    filled: filledCount,
    total: editable.length,
    worstStatus,
    subsections,
  };
}

export function buildDefaultContentTracker(
  template: Section1DefaultTemplate,
  extras?: {
    section3?: Section3Payload;
    section4?: Section4Payload;
  }
) {
  return {
    sections: GR_SECTIONS.map((section) => {
      const comingSoon = !!section.comingSoon || section.subsections.length === 0;

      if (section.id === 'home') {
        return buildSectionTracker(section, (subId) => isFilledHome(subId, template));
      }

      if (section.id === 'projects' && extras?.section3) {
        return buildSectionTracker(section, (subId) =>
          isFilledSection3(subId, extras.section3!)
        );
      }

      if (section.id === 'schemes' && extras?.section4) {
        return buildSectionTracker(section, (subId) =>
          isFilledSection4(subId, extras.section4!)
        );
      }

      if (TEMPLATE_EDITABLE_SECTION_IDS.has(section.id) && !comingSoon) {
        return buildSectionTracker(section, () => false);
      }

      const subsections = section.subsections.map((sub) => ({
        id: sub.id,
        titleMr: sub.titleMr,
        titleEn: sub.titleEn,
        helpMr: sub.helpMr,
        infoOnly: !!sub.infoOnly,
        refreshDays: sub.defaultRefreshDays,
        lastUpdatedAt: null as string | null,
        lastUpdatedBy: null as string | null,
        status: (sub.infoOnly ? 'ok' : 'never') as RefreshStatus,
        daysSince: null as number | null,
        daysLeft: null as number | null,
        filled: false,
      }));

      const editable = subsections.filter((s) => !s.infoOnly);

      return {
        id: section.id,
        number: section.number,
        titleMr: section.titleMr,
        titleEn: section.titleEn,
        icon: section.icon,
        comingSoon,
        filled: 0,
        total: editable.length || section.subsections.length,
        worstStatus: 'never' as RefreshStatus,
        subsections,
      };
    }),
  };
}
