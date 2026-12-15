'use client';

import type { GrEditorKey } from '@/lib/gr-sections';
import { HeroImagesSection } from '@/components/admin/homepage/hero-images-section';
import { VillageInfoSection } from '@/components/admin/homepage/village-info-section';
import { NewsUpdatesSection } from '@/components/admin/homepage/news-updates-section';
import { DailyMessageSection } from '@/components/admin/homepage/daily-message-section';
import { ProgressMetricsSection } from '@/components/admin/homepage/progress-metrics-section';
import { HistorySection } from '@/components/admin/homepage/history-section';
import { LeadersSection } from '@/components/admin/homepage/leaders-section';
import { OfficeDetailsAdmin } from '@/components/admin/about/office-details-admin';
import { RolesAdmin } from '@/components/admin/about/roles-admin';
import { EmergencyContactsAdmin } from '@/components/admin/about/emergency-contacts-admin';
import { TeamMembersAdmin } from '@/components/admin/about/team-members-admin';
import { WeatherWidgetForm } from '@/components/admin/gr-sections/weather-widget-form';
import { VisionMissionForm } from '@/components/admin/gr-sections/vision-mission-form';
import { LanguageSwitchInfo } from '@/components/admin/gr-sections/language-switch-info';
import { WelcomeVideoAdmin } from '@/components/admin/gr-sections/welcome-video-admin';
import { AdminLinkEditor } from '@/components/admin/gr-sections/admin-link-editor';
import {
  ProjectsAdmin,
  type ProjectStatusFilter,
} from '@/components/admin/projects/projects-admin';
import { BeforeAfterGalleryAdmin } from '@/components/admin/projects/before-after-gallery-admin';
import { SankalpTrackerAdmin } from '@/components/admin/projects/sankalp-tracker-admin';
import { ImpactDashboardAdmin } from '@/components/admin/impact/impact-dashboard-admin';
import { GovernmentSchemesAdmin } from '@/components/admin/schemes/government-schemes-admin';
import { ApplicationProcessAdmin } from '@/components/admin/schemes/application-process-admin';
import { WardCoverageAdmin } from '@/components/admin/schemes/ward-coverage-admin';
import { BeneficiaryStoriesAdmin } from '@/components/admin/schemes/beneficiary-stories-admin';
import { MeetingNotificationsAdmin } from '@/components/admin/announcements/meeting-notifications-admin';
import { CircularsAdmin } from '@/components/admin/announcements/circulars-admin';
import { ImportantDeadlinesAdmin } from '@/components/admin/announcements/important-deadlines-admin';
import { DownloadableFilesAdmin } from '@/components/admin/announcements/downloadable-files-admin';
import { CalendarEventsAdmin } from '@/components/admin/announcements/calendar-events-admin';
import { CommunicationsAdmin } from '@/components/admin/communications/communications-admin';
import { GramSabhaAdmin } from '@/components/admin/communications/gram-sabha-admin';
import { WaterSanitationAdmin } from '@/components/admin/infrastructure/water-sanitation-admin';
import { RoadsLightingAdmin } from '@/components/admin/infrastructure/roads-lighting-admin';
import { EducationHealthAdmin } from '@/components/admin/infrastructure/education-health-admin';
import { FacilitiesAdmin } from '@/components/admin/infrastructure/facilities-admin';
import { SmartVillageAdmin } from '@/components/admin/infrastructure/smart-village-admin';
import { IncomeExpenseAdmin } from '@/components/admin/budget/income-expense-admin';
import { RtiAdmin } from '@/components/admin/budget/rti-admin';
import { VillageStatisticsAdmin } from '@/components/admin/budget/village-statistics-admin';
import { CitizenServicesAdmin } from '@/components/admin/citizen-services/citizen-services-admin';
import { FeedbackAdmin } from '@/components/admin/citizen-services/feedback-admin';
import { QRCodeSettingsSection } from '@/components/admin/homepage/qr-code-settings-section';
import {
  CulturalHeritageAdmin,
  type HeritageFocusCategory,
} from '@/components/admin/culture/cultural-heritage-admin';
import { ProgramsAdmin } from '@/components/admin/culture/programs-admin';
import {
  GalleryAdmin,
  type GalleryFocusCategory,
} from '@/components/admin/culture/gallery-admin';
import { EmploymentSkillAdmin } from '@/components/admin/employment/employment-skill-admin';
import { EmploymentEntriesAdmin } from '@/components/admin/employment/employment-entries-admin';
import { EducationYouthAdmin } from '@/components/admin/education/education-youth-admin';
import { HelplineContactsAdmin } from '@/components/admin/grievance/helpline-contacts-admin';
import { EnvironmentSustainabilityAdmin } from '@/components/admin/environment/environment-sustainability-admin';
import { ContactCollaborationAdmin } from '@/components/admin/contact/contact-collaboration-admin';
import { DepartmentsAdmin } from '@/components/admin/contact/departments-admin';
import { VolunteerContactsAdmin } from '@/components/admin/contact/volunteer-contacts-admin';
import { DashboardMetricsAdmin } from '@/components/admin/dashboard/dashboard-metrics-admin';

