import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { canDelete } from '@/lib/auth-helpers';
import { prisma } from '@/lib/prisma';

type RouteContext = { params: Promise<{ id: string; codeId: string }> };

export async function PATCH(request: NextRequest, context: RouteContext) {
  try {
    const session = await getServerSession(authOptions);
    if (!canDelete(session)) {
      return NextResponse.json(
        { error: 'Unauthorized: Only super_admin can revoke codes' },
        { status: 403 }
      );
    }

    const { id, codeId } = await context.params;
    const body = await request.json().catch(() => ({}));

    if (body.action !== 'revoke') {
      return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
    }

    const code = await prisma.subscriptionActivationCode.findFirst({
      where: { id: codeId, subdomainId: id },
    });
    if (!code) {
      return NextResponse.json({ error: 'Code not found' }, { status: 404 });
    }
    if (code.usedAt) {
      return NextResponse.json(
        { error: 'Cannot revoke a code that was already used' },
        { status: 400 }
      );
    }

    const updated = await prisma.subscriptionActivationCode.update({
      where: { id: codeId },
      data: { isRevoked: true },
      select: {
        id: true,
        codePrefix: true,
        isRevoked: true,
        days: true,
        expiresAt: true,
        usedAt: true,
        createdAt: true,
      },
    });

    return NextResponse.json(updated);
  } catch (error) {
    console.error('Error revoking activation code:', error);
    return NextResponse.json(
      { error: 'Failed to revoke activation code' },
      { status: 500 }
    );
  }
}
