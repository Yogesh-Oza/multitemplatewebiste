import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { applyDefaultGovernanceTemplateToSubdomain } from '@/lib/apply-default-governance-template';
import { sendSubdomainEmail } from '@/lib/email';
import { computeTrialEndsAt } from '@/lib/subscription';
import { DEFAULT_ADMIN_PASSWORD, verifySecret } from '@/lib/register-otp';
import bcrypt from 'bcryptjs';

function validatePayload(body: Record<string, unknown>) {
  const subdomain = typeof body.subdomain === 'string' ? body.subdomain.trim().toLowerCase() : '';
  const villageName = typeof body.villageName === 'string' ? body.villageName.trim() : '';
  const villageNameEn = typeof body.villageNameEn === 'string' ? body.villageNameEn.trim() : '';
  const contactPerson = typeof body.contactPerson === 'string' ? body.contactPerson.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim() : '';
  const phone = typeof body.phone === 'string' ? body.phone.trim() : '';
  const address = typeof body.address === 'string' ? body.address.trim() : '';
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  const districtId = typeof body.districtId === 'string' ? body.districtId : '';
  const districtName = typeof body.districtName === 'string' ? body.districtName : '';
  const subDistrictId = typeof body.subDistrictId === 'string' ? body.subDistrictId : '';
  const subDistrictName = typeof body.subDistrictName === 'string' ? body.subDistrictName : '';
  const villageId = typeof body.villageId === 'string' ? body.villageId : '';
  const villageNameLocal = typeof body.villageNameLocal === 'string' ? body.villageNameLocal : '';
  const password =
    typeof body.password === 'string' && body.password.trim().length >= 6
      ? body.password.trim()
      : DEFAULT_ADMIN_PASSWORD;

  if (!subdomain || !villageName || !villageNameEn || !contactPerson || !email || !phone || !districtId || !subDistrictId || !villageId) {
    return { error: 'कृपया सर्व आवश्यक फील्ड भरा' as const };
  }

  const subdomainRegex = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;
  if (!subdomainRegex.test(subdomain) || subdomain.length < 3 || subdomain.length > 20) {
    return { error: 'अवैध सबडोमेन स्वरूप. फक्त लोअरकेस अक्षरे, संख्या आणि हायफन वापरा (3-20 अक्षरे)' as const };
  }

  const reservedWords = ['www', 'admin', 'api', 'mail', 'ftp', 'blog', 'shop', 'app', 'test', 'dev', 'staging', 'production'];
  if (reservedWords.includes(subdomain)) {
    return { error: 'हे सबडोमेन आरक्षित आहे आणि वापरले जाऊ शकत नाही' as const };
  }

  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  if (!emailRegex.test(email)) {
    return { error: 'कृपया वैध ईमेल पत्ता प्रविष्ट करा' as const };
  }

  const cleanPhone = phone.replace(/\D/g, '');
  const indianMobileRegex = /^[6-9]\d{9}$/;
  const withCountryCode = cleanPhone.startsWith('91') && indianMobileRegex.test(cleanPhone.slice(2));
  if (!indianMobileRegex.test(cleanPhone) && !withCountryCode) {
    return { error: 'कृपया वैध भारतीय मोबाइल नंबर प्रविष्ट करा (6-9 ने सुरू होणारे 10 अंक)' as const };
  }

  const normalizedPhone = withCountryCode ? cleanPhone.slice(2) : cleanPhone;

  return {
    data: {
      subdomain,
      villageName,
      villageNameEn,
      contactPerson,
      email,
      phone: normalizedPhone,
      address,
      description,
      districtId,
      districtName,
      subDistrictId,
      subDistrictName,
      villageId,
      villageNameLocal,
      password,
    },
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const mode = body.mode === 'update' ? 'update' : 'create';
    const updateToken = typeof body.updateToken === 'string' ? body.updateToken : '';

    const validated = validatePayload(body);
    if ('error' in validated && validated.error) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    const data = validated.data!;

    if (mode === 'update') {
      return handleUpdate(data, updateToken);
    }

    return handleCreate(data);
  } catch (error) {
    console.error('Subdomain registration error:', error);
    return NextResponse.json({ error: 'आंतरिक सर्व्हर त्रुटी' }, { status: 500 });
  }
}