function projectStatusForSub(subSectionId: string): ProjectStatusFilter | undefined {
  if (subSectionId === 'completed-projects') return 'completed';
  if (subSectionId === 'ongoing-projects') return 'ongoing';
  if (subSectionId === 'proposed-projects') return 'upcoming';
  return undefined;
}

export function GrSubsectionEditor({
  editor,
  sectionId,
  subSectionId,
  adminHref,
  titleMr,
  helpMr,
  mode = 'village',
}: {
  editor: GrEditorKey;
  sectionId: string;
  subSectionId: string;
  adminHref?: string;
  titleMr?: string;
  helpMr?: string;
  mode?: 'village' | 'defaults';
}) {
  switch (editor) {
    case 'hero-banner':
      return <HeroImagesSection />;
    case 'quick-info':
      return <VillageInfoSection />;
    case 'news-updates':
      return <NewsUpdatesSection />;
    case 'weather-widget':
      return <WeatherWidgetForm sectionId={sectionId} subSectionId={subSectionId} />;
    case 'daily-message':
      return <DailyMessageSection />;
    case 'language-switch':
      return <LanguageSwitchInfo />;
    case 'welcome-video':
      return <WelcomeVideoAdmin />;
    case 'progress-meter':
      return <ProgressMetricsSection />;
    case 'village-history':
      return mode === 'defaults' ? (
        <AdminLinkEditor
          mode="defaults"
          adminHref="/admin/gr-sections/about/village-history"
          titleMr={titleMr}
          helpMr={helpMr}
        />
      ) : (
        <HistorySection />
      );
    case 'panchayat-structure':
      return mode === 'defaults' ? (
        <AdminLinkEditor mode="defaults" adminHref="/admin/about" titleMr={titleMr} helpMr={helpMr} />
      ) : (
        <TeamMembersAdmin />
      );
    case 'office-details':
      return mode === 'defaults' ? (
        <AdminLinkEditor mode="defaults" adminHref="/admin/about" titleMr={titleMr} helpMr={helpMr} />
      ) : (
        <OfficeDetailsAdmin />
      );
    case 'roles-responsibilities':
      return mode === 'defaults' ? (
        <AdminLinkEditor mode="defaults" adminHref="/admin/about" titleMr={titleMr} helpMr={helpMr} />
      ) : (
        <RolesAdmin />
      );
    case 'emergency-contacts':
      return mode === 'defaults' ? (
        <AdminLinkEditor mode="defaults" adminHref="/admin/about" titleMr={titleMr} helpMr={helpMr} />
      ) : (
        <EmergencyContactsAdmin />
      );
    case 'vision-mission':
      return mode === 'defaults' ? (
        <AdminLinkEditor mode="defaults" adminHref="/admin/about" titleMr={titleMr} helpMr={helpMr} />
      ) : (
        <VisionMissionForm sectionId={sectionId} subSectionId={subSectionId} />
      );
    case 'know-leaders':
      return mode === 'defaults' ? (
        <AdminLinkEditor
          mode="defaults"
          adminHref="/admin/gr-sections/about/know-leaders"
          titleMr={titleMr}
          helpMr={helpMr}
        />
      ) : (
        <LeadersSection />
      );
    case 'projects-list':
      return (
        <ProjectsAdmin
          statusFilter={projectStatusForSub(subSectionId)}
          hidePageHeader
        />
      );
    case 'before-after-gallery':
      return <BeforeAfterGalleryAdmin hidePageHeader />;
    case 'sankalp-tracker':
      return <SankalpTrackerAdmin hidePageHeader />;
    case 'impact-dashboard':
      return <ImpactDashboardAdmin hidePageHeader />;
    case 'gov-schemes':
      return <GovernmentSchemesAdmin hidePageHeader />;
    case 'application-process':
      return <ApplicationProcessAdmin hidePageHeader />;
    case 'ward-coverage':
      return <WardCoverageAdmin hidePageHeader />;
    case 'beneficiary-stories':
      return <BeneficiaryStoriesAdmin hidePageHeader />;
    case 'meeting-notices':
      return <MeetingNotificationsAdmin hidePageHeader />;
    case 'circulars-orders':
      return <CircularsAdmin hidePageHeader />;
    case 'important-deadlines':
      return <ImportantDeadlinesAdmin hidePageHeader />;
    case 'downloads':
      return <DownloadableFilesAdmin hidePageHeader />;
    case 'village-calendar':
      return <CalendarEventsAdmin hidePageHeader />;
    case 'notices-comms':
      return <CommunicationsAdmin hidePageHeader />;
    case 'gram-sabha-records':
      return <GramSabhaAdmin hidePageHeader />;
    case 'water-sanitation':
      return <WaterSanitationAdmin hidePageHeader />;
    case 'roads-lighting':
      return <RoadsLightingAdmin hidePageHeader />;
    case 'schools-health':
      return <EducationHealthAdmin hidePageHeader />;
    case 'community-facilities':
      return <FacilitiesAdmin hidePageHeader />;
    case 'connectivity':
      return <FacilitiesAdmin hidePageHeader categoryFilter="संचार" />;
    case 'health-camps':
      return <FacilitiesAdmin hidePageHeader categoryFilter="आरोग्य" />;
    case 'infra-map':
      return <SmartVillageAdmin hidePageHeader mode="map" />;
    case 'smart-village-dashboard':
      return <SmartVillageAdmin hidePageHeader mode="dashboard" />;
    case 'income-expense': {
      const focus =
        subSectionId === 'income-sources'
          ? 'income'
          : subSectionId === 'expenditure'
            ? 'expense'
            : 'all';
      return <IncomeExpenseAdmin hidePageHeader focus={focus} />;
    }
    case 'rti-disclosure':
      return <RtiAdmin hidePageHeader />;
    case 'village-statistics':
      return <VillageStatisticsAdmin hidePageHeader />;
    case 'citizen-service-links':
      return <CitizenServicesAdmin hidePageHeader />;
    case 'feedback-inbox':
      return <FeedbackAdmin hidePageHeader />;
    case 'online-tax-qr':
      return <QRCodeSettingsSection />;
    case 'cultural-heritage': {
      const catMap: Record<string, HeritageFocusCategory> = {
        'heritage-sites': 'heritage',
        'folk-arts': 'folk-arts',
        homestay: 'homestay',
        'notable-people': 'notable-people',
        'local-products': 'local-products',
      };
      return (
        <CulturalHeritageAdmin
          hidePageHeader
          focusCategory={catMap[subSectionId] || 'all'}
        />
      );
    }
    case 'cultural-programs':
      return <ProgramsAdmin hidePageHeader />;
    case 'gallery-media': {
      const catMap: Record<string, GalleryFocusCategory> = {
        'gaoncha-aawaz': 'gaoncha-aawaz',
        'virtual-gallery': 'virtual-gallery',
        'photo-gallery': 'photos',
        'video-gallery': 'videos',
        'press-media': 'press',
        'mini-documentaries': 'mini-docs',
      };
      return (
        <GalleryAdmin
          hidePageHeader
          focusCategory={catMap[subSectionId] || 'all'}
        />
      );
    }
    case 'fpo-groups':
      return <EmploymentSkillAdmin hidePageHeader focusTab="fpo" />;
    case 'employment-skill': {
      const tabMap: Record<string, 'jobs' | 'tenders' | 'training' | 'fpo' | 'talent' | 'all'> = {
        'jobs-tenders': 'jobs',
        'shg-msme': 'fpo',
        'youth-training': 'training',
        'talent-directory': 'talent',
      };
      return (
        <EmploymentSkillAdmin
          hidePageHeader
          focusTab={tabMap[subSectionId] || 'all'}
        />
      );
    }
    case 'employment-entries':
      return (
        <EmploymentEntriesAdmin
          hidePageHeader
          focus={subSectionId === 'women-stories' ? 'women-stories' : 'farmer-support'}
        />
      );
    case 'education-youth': {
      const tabMap: Record<
        string,
        'schools' | 'scholarships' | 'achievements' | 'career' | 'nss' | 'youth' | 'contact' | 'all'
      > = {
        'schools-performance': 'schools',
        scholarships: 'scholarships',
        'career-guidance': 'career',
        'sports-nss': 'nss',
        'student-of-month': 'achievements',
        'youth-speak': 'youth',
        'success-stories': 'youth',
      };
      return (
        <EducationYouthAdmin
          hidePageHeader
          focusTab={tabMap[subSectionId] || 'all'}
        />
      );
    }
    case 'grievance-inbox': {
      const focus =
        subSectionId === 'suggestion-box'
          ? 'suggestions'
          : subSectionId === 'monthly-resolution-report'
            ? 'report'
            : 'inbox';
      return <FeedbackAdmin hidePageHeader focus={focus} />;
    }
    case 'helpline-contacts':
      return (
        <HelplineContactsAdmin
          hidePageHeader
          focus={subSectionId === 'escalation-matrix' ? 'escalation' : 'helpline'}
        />
      );
    case 'environment-sustainability': {
      const tabMap: Record<
        string,
        'metrics' | 'initiatives' | 'waste' | 'water' | 'trees' | 'events' | 'contact' | 'all'
      > = {
        'tree-plantation': 'initiatives',
        'plastic-free': 'initiatives',
        'waste-segregation': 'waste',
        'rainwater-solar': 'water',
        'green-scoreboard': 'metrics',
        'adopt-a-tree': 'trees',
        'agri-livelihood': 'events',
      };
      return (
        <EnvironmentSustainabilityAdmin
          hidePageHeader
          focusTab={tabMap[subSectionId] || 'all'}
        />
      );
    }
    case 'contact-collaboration': {
      const tabMap: Record<string, 'office' | 'map' | 'team' | 'all'> = {
        'office-contact': 'office',
        'office-map': 'map',
      };
      return (
        <ContactCollaborationAdmin
          hidePageHeader
          focusTab={tabMap[subSectionId] || 'all'}
        />
      );
    }
    case 'departments-list':
      return <DepartmentsAdmin hidePageHeader />;
    case 'volunteer-contacts':
      return <VolunteerContactsAdmin hidePageHeader />;
    case 'dashboard-metrics': {
      const tabMap: Record<
        string,
        'overview' | 'kpi' | 'progress' | 'wards' | 'achievements' | 'all'
      > = {
        'dashboard-kpis': 'kpi',
        'grievance-trees-kpi': 'progress',
        'realtime-dashboard': 'overview',
        'ward-comparison': 'wards',
        'top5-achievements': 'achievements',
      };
      return (
        <DashboardMetricsAdmin
          hidePageHeader
          focusTab={tabMap[subSectionId] || 'all'}
        />
      );
    }
    case 'admin-link':
      return (
        <AdminLinkEditor
          adminHref={adminHref}
          titleMr={titleMr}
          helpMr={helpMr}
          mode={mode}
        />
      );
    default:
      return (
        <p className="text-gray-500 text-sm">या उप-विभागासाठी फॉर्म लवकरच उपलब्ध होईल.</p>
      );
  }
}
