import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { SiteAdminBlocked } from '@/components/layout/site-admin-blocked';
import { prisma } from '@/lib/prisma';
import {
  buildWhatsAppUrl,
  fillWhatsAppTemplate,
  getOrCreatePlatformSettings,
  toPublicPlatformSettings,
} from '@/lib/subscription';

interface SubdomainLayoutProps {
  children: React.ReactNode;
  params: Promise<{
    subdomain: string;
  }>;
}

export default async function SubdomainLayout({
  children,
  params,
}: SubdomainLayoutProps) {
  const { subdomain } = await params;

  let subdomainData: any = null;
  try {
    subdomainData = await prisma.subdomain.findUnique({
      where: { subdomain },
      include: {
        villageInfo: true,
        footerContent: true,
      },
    });
  } catch (e) {
    console.error('Failed to read subdomain from DB:', e);
  }

  if (!subdomainData || !subdomainData.isActive) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <p>Service temporarily unavailable. Please try again.</p>
      </div>
    );
  }

  if (subdomainData.adminBlockedAt) {
    const settings = await getOrCreatePlatformSettings();
    const publicSettings = toPublicPlatformSettings(settings);
    const host = `${subdomainData.subdomain}.mahagp.in`;
    const message = fillWhatsAppTemplate(
      settings.whatsappMessageTemplate ||
        'नमस्कार, {villageName} ({domain}) ची वेबसाइट ब्लॉक दिसत आहे. कृपया मदत करा.\n\nसंपर्क: {contactPerson}\nईमेल: {email}\nफोन: {phone}\nSubdomain ID: {subdomainId}',
      {
        domain: host,
        villageName: subdomainData.villageName,
        contactPerson: subdomainData.contactPerson || '',
        email: subdomainData.email || '',
        phone: subdomainData.phone || '',
        subdomainId: subdomainData.id,
      }
    );
    const whatsappNumber = String(settings.whatsappNumber || '').replace(/\D/g, '');
    const whatsappUrl = whatsappNumber
      ? buildWhatsAppUrl(whatsappNumber, message)
      : null;

    return (
      <SiteAdminBlocked
        villageName={subdomainData.villageName}
        reason={subdomainData.adminBlockReason}
        contactPhone={publicSettings.contactPhone}
        contactEmail={publicSettings.contactEmail}
        whatsappUrl={whatsappUrl}
        whatsappMessage={message}
      />
    );
  }

  return (
    <div className="flex min-h-screen max-w-full flex-col overflow-x-clip">
      <Header
        villageName={subdomainData.villageName}
        villageNameEn={subdomainData.villageNameEn}
        villageData={{
          villageLogo: subdomainData.villageInfo?.[0]?.villageLogo || undefined,
          villageName: subdomainData.villageInfo?.[0]?.villageName || undefined,
          villageNameEn: subdomainData.villageInfo?.[0]?.villageNameEn || undefined,
          satyamevJayateLogoUrl:
            subdomainData.villageInfo?.[0]?.satyamevJayateLogoUrl || undefined,
          digitalIndiaLogoUrl:
            subdomainData.villageInfo?.[0]?.digitalIndiaLogoUrl || undefined,
          govDeptText: subdomainData.villageInfo?.[0]?.govDeptText || undefined,
          officialSiteText: subdomainData.villageInfo?.[0]?.officialSiteText || undefined,
          publicQuickLinks: subdomainData.villageInfo?.[0]?.publicQuickLinks ?? undefined,
        }}
      />
      <main className="min-w-0 flex-1 overflow-x-clip">{children}</main>
      <Footer
        footerContent={
          subdomainData.footerContent?.[0]
            ? {
                ...subdomainData.footerContent[0],
                socialMedia: Array.isArray(subdomainData.footerContent[0].socialMedia)
                  ? (subdomainData.footerContent[0].socialMedia as any[])
                  : [],
              }
            : null
        }
      />
    </div>
  );
}