async function handleCreate(data: NonNullable<ReturnType<typeof validatePayload>['data']>) {
  const existingSubdomain = await prisma.subdomain.findUnique({
    where: { subdomain: data.subdomain },
  });

  if (existingSubdomain) {
    return NextResponse.json(
      { error: 'हे सबडोमेन आधीच वापरात आहे. कृपया अपडेट पर्याय वापरा', exists: true },
      { status: 409 }
    );
  }

  const existingEmail = await prisma.subdomain.findFirst({ where: { email: data.email } });
  if (existingEmail) {
    return NextResponse.json(
      { error: 'हे ईमेल आधीच नोंदणीकृत आहे. कृपया दुसरा ईमेल वापरा' },
      { status: 409 }
    );
  }

  const existingAdminEmail = await prisma.adminUser.findFirst({ where: { email: data.email } });
  if (existingAdminEmail) {
    return NextResponse.json(
      { error: 'हे ईमेल आधीच व्यवस्थापक म्हणून नोंदणीकृत आहे. कृपया दुसरा ईमेल वापरा' },
      { status: 409 }
    );
  }

  const existingPhone = await prisma.subdomain.findFirst({ where: { phone: data.phone } });
  if (existingPhone) {
    return NextResponse.json(
      { error: 'हे फोन नंबर आधीच नोंदणीकृत आहे. कृपया दुसरा नंबर वापरा' },
      { status: 409 }
    );
  }

  const adminPassword = data.password;
  const adminUsername = `${data.subdomain}_admin`;

  const existingAdminUsername = await prisma.adminUser.findFirst({
    where: { username: adminUsername },
  });
  if (existingAdminUsername) {
    return NextResponse.json(
      { error: 'हे व्यवस्थापक वापरकर्ता नाव आधीच वापरात आहे. कृपया दुसरा सबडोमेन वापरा' },
      { status: 409 }
    );
  }

  const hashedPassword = await bcrypt.hash(adminPassword, 12);
  const trialEndsAt = await computeTrialEndsAt();

  const result = await prisma.$transaction(async (tx) => {
    const newSubdomain = await tx.subdomain.create({
      data: {
        subdomain: data.subdomain,
        villageName: data.villageName,
        villageNameEn: data.villageNameEn,
        contactPerson: data.contactPerson,
        email: data.email,
        phone: data.phone,
        address: data.address,
        description: data.description || '',
        districtId: data.districtId || '',
        districtName: data.districtName || '',
        subDistrictId: data.subDistrictId || '',
        subDistrictName: data.subDistrictName || '',
        villageId: data.villageId || '',
        villageNameLocal: data.villageNameLocal || '',
        adminUsername,
        adminPassword: hashedPassword,
        status: 'active',
        isActive: true,
        trialEndsAt,
      },
    });

    const adminUser = await tx.adminUser.create({
      data: {
        username: adminUsername,
        email: data.email,
        password: hashedPassword,
        role: 'admin',
        subdomainId: newSubdomain.id,
        isActive: true,
      },
    });

    return { newSubdomain, adminUser };
  });

  try {
    await applyDefaultGovernanceTemplateToSubdomain(
      prisma,
      {
        id: result.newSubdomain.id,
        subdomain: result.newSubdomain.subdomain,
        phone: result.newSubdomain.phone,
        email: result.newSubdomain.email,
        address: result.newSubdomain.address,
      },
      { includeDemo: false }
    );
  } catch (seedErr) {
    console.error('Default governance template for new subdomain failed:', seedErr);
  }

  let emailSent = false;
  try {
    const emailResult = await sendSubdomainEmail({
      to: data.email,
      subdomain: data.subdomain,
      villageName: data.villageName,
      adminUsername,
      adminPassword,
      contactPerson: data.contactPerson,
    });
    emailSent = emailResult.success;
  } catch (emailError) {
    console.error('Email sending failed:', emailError);
  }

  return NextResponse.json({
    success: true,
    mode: 'create',
    message: 'सबडोमेन यशस्वीरित्या तयार झाले',
    subdomain: result.newSubdomain.subdomain,
    adminUrl: `https://${data.subdomain}.mahagp.in/admin`,
    credentials: {
      username: adminUsername,
      password: adminPassword,
    },
    emailSent,
    hasWebsiteContent: false,
  });
}

