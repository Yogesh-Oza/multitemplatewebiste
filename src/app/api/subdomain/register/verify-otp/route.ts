import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  UPDATE_TOKEN_TTL_MS,
  expiryFromNow,
  generateUpdateToken,
  hashSecret,
  verifySecret,
} from '@/lib/register-otp';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const subdomain = typeof body.subdomain === 'string' ? body.subdomain.trim().toLowerCase() : '';
    const otp = typeof body.otp === 'string' ? body.otp.trim() : '';

    if (!subdomain || !otp) {
      return NextResponse.json({ error: 'सबडोमेन आणि OTP आवश्यक आहेत' }, { status: 400 });
    }

    const existing = await prisma.subdomain.findUnique({
      where: { subdomain },
    });

    if (!existing) {
      return NextResponse.json({ error: 'सबडोमेन सापडले नाही' }, { status: 404 });
    }

    if (existing.otpBypassEnabled) {
      const updateToken = generateUpdateToken();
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
      return NextResponse.json({
        success: true,
        updateToken,
        message: 'OTP बायपास सक्रिय आहे',
      });
    }

    if (!existing.updateOtpHash || !existing.updateOtpExpiresAt) {
      return NextResponse.json({ error: 'प्रथम OTP मागवा' }, { status: 400 });
    }

    if (existing.updateOtpExpiresAt.getTime() < Date.now()) {
      return NextResponse.json({ error: 'OTP कालबाह्य झाला आहे. कृपया नवीन OTP मागवा' }, { status: 400 });
    }

    const valid = await verifySecret(otp, existing.updateOtpHash);
    if (!valid) {
      return NextResponse.json({ error: 'अवैध OTP' }, { status: 400 });
    }

    const updateToken = generateUpdateToken();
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

    return NextResponse.json({
      success: true,
      updateToken,
      message: 'OTP यशस्वीरित्या पडताळला',
    });
  } catch (error) {
    console.error('Verify registration OTP error:', error);
    return NextResponse.json({ error: 'आंतरिक सर्व्हर त्रुटी' }, { status: 500 });
  }
}
