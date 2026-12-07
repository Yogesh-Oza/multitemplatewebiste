import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { maskEmail } from '@/lib/register-otp';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const subdomain = searchParams.get('subdomain');
    const email = searchParams.get('email');
    const phone = searchParams.get('phone');
    const excludeSubdomain = searchParams.get('excludeSubdomain');

    if (subdomain) {
      const existingSubdomain = await prisma.subdomain.findUnique({
        where: { subdomain },
      });

      if (existingSubdomain) {
        return NextResponse.json(
          {
            exists: true,
            available: false,
            maskedEmail: maskEmail(existingSubdomain.email),
            error: 'हे सबडोमेन आधीच वापरात आहे. आपण अपडेट करू शकता.',
          },
          { status: 409 }
        );
      }

      return NextResponse.json({ available: true, exists: false, message: 'सबडोमेन उपलब्ध आहे' });
    }

    if (email) {
      const existingEmail = await prisma.subdomain.findFirst({
        where: {
          email,
          ...(excludeSubdomain ? { NOT: { subdomain: excludeSubdomain } } : {}),
        },
      });

      if (existingEmail) {
        return NextResponse.json(
          { error: 'हे ईमेल आधीच नोंदणीकृत आहे. कृपया दुसरा ईमेल वापरा' },
          { status: 409 }
        );
      }

      return NextResponse.json({ available: true, message: 'ईमेल उपलब्ध आहे' });
    }

    if (phone) {
      const cleanPhone = phone.replace(/\D/g, '');

      const existingPhone = await prisma.subdomain.findFirst({
        where: {
          phone: cleanPhone,
          ...(excludeSubdomain ? { NOT: { subdomain: excludeSubdomain } } : {}),
        },
      });

      if (existingPhone) {
        return NextResponse.json(
          { error: 'हे फोन नंबर आधीच नोंदणीकृत आहे. कृपया दुसरा नंबर वापरा' },
          { status: 409 }
        );
      }

      return NextResponse.json({ available: true, message: 'फोन नंबर उपलब्ध आहे' });
    }

    return NextResponse.json(
      { error: 'कृपया सबडोमेन, ईमेल किंवा फोन नंबर प्रदान करा' },
      { status: 400 }
    );
  } catch (error) {
    console.error('Validation error:', error);
    return NextResponse.json({ error: 'आंतरिक सर्व्हर त्रुटी' }, { status: 500 });
  }
}
