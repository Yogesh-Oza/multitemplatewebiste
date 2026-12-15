import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { canDelete, isSuperAdmin } from '@/lib/auth-helpers';
import { prisma } from '@/lib/prisma';
import {
  DEFAULT_VILLAGE_CONTENT_KEY,
  getOrCreateSection1DefaultContent,
  normalizeSection1Template,
  type Section1DefaultTemplate,
} from '@/lib/default-village-content';

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!isSuperAdmin(session)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const data = await getOrCreateSection1DefaultContent(prisma);
    return NextResponse.json({
      key: DEFAULT_VILLAGE_CONTENT_KEY,
      id: data.id,
      updatedAt: data.updatedAt,
      updatedByAdminId: data.updatedByAdminId,
      hero: data.hero,
      quickInfo: data.quickInfo,
      news: data.news,
      weather: data.weather,
      dailyMessage: data.dailyMessage,
      welcomeVideo: data.welcomeVideo,
      progressMetrics: data.progressMetrics,
    });
  } catch (error) {
    console.error('Error fetching default village content:', error);
    return NextResponse.json(
      { error: 'Failed to fetch default village content' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!canDelete(session)) {
      return NextResponse.json(
        { error: 'Unauthorized: Only super_admin can update default village content' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const template = normalizeSection1Template(body as Partial<Section1DefaultTemplate>);
    const adminId = (session?.user as { id?: string } | undefined)?.id || null;

    const updated = await prisma.defaultVillageContent.upsert({
      where: { key: DEFAULT_VILLAGE_CONTENT_KEY },
      create: {
        key: DEFAULT_VILLAGE_CONTENT_KEY,
        hero: template.hero,
        quickInfo: template.quickInfo,
        news: template.news,
        weather: template.weather,
        dailyMessage: template.dailyMessage,
        welcomeVideo: template.welcomeVideo,
        progressMetrics: template.progressMetrics,
        updatedByAdminId: adminId,
      },
      update: {
        hero: template.hero,
        quickInfo: template.quickInfo,
        news: template.news,
        weather: template.weather,
        dailyMessage: template.dailyMessage,
        welcomeVideo: template.welcomeVideo,
        progressMetrics: template.progressMetrics,
        updatedByAdminId: adminId,
      },
    });

    return NextResponse.json({
      message: 'Default village content saved',
      key: updated.key,
      id: updated.id,
      updatedAt: updated.updatedAt,
      updatedByAdminId: updated.updatedByAdminId,
      ...template,
    });
  } catch (error) {
    console.error('Error updating default village content:', error);
    return NextResponse.json(
      { error: 'Failed to update default village content' },
      { status: 500 }
    );
  }
}
