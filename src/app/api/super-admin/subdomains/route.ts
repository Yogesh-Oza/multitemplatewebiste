import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { sendSubdomainEmail } from '@/lib/email';
import { generatePassword } from '@/lib/utils';
import { isSuperAdmin } from '@/lib/auth-helpers';
import { applyDefaultGovernanceTemplateToSubdomain } from '@/lib/apply-default-governance-template';
import { computeTrialEndsAt } from '@/lib/subscription';
import { normalizeOverviewRange, resolveOverviewDateRange } from '@/lib/overview-range';

const SORT_KEYS = ['createdAt', 'villageName', 'subdomain', 'status'] as const;

/**
 * Translate the computed subscription status (see getSubscriptionStatus)
 * into Prisma where conditions so filtering happens in the database.
 * Note: on MongoDB, `field: null` only matches explicitly stored nulls, so
 * "null or missing" needs OR [null, isSet: false], and "has a date value"
 * is expressed as `gt EPOCH`.
 */
const EPOCH = new Date(0);
const nullOrMissing = (field: string) => ({
  OR: [{ [field]: null }, { [field]: { isSet: false } }],
});

function subscriptionWhere(status: string, now: Date): Record<string, unknown> | null {
  const notBlocked = nullOrMissing('adminBlockedAt');
  switch (status) {
    case 'blocked':
      return { adminBlockedAt: { gt: EPOCH } };
    case 'active':
      return { AND: [notBlocked, { subscriptionEndsAt: { gt: now } }] };
    case 'expired':
      return {
        AND: [
          notBlocked,
          {
            OR: [
              { subscriptionEndsAt: { gt: EPOCH, lte: now } },
              {
                AND: [
                  nullOrMissing('subscriptionEndsAt'),
                  { trialEndsAt: { gt: EPOCH, lte: now } },
                ],
              },
            ],
          },
        ],
      };
    case 'trial':
      return {
        AND: [
          notBlocked,
          nullOrMissing('subscriptionEndsAt'),
          { OR: [nullOrMissing('trialEndsAt'), { trialEndsAt: { gt: now } }] },
        ],
      };
    default:
      return null;
  }
}

