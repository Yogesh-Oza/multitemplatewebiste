import { GR_SECTIONS, type RefreshStatus } from '@/lib/gr-sections';
import type { Section1DefaultTemplate } from '@/lib/default-village-content';
import type {
  Section3Payload,
  Section4Payload,
} from '@/lib/default-village-content-section34';
import type {
  Section5Payload,
  Section6Payload,
} from '@/lib/default-village-content-section56';
import type {
  Section7Payload,
  Section8Payload,
} from '@/lib/default-village-content-section78';
import type {
  Section9Payload,
  Section10Payload,
} from '@/lib/default-village-content-section910';
import type {
  Section11Payload,
  Section12Payload,
} from '@/lib/default-village-content-section1112';
import type {
  Section13Payload,
  Section14Payload,
} from '@/lib/default-village-content-section1314';
import type {
  Section15Payload,
  Section16Payload,
} from '@/lib/default-village-content-section1516';

/** Sections with Super Admin JSON template remapping */
const TEMPLATE_EDITABLE_SECTION_IDS = new Set([
  'home',
  'projects',
  'schemes',
  'announcements',
  'infrastructure',
  'budget',
  'citizen-services',
  'culture',
  'employment',
  'education',
  'grievance',
  'environment',
  'gallery',
  'contact',
  'dashboard',
]);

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

function isFilledSection5(subId: string, t: Section5Payload): boolean {
  switch (subId) {
    case 'meeting-notices':
      return t.meetingNotifications.length > 0;
    case 'circulars-orders':
      return t.circulars.length > 0;
    case 'important-deadlines':
      return t.importantDeadlines.length > 0;
    case 'downloads':
      return t.downloadableFiles.length > 0;
    case 'village-calendar':
      return t.calendarEvents.length > 0;
    case 'notices-comms':
      return t.communications.length > 0;
    case 'gram-sabha-records':
      return t.gramSabhaMeetings.length > 0;
    default:
      return false;
  }
}

function isFilledSection6(subId: string, t: Section6Payload): boolean {
  switch (subId) {
    case 'water-sanitation':
      return t.waterSanitation.facilities.length > 0 || !!t.waterSanitation.snapshot;
    case 'roads-lighting':
      return t.roadsLighting.facilities.length > 0 || !!t.roadsLighting.snapshot;
    case 'schools-health':
      return t.educationHealth.facilities.length > 0 || !!t.educationHealth.snapshot;
    case 'community-facilities':
    case 'connectivity':
    case 'health-camps':
      return t.facilities.length > 0;
    case 'infra-map':
      return t.infrastructureFacilities.length > 0;
    case 'smart-village-dashboard':
      return t.smartVillageMetrics.length > 0 || t.serviceStatusItems.length > 0;
    default:
      return false;
  }
}

function isFilledSection7(subId: string, t: Section7Payload): boolean {
  switch (subId) {
    case 'budget-summary':
    case 'income-sources':
    case 'expenditure':
    case 'rupee-infographic':
    case 'budget-visualizer':
      return t.incomeExpense.length > 0;
    case 'rti-disclosure':
      return t.rtiItems.length > 0;
    case 'village-statistics':
      return t.villageStatistics.length > 0;
    default:
      return false;
  }
}

function isFilledSection8(subId: string, t: Section8Payload): boolean {
  switch (subId) {
    case 'service-links':
      return t.citizenServices.length > 0;
    case 'grievance-portal-link':
    case 'feedback-suggestions':
      return !!(t.feedbackConfig?.portalEnabled || t.complaints.length > 0);
    case 'online-tax-qr':
      return !!(
        t.qrSettings?.propertyTaxQrData ||
        t.qrSettings?.waterTaxQrData
      );
    default:
      return false;
  }
}

