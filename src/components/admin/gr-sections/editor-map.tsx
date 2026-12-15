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
