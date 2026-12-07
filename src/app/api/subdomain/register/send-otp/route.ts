import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { sendRegistrationOtpEmail } from '@/lib/email';
import {
  OTP_TTL_MS,
  expiryFromNow,
  generateOtpCode,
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
      return NextResponse.json({ error: 'सबडोमेन सापडले नाही' }, { status: 404 });
    }

    if (existing.otpBypassEnabled) {
      return NextResponse.json({
        success: true,
        otpRequired: false,
        message: 'OTP बायपास सक्रिय आहे',
      });
    }

    const otp = generateOtpCode();
    const updateOtpHash = await hashSecret(otp);

    await prisma.subdomain.update({
      where: { id: existing.id },
      data: {
        updateOtpHash,
        updateOtpExpiresAt: expiryFromNow(OTP_TTL_MS),
        updateTokenHash: null,
        updateTokenExpiresAt: null,
      },
    });

    const emailResult = await sendRegistrationOtpEmail({
      to: existing.email,
      subdomain: existing.subdomain,
      villageName: existing.villageName,
      contactPerson: existing.contactPerson,
      otp,
    });

    if (!emailResult.success) {
      return NextResponse.json(
        { error: emailResult.error || 'OTP ईमेल पाठवता आला नाही' },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      otpRequired: true,
      maskedEmail: maskEmail(existing.email),
      expiresInHours: 24,
      message: 'OTP नोंदणीकृत ईमेलवर पाठवला आहे',
    });
  } catch (error) {
    console.error('Send registration OTP error:', error);
    return NextResponse.json({ error: 'आंतरिक सर्व्हर त्रुटी' }, { status: 500 });
  }
}
