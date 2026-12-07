import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { isSuperAdmin } from '@/lib/auth-helpers';
import { prisma } from '@/lib/prisma';
import { getSubscriptionStatus } from '@/lib/subscription-access';
import { paymentModeLabel } from '@/lib/payment-modes';

type RangeKey =
  | 'today'
  | 'yesterday'
  | 'last7'
  | 'last30'
  | 'thisMonth'
  | 'lastMonth'
  | 'last90'
  | 'lastYear'
  | 'custom'
  | 'all';

type SubdomainRow = {
  id: string;
  status: string | null;
  createdAt: Date;
  trialEndsAt: Date | null;
  subscriptionEndsAt: Date | null;
  adminBlockedAt: Date | null;
  otpBypassEnabled: boolean | null;
  isActive: boolean | null;
  subdomain: string | null;
  villageName: string | null;
  villageNameEn: string | null;
  contactPerson: string | null;
  email: string | null;
  phone: string | null;
  districtName: string | null;
  subDistrictName: string | null;
};

const RANGE_KEYS: RangeKey[] = [
  'today',
  'yesterday',
  'last7',
  'last30',
  'thisMonth',
  'lastMonth',
  'last90',
  'lastYear',
  'custom',
  'all',
];

/** Map legacy query values to the Time Period keys. */
function normalizeRangeKey(range: string | null): RangeKey {
  if (!range) return 'thisMonth';
  if (RANGE_KEYS.includes(range as RangeKey)) return range as RangeKey;
  if (range === '1d') return 'today';
  if (range === '7d') return 'last7';
  if (range === '30d') return 'last30';
  if (range === '90d') return 'last90';
  if (range === '180d') return 'lastYear';
  if (range === '365d') return 'thisMonth';
  return 'thisMonth';
}

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function endOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
}

function resolveRange(
  range: string | null,
  now: Date,
  customFrom?: string | null,
  customTo?: string | null
): {
  key: RangeKey;
  from: Date | null;
  to: Date;
  bucket: 'day' | 'week' | 'month';
} {
  const key = normalizeRangeKey(range);
  const todayStart = startOfDay(now);
  const todayEnd = endOfDay(now);

  if (key === 'all') {
    return { key, from: null, to: todayEnd, bucket: 'month' };
  }

  if (key === 'today') {
    return { key, from: todayStart, to: todayEnd, bucket: 'day' };
  }

  if (key === 'yesterday') {
    const y = new Date(todayStart);
    y.setDate(y.getDate() - 1);
    return { key, from: y, to: endOfDay(y), bucket: 'day' };
  }

  if (key === 'last7') {
    const from = new Date(todayStart);
    from.setDate(from.getDate() - 6);
    return { key, from, to: todayEnd, bucket: 'day' };
  }

  if (key === 'last30') {
    const from = new Date(todayStart);
    from.setDate(from.getDate() - 29);
    return { key, from, to: todayEnd, bucket: 'day' };
  }

  if (key === 'thisMonth') {
    // Full calendar month on the axis (1 → 28/29/30/31), not mid-month → today
    const from = new Date(now.getFullYear(), now.getMonth(), 1);
    const to = endOfDay(new Date(now.getFullYear(), now.getMonth() + 1, 0));
    return { key, from, to, bucket: 'day' };
  }

  if (key === 'lastMonth') {
    const from = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const to = endOfDay(new Date(now.getFullYear(), now.getMonth(), 0));
    return { key, from, to, bucket: 'day' };
  }

  if (key === 'last90') {
    const from = new Date(todayStart);
    from.setDate(from.getDate() - 89);
    return { key, from, to: todayEnd, bucket: 'week' };
  }

  if (key === 'lastYear') {
    const from = new Date(todayStart);
    from.setFullYear(from.getFullYear() - 1);
    return { key, from, to: todayEnd, bucket: 'month' };
  }

  // custom
  const parsedFrom = customFrom ? startOfDay(new Date(customFrom)) : null;
  const parsedTo = customTo ? endOfDay(new Date(customTo)) : todayEnd;
  const from =
    parsedFrom && !Number.isNaN(parsedFrom.getTime()) ? parsedFrom : todayStart;
  const to =
    parsedTo && !Number.isNaN(parsedTo.getTime()) ? parsedTo : todayEnd;
  const spanDays = Math.max(
    1,
    Math.ceil((to.getTime() - from.getTime()) / (24 * 60 * 60 * 1000))
  );
  const bucket: 'day' | 'week' | 'month' =
    spanDays <= 31 ? 'day' : spanDays <= 90 ? 'week' : 'month';
  return { key, from, to, bucket };
}

function monthKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function weekKey(d: Date) {
  const tmp = new Date(d);
  tmp.setHours(0, 0, 0, 0);
  const day = (tmp.getDay() + 6) % 7;
  tmp.setDate(tmp.getDate() - day);
  return `W${dayKey(tmp)}`;
}

function bucketKey(d: Date, bucket: 'day' | 'week' | 'month') {
  if (bucket === 'day') return dayKey(d);
  if (bucket === 'week') return weekKey(d);
  return monthKey(d);
}

function buildBucketKeys(
  from: Date | null,
  to: Date,
  bucket: 'day' | 'week' | 'month'
) {
  const keys: string[] = [];
  if (!from) {
    for (let i = 11; i >= 0; i--) {
      const d = new Date(to.getFullYear(), to.getMonth() - i, 1);
      keys.push(monthKey(d));
    }
    return keys;
  }

  if (bucket === 'month') {
    const cursor = new Date(from.getFullYear(), from.getMonth(), 1);
    const end = new Date(to.getFullYear(), to.getMonth(), 1);
    while (cursor <= end) {
      keys.push(monthKey(cursor));
      cursor.setMonth(cursor.getMonth() + 1);
    }
    return keys;
  }

  if (bucket === 'week') {
    const cursor = new Date(from);
    const day = (cursor.getDay() + 6) % 7;
    cursor.setDate(cursor.getDate() - day);
    const end = new Date(to);
    while (cursor <= end) {
      keys.push(weekKey(cursor));
      cursor.setDate(cursor.getDate() + 7);
    }
    return keys;
  }

  const cursor = startOfDay(from);
  const end = startOfDay(to);
  while (cursor <= end) {
    keys.push(dayKey(cursor));
    cursor.setDate(cursor.getDate() + 1);
  }
  return keys;
}

function inDateRange(date: Date, from: Date | null, to: Date) {
  if (from && date < from) return false;
  if (date > to) return false;
  return true;
}

function matchesSubdomainFilters(
  row: {
    status?: string | null;
    subdomain?: string | null;
    villageName?: string | null;
    villageNameEn?: string | null;
    contactPerson?: string | null;
    email?: string | null;
    phone?: string | null;
    districtName?: string | null;
    subDistrictName?: string | null;
    trialEndsAt?: Date | null;
    subscriptionEndsAt?: Date | null;
    adminBlockedAt?: Date | null;
    otpBypassEnabled?: boolean | null;
  },
  filters: {
    q: string;
    status: string;
    subscription: string;
    otpBypass: string;
    districtName: string;
    talukaName: string;
    villageName: string;
  },
  now: Date
) {
  const q = filters.q;
  if (q) {
    const hay = [
      row.villageName,
      row.villageNameEn,
      row.subdomain,
      row.contactPerson,
      row.email,
      row.phone,
      row.districtName,
      row.subDistrictName,
    ]
      .map((v) => (v || '').toLowerCase())
      .join(' ');
    if (!hay.includes(q)) return false;
  }

  if (filters.status !== 'all' && (row.status || '') !== filters.status) {
    return false;
  }

  if (filters.subscription !== 'all') {
    const subStatus = getSubscriptionStatus(
      {
        trialEndsAt: row.trialEndsAt ?? null,
        subscriptionEndsAt: row.subscriptionEndsAt ?? null,
        adminBlockedAt: row.adminBlockedAt ?? null,
      },
      now
    );
    if (subStatus !== filters.subscription) return false;
  }

  if (filters.otpBypass === 'enabled' && !row.otpBypassEnabled) return false;
  if (filters.otpBypass === 'disabled' && row.otpBypassEnabled) return false;

  if (filters.districtName && (row.districtName || '') !== filters.districtName) {
    return false;
  }
  if (filters.talukaName && (row.subDistrictName || '') !== filters.talukaName) {
    return false;
  }
  if (
    filters.villageName &&
    (row.villageName || '') !== filters.villageName &&
    (row.villageNameEn || '') !== filters.villageName
  ) {
    return false;
  }

  return true;
}

