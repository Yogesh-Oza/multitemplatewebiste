import type { PrismaClient } from '@prisma/client';
import { applyDefaultGovernanceTemplateToSubdomain } from '@/lib/apply-default-governance-template';

type ContentClient = PrismaClient;

/**
 * Lightweight check: does this village site already have any website content?
 * Account / subscription / admin user rows are ignored.
 */
export async function subdomainHasWebsiteContent(
  prisma: ContentClient,
  subdomainId: string
): Promise<boolean> {
  const [
    villageInfo,
    heroImages,
    announcements,
    newsItems,
    gallery,
    projects,
    departments,
    facilities,
    leaders,
    teamMembers,
    officeDetails,
    roles,
    emergencyContacts,
    historyCards,
    programs,
    governmentSchemes,
    communicationPosts,
    citizenServices,
    sectionContents,
  ] = await Promise.all([
    prisma.villageInfo.count({ where: { subdomainId } }),
    prisma.heroImage.count({ where: { subdomainId } }),
    prisma.announcement.count({ where: { subdomainId } }),
    prisma.newsItem.count({ where: { subdomainId } }),
    prisma.gallery.count({ where: { subdomainId } }),
    prisma.project.count({ where: { subdomainId } }),
    prisma.department.count({ where: { subdomainId } }),
    prisma.facility.count({ where: { subdomainId } }),
    prisma.leader.count({ where: { subdomainId } }),
    prisma.teamMember.count({ where: { subdomainId } }),
    prisma.officeDetails.count({ where: { subdomainId } }),
    prisma.role.count({ where: { subdomainId } }),
    prisma.emergencyContact.count({ where: { subdomainId } }),
    prisma.historyCard.count({ where: { subdomainId } }),
    prisma.program.count({ where: { subdomainId } }),
    prisma.governmentScheme.count({ where: { subdomainId } }),
    prisma.communicationPost.count({ where: { subdomainId } }),
    prisma.citizenService.count({ where: { subdomainId } }),
    prisma.sectionContent.count({ where: { subdomainId } }),
  ]);

  return (
    villageInfo +
      heroImages +
      announcements +
      newsItems +
      gallery +
      projects +
      departments +
      facilities +
      leaders +
      teamMembers +
      officeDetails +
      roles +
      emergencyContacts +
      historyCards +
      programs +
      governmentSchemes +
      communicationPosts +
      citizenServices +
      sectionContents >
    0
  );
}

/**
 * Wipe website content for a subdomain and re-apply the default governance template.
 * Does NOT delete AdminUser, Subdomain account fields, subscription, or activity logs.
 */