function isFilledSection9(subId: string, t: Section9Payload): boolean {
  switch (subId) {
    case 'history-festivals':
      return t.historyCards.length > 0 || t.timelineItems.length > 0;
    case 'heritage-sites':
      return t.culturalHeritage.some((r) => r.category === 'heritage');
    case 'folk-arts':
      return t.culturalHeritage.some((r) => r.category === 'folk-arts');
    case 'homestay':
      return t.culturalHeritage.some((r) => r.category === 'homestay');
    case 'notable-people':
      return t.culturalHeritage.some((r) => r.category === 'notable-people');
    case 'local-products':
      return t.culturalHeritage.some((r) => r.category === 'local-products');
    case 'cultural-programs':
      return t.programs.length > 0;
    case 'fpo-info':
      return t.fpoGroups.length > 0;
    case 'virtual-gallery':
      return t.gallery.some(
        (r) => r.category === 'virtual-gallery' || r.type === 'photo'
      );
    case 'gaoncha-aawaz':
      return t.gallery.some(
        (r) => r.category === 'gaoncha-aawaz' || r.type === 'video'
      );
    default:
      return false;
  }
}

function isFilledSection10(subId: string, t: Section10Payload): boolean {
  switch (subId) {
    case 'jobs-tenders':
      return t.jobOpportunities.length > 0 || t.tenders.length > 0;
    case 'shg-msme':
      return false; // filled via section9 fpoGroups in tracker below
    case 'youth-training':
      return t.trainingPrograms.length > 0;
    case 'talent-directory':
      return t.villageTalents.length > 0;
    case 'farmer-support':
      return t.employmentEntries.some((r) => r.type === 'farmer-support');
    case 'women-stories':
      return t.employmentEntries.some((r) => r.type === 'women-stories');
    default:
      return false;
  }
}

function isFilledSection11(subId: string, t: Section11Payload): boolean {
  switch (subId) {
    case 'schools-performance':
      return t.schools.length > 0;
    case 'scholarships':
      return t.scholarships.length > 0;
    case 'career-guidance':
      return t.careerGuidance.length > 0;
    case 'sports-nss':
      return t.nssActivities.length > 0;
    case 'student-of-month':
      return t.studentAchievements.length > 0;
    case 'youth-speak':
    case 'success-stories':
      return t.youthStories.length > 0;
    default:
      return false;
  }
}

function isFilledSection12(
  subId: string,
  t: Section12Payload,
  section8Complaints?: Array<Record<string, unknown>>
): boolean {
  const complaints =
    t.complaints.length > 0 ? t.complaints : section8Complaints || [];
  switch (subId) {
    case 'complaint-form':
    case 'complaint-status':
    case 'suggestion-box':
    case 'monthly-resolution-report':
      return complaints.length > 0 || !!t.feedbackConfig?.portalEnabled;
    case 'escalation-matrix':
      return (
        t.escalationMatrix.length > 0 ||
        t.contacts.some((c) => c.type === 'escalation')
      );
    case 'whatsapp-helpline':
      return (
        t.contacts.some((c) => c.type === 'helpline' || c.type === 'whatsapp') ||
        !!(t.helplineSettings?.tollFree || t.helplineSettings?.whatsapp)
      );
    default:
      return false;
  }
}

function isFilledSection13(subId: string, t: Section13Payload): boolean {
  switch (subId) {
    case 'tree-plantation':
      return t.initiatives.some(
        (r) =>
          String(r.category || '').toLowerCase().includes('tree') ||
          String(r.title || '').includes('वृक्ष') ||
          t.initiatives.length > 0
      );
    case 'plastic-free':
      return t.initiatives.some(
        (r) =>
          String(r.category || '').toLowerCase().includes('plastic') ||
          String(r.title || '').includes('प्लास्टिक') ||
          t.initiatives.length > 0
      );
    case 'waste-segregation':
      return t.wastePrograms.length > 0;
    case 'rainwater-solar':
      return t.waterProjects.length > 0;
    case 'green-scoreboard':
      return t.metrics.length > 0;
    case 'adopt-a-tree':
      return t.adoptedTrees.length > 0;
    case 'agri-livelihood':
      return t.events.length > 0;
    default:
      return false;
  }
}

function isFilledSection14(
  subId: string,
  t: Section14Payload,
  section9Gallery?: Array<Record<string, unknown>>,
  section3BeforeAfter?: Array<Record<string, unknown>>
): boolean {
  const gallery =
    t.galleryItems.length > 0 ? t.galleryItems : section9Gallery || [];
  const thenNow =
    t.thenNowItems.length > 0 ? t.thenNowItems : section3BeforeAfter || [];
  switch (subId) {
    case 'photo-gallery':
      return gallery.some(
        (r) => r.type === 'photo' || r.category === 'photos' || r.category === 'virtual-gallery'
      );
    case 'video-gallery':
      return gallery.some(
        (r) => r.type === 'video' || r.category === 'videos' || r.category === 'gaoncha-aawaz'
      );
    case 'press-media':
      return gallery.some((r) => r.category === 'press');
    case 'mini-documentaries':
      return gallery.some((r) => r.category === 'mini-docs');
    case 'then-now-slider':
      return thenNow.length > 0;
    default:
      return false;
  }
}