export async function GET(request: NextRequest) {
  try {
    // Check if user is super admin or super_admin_viewer
    const session = await getServerSession(authOptions);
    
    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const sp = request.nextUrl.searchParams;
    const pageParam = sp.get('page');

    // Legacy mode (no page param): return the full list, e.g. for the
    // admin-user modal's subdomain dropdown.
    if (!pageParam) {
      const subdomains = await prisma.subdomain.findMany({
        orderBy: { createdAt: 'desc' },
      });
      return NextResponse.json(subdomains);
    }

    // Paginated mode: filters + sorting + pagination applied in the database
    const page = Math.max(1, parseInt(pageParam, 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(sp.get('limit') || '20', 10) || 20));
    const now = new Date();

    const q = (sp.get('q') || '').trim();
    const status = sp.get('status') || 'all';
    const subscription = sp.get('subscription') || 'all';
    const otpBypass = sp.get('otpBypass') || 'all';
    const districtName = (sp.get('districtName') || '').trim();
    const talukaName = (sp.get('talukaName') || '').trim();
    const villageName = (sp.get('villageName') || '').trim();
    const rangeKey = normalizeOverviewRange(sp.get('range'));
    const { from, to } = resolveOverviewDateRange(
      rangeKey,
      now,
      sp.get('from') || undefined,
      sp.get('to') || undefined
    );

    const and: Record<string, unknown>[] = [];

    if (q) {
      and.push({
        OR: [
          'villageName',
          'villageNameEn',
          'subdomain',
          'contactPerson',
          'email',
          'phone',
          'districtName',
          'subDistrictName',
        ].map((field) => ({ [field]: { contains: q, mode: 'insensitive' } })),
      });
    }
    if (status !== 'all') and.push({ status });
    if (otpBypass === 'enabled') and.push({ otpBypassEnabled: true });
    if (otpBypass === 'disabled') and.push({ otpBypassEnabled: false });
    if (districtName) and.push({ districtName });
    if (talukaName) and.push({ subDistrictName: talukaName });
    if (villageName) {
      and.push({
        OR: [
          { villageNameLocal: villageName },
          { villageName },
          { villageNameEn: villageName },
        ],
      });
    }
    const subWhere = subscriptionWhere(subscription, now);
    if (subWhere) and.push(subWhere);
    and.push({ createdAt: { ...(from ? { gte: from } : {}), lte: to } });

    const where = { AND: and };

    const sortParam = sp.get('sort');
    const sortKey = SORT_KEYS.includes(sortParam as (typeof SORT_KEYS)[number])
      ? (sortParam as (typeof SORT_KEYS)[number])
      : 'createdAt';
    const dir = sp.get('dir') === 'asc' ? 'asc' : 'desc';
    const orderBy = [{ [sortKey]: dir }, { id: 'asc' as const }];

    const [total, subdomains, idRows] = await Promise.all([
      prisma.subdomain.count({ where }),
      prisma.subdomain.findMany({
        where,
        orderBy,
        skip: (page - 1) * limit,
        take: limit,
      }),
      // All matching ids (lightweight) so the UI can "Select all N" across pages
      prisma.subdomain.findMany({ where, select: { id: true } }),
    ]);

    const totalPages = Math.max(1, Math.ceil(total / limit));

    return NextResponse.json({
      subdomains,
      pagination: {
        total,
        page,
        limit,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
      matchingIds: idRows.map((row) => row.id),
    });
  } catch (error) {
    console.error('Error fetching subdomains:', error);
    return NextResponse.json(
      { error: 'Failed to fetch subdomains' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Check if user is super admin or super_admin_viewer
    const session = await getServerSession(authOptions);
    
    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { 
      subdomain, 
      villageName, 
      villageNameEn, 
      contactPerson, 
      email, 
      phone, 
      address,
      description,
      districtId,
      districtName,
      subDistrictId,
      subDistrictName,
      villageId,
      villageNameLocal,
      sendEmail = true,
      status = 'active',
      isActive = true
    } = body;

    // Generate admin credentials
    const adminUsername = 'admin';
    const adminPassword = generatePassword();
    
    // Hash the admin password
    const bcrypt = require('bcryptjs');
    const hashedPassword = await bcrypt.hash(adminPassword, 12);

    // Clean phone number
    const cleanPhone = phone.replace(/\D/g, '');
    const trialEndsAt = await computeTrialEndsAt();

    // Create subdomain record and admin user in a transaction
    const result = await prisma.$transaction(async (tx) => {
      // Create subdomain record
      const newSubdomain = await tx.subdomain.create({
        data: {
          subdomain,
          villageName,
          villageNameEn,
          contactPerson,
          email,
          phone: cleanPhone,
          address,
          description: description || '',
          districtId: districtId || '',
          districtName: districtName || '',
          subDistrictId: subDistrictId || '',
          subDistrictName: subDistrictName || '',
          villageId: villageId || '',
          villageNameLocal: villageNameLocal || '',
          adminUsername,
          adminPassword: hashedPassword,
          status,
          isActive,
          trialEndsAt,
        }
      });

      // Create admin user for this subdomain
      const adminUser = await tx.adminUser.create({
        data: {
          username: adminUsername,
          email,
          password: hashedPassword,
          role: 'admin',
          subdomainId: newSubdomain.id,
          isActive: true
        }
      });

      return { newSubdomain, adminUser };
    });

    try {
      await applyDefaultGovernanceTemplateToSubdomain(prisma, {
        id: result.newSubdomain.id,
        subdomain: result.newSubdomain.subdomain,
        phone: result.newSubdomain.phone,
        email: result.newSubdomain.email,
        address: result.newSubdomain.address,
      });
    } catch (seedErr) {
      console.error('Default governance template for new subdomain failed:', seedErr);
    }

    // Send email with credentials if requested
    if (sendEmail) {
      try {
        await sendSubdomainEmail({
          to: email,
          subdomain,
          villageName,
          adminUsername,
          adminPassword,
          contactPerson
        });
      } catch (emailError) {
        console.error('Email sending failed:', emailError);
        // Don't fail the creation if email fails
      }
    }

    return NextResponse.json(result.newSubdomain);
  } catch (error) {
    console.error('Error creating subdomain:', error);
    return NextResponse.json(
      { error: 'Failed to create subdomain' },
      { status: 500 }
    );
  }
}
