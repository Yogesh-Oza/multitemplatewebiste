import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { hasPremiumAccess, isFreeApiPath } from '@/lib/subscription-access';

export function getSubdomainFromRequest(request: NextRequest): string | null {
  // First check if middleware set a subdomain header
  const subdomainHeader = request.headers.get('x-subdomain');
  if (subdomainHeader) {
    return subdomainHeader;
  }
  
  const hostname = request.headers.get('host') || '';
  
  // Remove port if present
  const host = hostname.split(':')[0];
  
  // Split by dots
  const parts = host.split('.');
  
  // For localhost development, check if first part is not 'www' or 'localhost'
  if (parts.length >= 2 && parts[0] !== 'www' && parts[0] !== 'localhost') {
    return parts[0];
  }
  
  return null;
}

export async function getSubdomainId(request: NextRequest): Promise<string | null> {
  const subdomain = getSubdomainFromRequest(request);
  
  if (!subdomain || subdomain === 'www' || subdomain === 'mahagp') {
    return null;
  }

  try {
    const subdomainData = await prisma.subdomain.findUnique({
      where: { subdomain },
      select: { id: true, isActive: true }
    });

    if (!subdomainData || !subdomainData.isActive) {
      return null;
    }

    return subdomainData.id;
  } catch (error) {
    console.error('Error fetching subdomain:', error);
    return null;
  }
}

export type ValidateSubdomainResult = {
  isValid: boolean;
  subdomainId: string | null;
  subdomain: string | null;
  subscriptionRequired?: boolean;
};

export async function validateSubdomain(
  request: NextRequest
): Promise<ValidateSubdomainResult> {
  const subdomain = getSubdomainFromRequest(request);
  
  if (!subdomain || subdomain === 'www' || subdomain === 'mahagp') {
    return { isValid: false, subdomainId: null, subdomain: null };
  }

  try {
    const subdomainData = await prisma.subdomain.findUnique({
      where: { subdomain },
      select: {
        id: true,
        isActive: true,
        trialEndsAt: true,
        subscriptionEndsAt: true,
      },
    });

    if (!subdomainData || !subdomainData.isActive) {
      return { isValid: false, subdomainId: null, subdomain };
    }

    const method = request.method.toUpperCase();
    const pathname = new URL(request.url).pathname;
    const isMutation = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method);

    if (isMutation && !isFreeApiPath(pathname) && !hasPremiumAccess(subdomainData)) {
      return {
        isValid: false,
        subdomainId: subdomainData.id,
        subdomain,
        subscriptionRequired: true,
      };
    }

    return { isValid: true, subdomainId: subdomainData.id, subdomain };
  } catch (error) {
    console.error('Error validating subdomain:', error);
    return { isValid: false, subdomainId: null, subdomain };
  }
}

/** Prefer this when returning validateSubdomain failures from route handlers */
export function subdomainValidationError(result: ValidateSubdomainResult) {
  if (result.subscriptionRequired) {
    return NextResponse.json(
      {
        error: 'Subscription required',
        code: 'SUBSCRIPTION_REQUIRED',
        message: 'या वैशिष्ट्यासाठी सब्स्क्रिप्शन आवश्यक आहे',
      },
      { status: 403 }
    );
  }
  return NextResponse.json(
    { message: 'Invalid or inactive subdomain' },
    { status: 404 }
  );
}
