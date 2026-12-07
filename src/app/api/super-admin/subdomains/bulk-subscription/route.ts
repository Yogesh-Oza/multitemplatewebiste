import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { canDelete } from '@/lib/auth-helpers';
import { prisma } from '@/lib/prisma';
import {
  DEFAULT_SUBSCRIPTION_DAYS,
  DEFAULT_TRIAL_DAYS,
  getOrCreatePlatformSettings,
} from '@/lib/subscription';

const ACTIONS = ['paid', 'trial', 'block', 'unblock', 'bypass-otp', 'clear-otp-bypass'] as const;
type BulkAction = (typeof ACTIONS)[number];

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!canDelete(session)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const ids = Array.isArray(body.ids)
      ? body.ids.filter((id: unknown) => typeof id === 'string' && id.length > 0)
      : [];
    const action = body.action as BulkAction;
    const reason =
      typeof body.reason === 'string' ? body.reason.trim().slice(0, 500) : '';

    if (!ids.length) {
      return NextResponse.json({ error: 'Select at least one subdomain' }, { status: 400 });
    }
    if (!ACTIONS.includes(action)) {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    const settings = await getOrCreatePlatformSettings();
    const now = new Date();
    let data: Record<string, unknown> = {};

    if (action === 'paid') {
      const days = settings.defaultSubscriptionDays || DEFAULT_SUBSCRIPTION_DAYS;
      const ends = new Date(now);
      ends.setDate(ends.getDate() + days);
      data = {
        subscriptionEndsAt: ends,
        adminBlockedAt: null,
        adminBlockReason: null,
      };
    } else if (action === 'trial') {
      const trialDays = settings.trialDays || DEFAULT_TRIAL_DAYS;
      const trialEnds = new Date(now);
      trialEnds.setDate(trialEnds.getDate() + trialDays);
      data = {
        subscriptionEndsAt: null,
        trialEndsAt: trialEnds,
        adminBlockedAt: null,
        adminBlockReason: null,
      };
    } else if (action === 'block') {
      data = {
        adminBlockedAt: now,
        adminBlockReason:
          reason ||
          'ही वेबसाइट सुपर अॅडमिनने ब्लॉक केली आहे. कृपया सब्स्क्रिप्शन / सपोर्टसाठी संपर्क साधा.',
      };
    } else if (action === 'bypass-otp') {
      data = {
        otpBypassEnabled: true,
      };
    } else if (action === 'clear-otp-bypass') {
      data = {
        otpBypassEnabled: false,
      };
    } else {
      data = {
        adminBlockedAt: null,
        adminBlockReason: null,
      };
    }

    const result = await prisma.subdomain.updateMany({
      where: { id: { in: ids } },
      data,
    });

    return NextResponse.json({
      success: true,
      updated: result.count,
      action,
    });
  } catch (error) {
    console.error('Bulk subscription update failed:', error);
    return NextResponse.json(
      { error: 'Failed to update subdomains' },
      { status: 500 }
    );
  }
}