export async function resetSubdomainWebsiteContentToDefault(
  prisma: ContentClient,
  subdomain: {
    id: string;
    subdomain: string;
    phone: string;
    email: string;
    address: string;
  }
): Promise<void> {
  const sid = subdomain.id;

  await prisma.$transaction(async (tx) => {
    await Promise.all([
      tx.sectionContent.deleteMany({ where: { subdomainId: sid } }),
      tx.sectionUpdateTracker.deleteMany({ where: { subdomainId: sid } }),
      tx.villageInfo.deleteMany({ where: { subdomainId: sid } }),
      tx.heroImage.deleteMany({ where: { subdomainId: sid } }),
      tx.homepageSettings.deleteMany({ where: { subdomainId: sid } }),
      tx.announcement.deleteMany({ where: { subdomainId: sid } }),
      tx.newsItem.deleteMany({ where: { subdomainId: sid } }),
      tx.dailyMessage.deleteMany({ where: { subdomainId: sid } }),
      tx.progressMetric.deleteMany({ where: { subdomainId: sid } }),
      tx.leader.deleteMany({ where: { subdomainId: sid } }),
      tx.teamMember.deleteMany({ where: { subdomainId: sid } }),
      tx.officeDetails.deleteMany({ where: { subdomainId: sid } }),
      tx.role.deleteMany({ where: { subdomainId: sid } }),
      tx.emergencyContact.deleteMany({ where: { subdomainId: sid } }),
      tx.historyCard.deleteMany({ where: { subdomainId: sid } }),
      tx.timelineItem.deleteMany({ where: { subdomainId: sid } }),
      tx.culturalHeritage.deleteMany({ where: { subdomainId: sid } }),
      tx.program.deleteMany({ where: { subdomainId: sid } }),
      tx.gallery.deleteMany({ where: { subdomainId: sid } }),
      tx.facility.deleteMany({ where: { subdomainId: sid } }),
      tx.contact.deleteMany({ where: { subdomainId: sid } }),
      tx.mapSettings.deleteMany({ where: { subdomainId: sid } }),
      tx.incomeExpense.deleteMany({ where: { subdomainId: sid } }),
      tx.department.deleteMany({ where: { subdomainId: sid } }),
      tx.governmentScheme.deleteMany({ where: { subdomainId: sid } }),
      tx.applicationProcessConfig.deleteMany({ where: { subdomainId: sid } }),
      tx.beneficiaryStory.deleteMany({ where: { subdomainId: sid } }),
      tx.wardCoverageData.deleteMany({ where: { subdomainId: sid } }),
      tx.footerContent.deleteMany({ where: { subdomainId: sid } }),
      tx.governmentResolution.deleteMany({ where: { subdomainId: sid } }),
      tx.project.deleteMany({ where: { subdomainId: sid } }),
      tx.complaint.deleteMany({ where: { subdomainId: sid } }),
      tx.qRCodeSettings.deleteMany({ where: { subdomainId: sid } }),
      tx.impactDashboardMetric.deleteMany({ where: { subdomainId: sid } }),
      tx.beforeAfterGallery.deleteMany({ where: { subdomainId: sid } }),
      tx.sankalpItem.deleteMany({ where: { subdomainId: sid } }),
      tx.meetingNotification.deleteMany({ where: { subdomainId: sid } }),
      tx.circular.deleteMany({ where: { subdomainId: sid } }),
      tx.importantDeadline.deleteMany({ where: { subdomainId: sid } }),
      tx.downloadableFile.deleteMany({ where: { subdomainId: sid } }),
      tx.calendarEvent.deleteMany({ where: { subdomainId: sid } }),
      tx.communicationPost.deleteMany({ where: { subdomainId: sid } }),
      tx.rtiMandatoryDisclosureItem.deleteMany({ where: { subdomainId: sid } }),
      tx.rtiFormLink.deleteMany({ where: { subdomainId: sid } }),
      tx.gramSabhaMeeting.deleteMany({ where: { subdomainId: sid } }),
      tx.villageStatistics.deleteMany({ where: { subdomainId: sid } }),
      tx.citizenService.deleteMany({ where: { subdomainId: sid } }),
      tx.jobOpportunity.deleteMany({ where: { subdomainId: sid } }),
      tx.tender.deleteMany({ where: { subdomainId: sid } }),
      tx.trainingProgram.deleteMany({ where: { subdomainId: sid } }),
      tx.fPOGroup.deleteMany({ where: { subdomainId: sid } }),
      tx.villageTalent.deleteMany({ where: { subdomainId: sid } }),
      tx.school.deleteMany({ where: { subdomainId: sid } }),
      tx.scholarshipScheme.deleteMany({ where: { subdomainId: sid } }),
      tx.studentAchievement.deleteMany({ where: { subdomainId: sid } }),
      tx.careerGuidance.deleteMany({ where: { subdomainId: sid } }),
      tx.nSSActivity.deleteMany({ where: { subdomainId: sid } }),
      tx.youthSuccessStory.deleteMany({ where: { subdomainId: sid } }),
      tx.environmentalMetric.deleteMany({ where: { subdomainId: sid } }),
      tx.greenInitiative.deleteMany({ where: { subdomainId: sid } }),
      tx.wasteManagementProgram.deleteMany({ where: { subdomainId: sid } }),
      tx.waterConservationProject.deleteMany({ where: { subdomainId: sid } }),
      tx.adoptedTree.deleteMany({ where: { subdomainId: sid } }),
      tx.environmentEvent.deleteMany({ where: { subdomainId: sid } }),
      tx.dashboardMetric.deleteMany({ where: { subdomainId: sid } }),
      tx.dashboardOverview.deleteMany({ where: { subdomainId: sid } }),
      tx.dashboardKpiMetric.deleteMany({ where: { subdomainId: sid } }),
      tx.dashboardProgressIndicator.deleteMany({ where: { subdomainId: sid } }),
      tx.dashboardContentStat.deleteMany({ where: { subdomainId: sid } }),
      tx.dashboardWardComparison.deleteMany({ where: { subdomainId: sid } }),
      tx.dashboardAchievement.deleteMany({ where: { subdomainId: sid } }),
      tx.dashboardRecentActivity.deleteMany({ where: { subdomainId: sid } }),
      tx.socialFeed.deleteMany({ where: { subdomainId: sid } }),
      tx.infrastructurePageSetting.deleteMany({ where: { subdomainId: sid } }),
      tx.infrastructureFacility.deleteMany({ where: { subdomainId: sid } }),
      tx.smartVillageMetric.deleteMany({ where: { subdomainId: sid } }),
      tx.serviceStatusItem.deleteMany({ where: { subdomainId: sid } }),
      tx.waterSanitationSnapshot.deleteMany({ where: { subdomainId: sid } }),
      tx.waterSanitationFacility.deleteMany({ where: { subdomainId: sid } }),
      tx.roadsLightingSnapshot.deleteMany({ where: { subdomainId: sid } }),
      tx.roadsLightingFacility.deleteMany({ where: { subdomainId: sid } }),
      tx.educationHealthSnapshot.deleteMany({ where: { subdomainId: sid } }),
      tx.educationHealthFacility.deleteMany({ where: { subdomainId: sid } }),
      tx.employment.deleteMany({ where: { subdomainId: sid } }),
      tx.employmentContactInfo.deleteMany({ where: { subdomainId: sid } }),
      tx.educationItem.deleteMany({ where: { subdomainId: sid } }),
      tx.educationContactInfo.deleteMany({ where: { subdomainId: sid } }),
      tx.environmentInitiative.deleteMany({ where: { subdomainId: sid } }),
      tx.environmentContactInfo.deleteMany({ where: { subdomainId: sid } }),
    ]);

    // Optional 1:1 relations
    try {
      await tx.rtiOfficeProfile.deleteMany({ where: { subdomainId: sid } });
    } catch {
      // ignore if model/relation missing in older DBs
    }
  });

  await applyDefaultGovernanceTemplateToSubdomain(prisma, {
    id: subdomain.id,
    subdomain: subdomain.subdomain,
    phone: subdomain.phone,
    email: subdomain.email,
    address: subdomain.address,
  }, { includeDemo: false });
}