async function handleUpdate(
  data: NonNullable<ReturnType<typeof validatePayload>['data']>,
  updateToken: string
) {
  if (!updateToken) {
    return NextResponse.json({ error: 'अपडेट टोकन आवश्यक आहे. कृपया OTP पडताळा' }, { status: 401 });
  }

  const existing = await prisma.subdomain.findUnique({
    where: { subdomain: data.subdomain },
    include: { adminUsers: { where: { role: 'admin' }, take: 1 } },
  });

  if (!existing) {
    return NextResponse.json({ error: 'सबडोमेन सापडले नाही' }, { status: 404 });
  }

  if (!existing.updateTokenHash || !existing.updateTokenExpiresAt) {
    return NextResponse.json({ error: 'अपडेट अधिकृत नाही. कृपया OTP पुन्हा पडताळा' }, { status: 401 });
  }

  if (existing.updateTokenExpiresAt.getTime() < Date.now()) {
    return NextResponse.json({ error: 'अपडेट सत्र कालबाह्य झाले. कृपया पुन्हा OTP पडताळा' }, { status: 401 });
  }

  const tokenValid = await verifySecret(updateToken, existing.updateTokenHash);
  if (!tokenValid) {
    return NextResponse.json({ error: 'अवैध अपडेट टोकन' }, { status: 401 });
  }

  const existingEmail = await prisma.subdomain.findFirst({
    where: { email: data.email, NOT: { id: existing.id } },
  });
  if (existingEmail) {
    return NextResponse.json(
      { error: 'हे ईमेल आधीच नोंदणीकृत आहे. कृपया दुसरा ईमेल वापरा' },
      { status: 409 }
    );
  }

  const existingAdminEmail = await prisma.adminUser.findFirst({
    where: {
      email: data.email,
      NOT: { subdomainId: existing.id },
    },
  });
  if (existingAdminEmail) {
    return NextResponse.json(
      { error: 'हे ईमेल आधीच व्यवस्थापक म्हणून नोंदणीकृत आहे. कृपया दुसरा ईमेल वापरा' },
      { status: 409 }
    );
  }

  const existingPhone = await prisma.subdomain.findFirst({
    where: { phone: data.phone, NOT: { id: existing.id } },
  });
  if (existingPhone) {
    return NextResponse.json(
      { error: 'हे फोन नंबर आधीच नोंदणीकृत आहे. कृपया दुसरा नंबर वापरा' },
      { status: 409 }
    );
  }

  const adminPassword = data.password;
  const hashedPassword = await bcrypt.hash(adminPassword, 12);
  const adminUsername = existing.adminUsername || `${data.subdomain}_admin`;

  await prisma.$transaction(async (tx) => {
    await tx.subdomain.update({
      where: { id: existing.id },
      data: {
        villageName: data.villageName,
        villageNameEn: data.villageNameEn,
        contactPerson: data.contactPerson,
        email: data.email,
        phone: data.phone,
        address: data.address,
        description: data.description || '',
        districtId: data.districtId || '',
        districtName: data.districtName || '',
        subDistrictId: data.subDistrictId || '',
        subDistrictName: data.subDistrictName || '',
        villageId: data.villageId || '',
        villageNameLocal: data.villageNameLocal || '',
        adminPassword: hashedPassword,
        updateTokenHash: null,
        updateTokenExpiresAt: null,
        updateOtpHash: null,
        updateOtpExpiresAt: null,
      },
    });

    const adminUser = existing.adminUsers[0];
    if (adminUser) {
      await tx.adminUser.update({
        where: { id: adminUser.id },
        data: {
          email: data.email,
          password: hashedPassword,
          isActive: true,
        },
      });
    } else {
      await tx.adminUser.create({
        data: {
          username: adminUsername,
          email: data.email,
          password: hashedPassword,
          role: 'admin',
          subdomainId: existing.id,
          isActive: true,
        },
      });
    }
  });

  let emailSent = false;
  try {
    const emailResult = await sendSubdomainEmail({
      to: data.email,
      subdomain: data.subdomain,
      villageName: data.villageName,
      adminUsername,
      adminPassword,
      contactPerson: data.contactPerson,
    });
    emailSent = emailResult.success;
  } catch (emailError) {
    console.error('Email sending failed:', emailError);
  }

  let hasWebsiteContent = false;
  try {
    const { subdomainHasWebsiteContent } = await import('@/lib/subdomain-website-content');
    hasWebsiteContent = await subdomainHasWebsiteContent(prisma, existing.id);
  } catch (contentCheckErr) {
    console.error('Content existence check failed:', contentCheckErr);
    hasWebsiteContent = true;
  }

  return NextResponse.json({
    success: true,
    mode: 'update',
    message: 'सबडोमेन यशस्वीरित्या अपडेट झाले',
    subdomain: data.subdomain,
    adminUrl: `https://${data.subdomain}.mahagp.in/admin`,
    credentials: {
      username: adminUsername,
      password: adminPassword,
    },
    emailSent,
    hasWebsiteContent,
  });
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const subdomain = searchParams.get('subdomain');

    if (!subdomain) {
      return NextResponse.json({ error: 'Subdomain parameter required' }, { status: 400 });
    }

    const subdomainData = await prisma.subdomain.findUnique({
      where: { subdomain },
      include: { adminUsers: true },
    });

    if (!subdomainData) {
      return NextResponse.json({ error: 'Subdomain not found' }, { status: 404 });
    }

    return NextResponse.json({
      subdomain: subdomainData.subdomain,
      villageName: subdomainData.villageName,
      villageNameEn: subdomainData.villageNameEn,
      status: subdomainData.status,
      isActive: subdomainData.isActive,
      createdAt: subdomainData.createdAt,
    });
  } catch (error) {
    console.error('Subdomain fetch error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