/** Lightweight dashboard payload — counts, finance, subscription mix. */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const now = new Date();
    const sp = request.nextUrl.searchParams;
    const rangeParam = sp.get('range');
    const { key: rangeKey, from, to, bucket } = resolveRange(
      rangeParam,
      now,
      sp.get('from'),
      sp.get('to')
    );
    const bucketKeys = buildBucketKeys(
      from,
      to,
      bucket === 'month' && !from ? 'month' : bucket
    );

    const filters = {
      q: (sp.get('q') || '').trim().toLowerCase(),
      status: sp.get('status') || 'all',
      subscription: sp.get('subscription') || 'all',
      otpBypass: sp.get('otpBypass') || 'all',
      districtName: (sp.get('districtName') || '').trim(),
      talukaName: (sp.get('talukaName') || '').trim(),
      villageName: (sp.get('villageName') || '').trim(),
    };

    const emptySeries = () =>
      Object.fromEntries(bucketKeys.map((k) => [k, 0])) as Record<string, number>;

    const [totalUsers, superAdmins, recentUsers, allSubdomains, paymentCodes] =
      await Promise.all([
        prisma.adminUser.count(),
        prisma.adminUser.count({ where: { role: 'super_admin' } }),
        prisma.adminUser.findMany({
          take: 5,
          orderBy: { createdAt: 'desc' },
          select: {
            id: true,
            username: true,
            email: true,
            role: true,
            createdAt: true,
          },
        }),
        prisma.subdomain.findMany({
          select: {
            id: true,
            status: true,
            createdAt: true,
            trialEndsAt: true,
            subscriptionEndsAt: true,
            adminBlockedAt: true,
            otpBypassEnabled: true,
            isActive: true,
            subdomain: true,
            villageName: true,
            villageNameEn: true,
            contactPerson: true,
            email: true,
            phone: true,
            districtName: true,
            subDistrictName: true,
          },
        }),
        prisma.subscriptionActivationCode.findMany({
          where: {
            isRevoked: false,
            paymentAmount: { not: null },
            createdAt: {
              ...(from ? { gte: from } : {}),
              lte: to,
            },
          },
          select: {
            paymentAmount: true,
            paymentMode: true,
            createdAt: true,
            usedAt: true,
            subdomain: {
              select: {
                status: true,
                subdomain: true,
                villageName: true,
                villageNameEn: true,
                contactPerson: true,
                email: true,
                phone: true,
                districtName: true,
                subDistrictName: true,
                trialEndsAt: true,
                subscriptionEndsAt: true,
                adminBlockedAt: true,
                otpBypassEnabled: true,
              },
            },
          },
        }),
      ]);

    const filteredSubdomains = (allSubdomains as SubdomainRow[]).filter((row) =>
      matchesSubdomainFilters(row, filters, now)
    );

    const filteredInRange = filteredSubdomains.filter((row) =>
      inDateRange(row.createdAt, from, to)
    );

    const subscriptionMix = {
      trial: 0,
      active: 0,
      expired: 0,
      blocked: 0,
    };
    for (const row of filteredInRange) {
      const status = getSubscriptionStatus(row, now);
      subscriptionMix[status] += 1;
    }

    const totalSubdomains = filteredSubdomains.length;
    const activeSubdomains = filteredSubdomains.filter((r) => !!r.isActive).length;
    const otpBypassCount = filteredSubdomains.filter((r) => !!r.otpBypassEnabled).length;

    let totalRevenue = 0;
    let usedRevenue = 0;
    let paymentTransactions = 0;
    const revenueByMode: Record<string, number> = {};
    const revenueByDistrict: Record<string, number> = {};
    const revenueBySubDistrict: Record<string, number> = {};
    const monthlyMap = emptySeries();
    const monthlyBySubDistrict: Record<string, Record<string, number>> = {};
    for (const k of bucketKeys) monthlyBySubDistrict[k] = {};

    for (const code of paymentCodes) {
      const sub = code.subdomain;
      if (sub) {
        if (!matchesSubdomainFilters(sub, filters, now)) continue;
      } else if (
        filters.q ||
        filters.status !== 'all' ||
        filters.subscription !== 'all' ||
        filters.otpBypass !== 'all' ||
        filters.districtName ||
        filters.talukaName ||
        filters.villageName
      ) {
        continue;
      }

      paymentTransactions += 1;
      const amount = Number(code.paymentAmount) || 0;
      totalRevenue += amount;
      if (code.usedAt) usedRevenue += amount;

      const mode = code.paymentMode || 'other';
      revenueByMode[mode] = (revenueByMode[mode] || 0) + amount;

      const district = (sub?.districtName || '').trim() || 'Unknown';
      revenueByDistrict[district] = (revenueByDistrict[district] || 0) + amount;

      const subDistrictRaw = (sub?.subDistrictName || '').trim() || 'Unknown';
      const subDistrictLabel =
        district !== 'Unknown' ? `${subDistrictRaw} (${district})` : subDistrictRaw;
      revenueBySubDistrict[subDistrictLabel] =
        (revenueBySubDistrict[subDistrictLabel] || 0) + amount;

      const key = bucketKey(code.createdAt, bucket);
      if (key in monthlyMap) {
        monthlyMap[key] += amount;
        monthlyBySubDistrict[key][subDistrictLabel] =
          (monthlyBySubDistrict[key][subDistrictLabel] || 0) + amount;
      }
    }

    const subBySubscription: Record<
      string,
      { trial: number; active: number; expired: number; blocked: number }
    > = {};
    const subByStatus: Record<
      string,
      { active: number; pending: number; suspended: number; other: number }
    > = {};
    for (const k of bucketKeys) {
      subBySubscription[k] = { trial: 0, active: 0, expired: 0, blocked: 0 };
      subByStatus[k] = { active: 0, pending: 0, suspended: 0, other: 0 };
    }

    for (const row of filteredInRange) {
      const key = bucketKey(row.createdAt, from ? bucket : 'month');
      if (!(key in subBySubscription)) continue;

      const subStatus = getSubscriptionStatus(row, now);
      subBySubscription[key][subStatus] += 1;

      const siteStatus = (row.status || '').toLowerCase();
      if (siteStatus === 'active' || siteStatus === 'pending' || siteStatus === 'suspended') {
        subByStatus[key][siteStatus] += 1;
      } else {
        subByStatus[key].other += 1;
      }
    }

    const revenueByPaymentMode = Object.entries(revenueByMode)
      .map(([mode, amount]) => ({
        mode,
        label: paymentModeLabel(mode),
        amount,
      }))
      .sort((a, b) => b.amount - a.amount);

    const revenueByDistrictTop = Object.entries(revenueByDistrict)
      .map(([district, amount]) => ({ district, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 8);

    const revenueBySubDistrictTop = Object.entries(revenueBySubDistrict)
      .map(([subDistrict, amount]) => ({ subDistrict, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 8);

    const topSubDistrictKeys = revenueBySubDistrictTop.slice(0, 5).map((r) => r.subDistrict);

    const monthlyRevenue = bucketKeys.map((month) => ({
      month,
      amount: monthlyMap[month] || 0,
    }));

    const monthlyRevenueBySubDistrict = bucketKeys.map((month) => {
      const bucketRow = monthlyBySubDistrict[month] || {};
      return {
        month,
        series: topSubDistrictKeys.map((name) => ({
          key: name,
          label: name,
          amount: bucketRow[name] || 0,
        })),
      };
    });

    const monthlySubscription = bucketKeys.map((month) => {
      const row = subBySubscription[month];
      return {
        month,
        series: [
          { key: 'trial', label: 'Trial', amount: row.trial },
          { key: 'active', label: 'Paid', amount: row.active },
          { key: 'expired', label: 'Expired', amount: row.expired },
          { key: 'blocked', label: 'Blocked', amount: row.blocked },
        ],
      };
    });

    const monthlySiteStatus = bucketKeys.map((month) => {
      const row = subByStatus[month];
      return {
        month,
        series: [
          { key: 'active', label: 'Active', amount: row.active },
          { key: 'pending', label: 'Pending', amount: row.pending },
          { key: 'suspended', label: 'Suspended', amount: row.suspended },
          { key: 'other', label: 'Other', amount: row.other },
        ],
      };
    });

    const recentSubdomains = filteredSubdomains
      .slice()
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(0, 5)
      .map((row) => ({
        id: row.id,
        subdomain: row.subdomain,
        villageName: row.villageName,
        status: row.status,
        createdAt: row.createdAt,
      }));

    return NextResponse.json({
      range: rangeKey,
      bucket,
      stats: {
        totalUsers,
        superAdmins,
        totalSubdomains,
        activeSubdomains,
        otpBypassCount,
        totalRevenue,
        usedRevenue,
        paymentTransactions,
      },
      subscriptionMix,
      revenueByPaymentMode,
      revenueByDistrictTop,
      revenueBySubDistrictTop,
      monthlyRevenue,
      monthlyRevenueBySubDistrict,
      monthlySubscription,
      monthlySiteStatus,
      recentUsers,
      recentSubdomains,
    });
  } catch (error) {
    console.error('Error fetching super-admin overview:', error);
    return NextResponse.json(
      { error: 'Failed to fetch overview' },
      { status: 500 }
    );
  }
}
