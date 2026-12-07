import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  UPDATE_TOKEN_TTL_MS,
  expiryFromNow,
  generateUpdateToken,
  hashSecret,
  maskEmail,
} from '@/lib/register-otp';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const subdomain = typeof body.subdomain === 'string' ? body.subdomain.trim().toLowerCase() : '';

    if (!subdomain) {
      return NextResponse.json({ error: 'सबडोमेन आवश्यक आहे' }, { status: 400 });
    }

    const existing = await prisma.subdomain.findUnique({
      where: { subdomain },
    });

    if (!existing) {
      return NextResponse.json({
        exists: false,
        otpRequired: false,
      });
    }

    const otpRequired = !existing.otpBypassEnabled;
    let updateToken: string | undefined;

    // When OTP is bypassed, issue update token immediately
    if (!otpRequired) {
      updateToken = generateUpdateToken();
      const updateTokenHash = await hashSecret(updateToken);
      await prisma.subdomain.update({
        where: { id: existing.id },
        data: {
          updateTokenHash,
          updateTokenExpiresAt: expiryFromNow(UPDATE_TOKEN_TTL_MS),
          updateOtpHash: null,
          updateOtpExpiresAt: null,
        },
      });
    }

    return NextResponse.json({
      exists: true,
      otpRequired,
      otpBypassEnabled: existing.otpBypassEnabled,
      maskedEmail: maskEmail(existing.email),
      updateToken,
      prefill: {
        villageName: existing.villageName,
        villageNameEn: existing.villageNameEn,
        contactPerson: existing.contactPerson,
        email: existing.email,
        phone: existing.phone,
        address: existing.address || '',
        description: existing.description || '',
        districtId: existing.districtId || '',
        districtName: existing.districtName || '',
        subDistrictId: existing.subDistrictId || '',
        subDistrictName: existing.subDistrictName || '',
        villageId: existing.villageId || '',
        villageNameLocal: existing.villageNameLocal || '',
      },
    });
  } catch (error) {
    console.error('Subdomain register check error:', error);
    return NextResponse.json({ error: 'आंतरिक सर्व्हर त्रुटी' }, { status: 500 });
  }
}
