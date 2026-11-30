import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { FREE_GR_SECTION_IDS, hasPremiumAccess } from '@/lib/subscription-access';

/**
 * Blocks GR section mutations for non-home sections when subscription/trial expired.
 * Returns a response to return immediately, or null if allowed.
 */
export async function guardGrSectionMutation(
  subdomainId: string,
  sectionId: string
): Promise<NextResponse | null> {
  if (FREE_GR_SECTION_IDS.has(sectionId)) {
    return null;
  }

  const subdomain = await prisma.subdomain.findUnique({
    where: { id: subdomainId },
    select: { trialEndsAt: true, subscriptionEndsAt: true },
  });

  if (!subdomain || hasPremiumAccess(subdomain)) {
    return null;
  }

  return NextResponse.json(
    {
      error: 'Subscription required',
      code: 'SUBSCRIPTION_REQUIRED',
      message: 'या वैशिष्ट्यासाठी सब्स्क्रिप्शन आवश्यक आहे',
    },
    { status: 403 }
  );
}