function isFilledSection15(subId: string, t: Section15Payload): boolean {
  switch (subId) {
    case 'office-contact':
      return !!(
        String(t.officeDetails.address || '').trim() ||
        String(t.officeDetails.phone || '').trim() ||
        t.teamMembers.length > 0
      );
    case 'office-map':
      return !!String(t.mapSettings.embedUrl || '').trim();
    case 'contact-feedback':
      return !!t.feedbackConfig?.portalEnabled;
    case 'partners':
      return t.departments.length > 0;
    case 'become-volunteer':
      return t.volunteers.length > 0;
    default:
      return false;
  }
}

function isFilledSection16(subId: string, t: Section16Payload): boolean {
  switch (subId) {
    case 'dashboard-kpis':
      return t.kpis.length > 0;
    case 'grievance-trees-kpi':
      return t.progressIndicators.length > 0;
    case 'realtime-dashboard':
      return !!(
        String(t.overview.title || '').trim() || String(t.overview.subtitle || '').trim()
      );
    case 'ward-comparison':
      return t.wards.length > 0;
    case 'top5-achievements':
      return t.achievements.length > 0;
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
    section5?: Section5Payload;
    section6?: Section6Payload;
    section7?: Section7Payload;
    section8?: Section8Payload;
    section9?: Section9Payload;
    section10?: Section10Payload;
    section11?: Section11Payload;
    section12?: Section12Payload;
    section13?: Section13Payload;
    section14?: Section14Payload;
    section15?: Section15Payload;
    section16?: Section16Payload;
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

      if (section.id === 'announcements' && extras?.section5) {
        return buildSectionTracker(section, (subId) =>
          isFilledSection5(subId, extras.section5!)
        );
      }

      if (section.id === 'infrastructure' && extras?.section6) {
        return buildSectionTracker(section, (subId) =>
          isFilledSection6(subId, extras.section6!)
        );
      }

      if (section.id === 'budget' && extras?.section7) {
        return buildSectionTracker(section, (subId) =>
          isFilledSection7(subId, extras.section7!)
        );
      }

      if (section.id === 'citizen-services' && extras?.section8) {
        return buildSectionTracker(section, (subId) =>
          isFilledSection8(subId, extras.section8!)
        );
      }

      if (section.id === 'culture' && extras?.section9) {
        return buildSectionTracker(section, (subId) =>
          isFilledSection9(subId, extras.section9!)
        );
      }

      if (section.id === 'employment' && extras?.section10) {
        return buildSectionTracker(section, (subId) => {
          if (subId === 'shg-msme') {
            return (extras.section9?.fpoGroups.length ?? 0) > 0;
          }
          return isFilledSection10(subId, extras.section10!);
        });
      }

      if (section.id === 'education' && extras?.section11) {
        return buildSectionTracker(section, (subId) =>
          isFilledSection11(subId, extras.section11!)
        );
      }

      if (section.id === 'grievance' && extras?.section12) {
        return buildSectionTracker(section, (subId) =>
          isFilledSection12(subId, extras.section12!, extras.section8?.complaints)
        );
      }

      if (section.id === 'environment' && extras?.section13) {
        return buildSectionTracker(section, (subId) =>
          isFilledSection13(subId, extras.section13!)
        );
      }

      if (section.id === 'gallery' && extras?.section14) {
        return buildSectionTracker(section, (subId) =>
          isFilledSection14(
            subId,
            extras.section14!,
            extras.section9?.gallery,
            extras.section3?.beforeAfter
          )
        );
      }

      if (section.id === 'contact' && extras?.section15) {
        return buildSectionTracker(section, (subId) =>
          isFilledSection15(subId, extras.section15!)
        );
      }

      if (section.id === 'dashboard' && extras?.section16) {
        return buildSectionTracker(section, (subId) =>
          isFilledSection16(subId, extras.section16!)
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
