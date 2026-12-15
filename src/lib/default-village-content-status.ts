import { GR_SECTIONS, type RefreshStatus } from '@/lib/gr-sections';
import type { Section1DefaultTemplate } from '@/lib/default-village-content';

function isFilled(subId: string, t: Section1DefaultTemplate): boolean {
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
      return true; // automatic
    case 'welcome-video':
      return !!(t.welcomeVideo.url?.trim() || t.welcomeVideo.title?.trim());
    case 'progress-meter':
      return t.progressMetrics.length > 0;
    default:
      return false;
  }
}

export function buildDefaultContentTracker(template: Section1DefaultTemplate) {
  return {
    sections: GR_SECTIONS.map((section) => {
      if (section.id !== 'home') {
        return {
          id: section.id,
          number: section.number,
          titleMr: section.titleMr,
          titleEn: section.titleEn,
          icon: section.icon,
          comingSoon: true,
          filled: 0,
          total: section.subsections.length,
          worstStatus: 'never' as RefreshStatus,
          subsections: [],
        };
      }

      const subsections = section.subsections.map((sub) => {
        const filled = isFilled(sub.id, template);
        const status: RefreshStatus = sub.infoOnly
          ? 'ok'
          : filled
            ? 'ok'
            : 'never';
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
    }),
  };
}
