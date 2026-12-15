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
  type Section1NewsItemTemplate,
  type Section1ProgressMetricTemplate,
} from '@/lib/default-village-content';
import { buildDefaultContentTracker } from '@/lib/default-village-content-status';
import { handleSection34Resources } from '@/lib/default-village-content-section34-api';
import { handleSection56Resources } from '@/lib/default-village-content-section56-api';
import { handleSection78Resources } from '@/lib/default-village-content-section78-api';
import { handleSection910Resources } from '@/lib/default-village-content-section910-api';
import { handleSection1112Resources } from '@/lib/default-village-content-section1112-api';
import { handleSection1314Resources } from '@/lib/default-village-content-section1314-api';
import { handleSection1516Resources } from '@/lib/default-village-content-section1516-api';
import {
  getOrCreateSection3,
  getOrCreateSection4,
} from '@/lib/default-village-content-section34';
import {
  getOrCreateSection5,
  getOrCreateSection6,
} from '@/lib/default-village-content-section56';
import {
  getOrCreateSection7,
  getOrCreateSection8,
} from '@/lib/default-village-content-section78';
import {
  getOrCreateSection9,
  getOrCreateSection10,
} from '@/lib/default-village-content-section910';
import {
  getOrCreateSection11,
  getOrCreateSection12,
} from '@/lib/default-village-content-section1112';
import {
  getOrCreateSection13,
  getOrCreateSection14,
} from '@/lib/default-village-content-section1314';
import {
  getOrCreateSection15,
  getOrCreateSection16,
} from '@/lib/default-village-content-section1516';

async function requireViewer() {
  const session = await getServerSession(authOptions);
  if (!isSuperAdmin(session)) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }
  return { session };
}

async function requireEditor() {
  const session = await getServerSession(authOptions);
  if (!canDelete(session)) {
    return {
      error: NextResponse.json(
        { error: 'Unauthorized: Only super_admin can edit defaults' },
        { status: 403 }
      ),
    };
  }
  return { session };
}

async function saveTemplate(
  template: Section1DefaultTemplate,
  adminId: string | null
) {
  return prisma.defaultVillageContent.upsert({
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
}

function withNewsIds(news: Section1NewsItemTemplate[]) {
  return news.map((n, i) => ({
    ...n,
    id: (n as { id?: string }).id || `tpl-news-${i}`,
    isActive: true,
  }));
}

function withProgressIds(metrics: Section1ProgressMetricTemplate[]) {
  return metrics.map((m, i) => ({
    ...m,
    id: (m as { id?: string }).id || `tpl-progress-${i}`,
    isActive: true,
  }));
}

function stripId<T extends Record<string, unknown>>(row: T) {
  const { id: _id, ...rest } = row;
  return rest;
}

async function handle(
  request: NextRequest,
  slug: string[],
  method: string
) {
  const path = slug.join('/');

  // Tracker / activity stubs for reused GR form chrome
  if (path.startsWith('admin/gr-sections/tracker')) {
    if (method === 'PUT') {
      const auth = await requireEditor();
      if (auth.error) return auth.error;
      return NextResponse.json({ success: true });
    }
    const auth = await requireViewer();
    if (auth.error) return auth.error;
    const template = await getOrCreateSection1DefaultContent(prisma);
    const section3 = await getOrCreateSection3(prisma);
    const section4 = await getOrCreateSection4(prisma);
    const section5 = await getOrCreateSection5(prisma);
    const section6 = await getOrCreateSection6(prisma);
    const section7 = await getOrCreateSection7(prisma);
    const section8 = await getOrCreateSection8(prisma);
    const section9 = await getOrCreateSection9(prisma);
    const section10 = await getOrCreateSection10(prisma);
    const section11 = await getOrCreateSection11(prisma);
    const section12 = await getOrCreateSection12(prisma);
    const section13 = await getOrCreateSection13(prisma);
    const section14 = await getOrCreateSection14(prisma);
    const section15 = await getOrCreateSection15(prisma);
    const section16 = await getOrCreateSection16(prisma);
    const tracker = buildDefaultContentTracker(template, {
      section3: section3.payload,
      section4: section4.payload,
      section5: section5.payload,
      section6: section6.payload,
      section7: section7.payload,
      section8: section8.payload,
      section9: section9.payload,
      section10: section10.payload,
      section11: section11.payload,
      section12: section12.payload,
      section13: section13.payload,
      section14: section14.payload,
      section15: section15.payload,
      section16: section16.payload,
    });
    const sectionId = new URL(request.url).searchParams.get('sectionId');
    if (sectionId) {
      return NextResponse.json({
        sections: tracker.sections.filter((s) => s.id === sectionId),
      });
    }
    return NextResponse.json(tracker);
  }

  if (path.startsWith('admin/gr-sections/activity')) {
    const auth = await requireViewer();
    if (auth.error) return auth.error;
    return NextResponse.json({ activities: [] });
  }

  if (path === 'admin/gr-sections/content' || path.startsWith('admin/gr-sections/content')) {
    if (method === 'GET') {
      const auth = await requireViewer();
      if (auth.error) return auth.error;
      const template = await getOrCreateSection1DefaultContent(prisma);
      return NextResponse.json({
        content: template.weather || {},
        id: 'tpl-weather',
        updatedAt: template.updatedAt,
      });
    }
    if (method === 'PUT') {
      const auth = await requireEditor();
      if (auth.error) return auth.error;
      const body = await request.json();
      const current = await getOrCreateSection1DefaultContent(prisma);
      const template = normalizeSection1Template({
        ...current,
        weather: body.content || {},
      });
      await saveTemplate(template, (auth.session?.user as { id?: string })?.id || null);
      return NextResponse.json({
        content: template.weather,
        id: 'tpl-weather',
        updatedAt: new Date().toISOString(),
      });
    }
  }

  if (path === 'homepage-settings') {
    if (method === 'GET') {
      const auth = await requireViewer();
      if (auth.error) return auth.error;
      const t = await getOrCreateSection1DefaultContent(prisma);
      return NextResponse.json({
        id: 'tpl-homepage-settings',
        mainHeading: t.hero.mainHeading || '',
        mainHeadingEn: t.hero.mainHeadingEn || '',
        subtitle: t.hero.subtitle || '',
        subtitleEn: t.hero.subtitleEn || '',
        isActive: true,
      });
    }
    if (method === 'PUT' || method === 'POST') {
      const auth = await requireEditor();
      if (auth.error) return auth.error;
      const body = await request.json();
      const current = await getOrCreateSection1DefaultContent(prisma);
      const template = normalizeSection1Template({
        ...current,
        hero: {
          ...current.hero,
          mainHeading: body.mainHeading ?? current.hero.mainHeading,
          mainHeadingEn: body.mainHeadingEn ?? current.hero.mainHeadingEn,
          subtitle: body.subtitle ?? current.hero.subtitle,
          subtitleEn: body.subtitleEn ?? current.hero.subtitleEn,
        },
      });
      await saveTemplate(template, (auth.session?.user as { id?: string })?.id || null);
      return NextResponse.json({
        id: 'tpl-homepage-settings',
        ...template.hero,
        isActive: true,
      });
    }
  }

  if (path === 'hero-images') {
    if (method === 'GET') {
      const auth = await requireViewer();
      if (auth.error) return auth.error;
      const t = await getOrCreateSection1DefaultContent(prisma);
      return NextResponse.json(
        (t.hero.heroImages || []).map((img, i) => ({
          id: `tpl-hero-${i}`,
          imageUrl: img.imageUrl,
          title: img.title || null,
          description: img.description || null,
          order: img.order ?? i,
          isActive: true,
        }))
      );
    }
    if (method === 'POST') {
      const auth = await requireEditor();
      if (auth.error) return auth.error;
      const body = await request.json();
      const current = await getOrCreateSection1DefaultContent(prisma);
      const images = [...(current.hero.heroImages || [])];
      images.push({
        imageUrl: body.imageUrl,
        title: body.title,
        description: body.description,
        order: images.length,
      });
      const template = normalizeSection1Template({
        ...current,
        hero: { ...current.hero, heroImages: images },
      });
      await saveTemplate(template, (auth.session?.user as { id?: string })?.id || null);
      return NextResponse.json({
        id: `tpl-hero-${images.length - 1}`,
        ...images[images.length - 1],
        isActive: true,
      });
    }
    if (method === 'PUT') {
      const auth = await requireEditor();
      if (auth.error) return auth.error;
      const body = await request.json();
      const current = await getOrCreateSection1DefaultContent(prisma);
      const images = [...(current.hero.heroImages || [])];
      const idx = Number(String(body.id || '').replace('tpl-hero-', ''));
      if (!Number.isNaN(idx) && images[idx]) {
        images[idx] = {
          ...images[idx],
          imageUrl: body.imageUrl ?? images[idx].imageUrl,
          title: body.title ?? images[idx].title,
          description: body.description ?? images[idx].description,
          order: body.order ?? images[idx].order,
        };
      }
      const template = normalizeSection1Template({
        ...current,
        hero: { ...current.hero, heroImages: images },
      });
      await saveTemplate(template, (auth.session?.user as { id?: string })?.id || null);
      return NextResponse.json({ id: body.id, ...images[idx], isActive: true });
    }
    if (method === 'DELETE') {
      const auth = await requireEditor();
      if (auth.error) return auth.error;
      const id = new URL(request.url).searchParams.get('id') || '';
      const idx = Number(id.replace('tpl-hero-', ''));
      const current = await getOrCreateSection1DefaultContent(prisma);
      const images = (current.hero.heroImages || []).filter((_, i) => i !== idx);
      const template = normalizeSection1Template({
        ...current,
        hero: { ...current.hero, heroImages: images },
      });
      await saveTemplate(template, (auth.session?.user as { id?: string })?.id || null);
      return NextResponse.json({ success: true });
    }
  }

  if (path === 'village-info' || path === 'admin/village-info') {
    if (method === 'GET') {
      const auth = await requireViewer();
      if (auth.error) return auth.error;
      const t = await getOrCreateSection1DefaultContent(prisma);
      return NextResponse.json({
        id: 'tpl-village-info',
        title: t.quickInfo.title || '',
        titleEn: t.quickInfo.titleEn || '',
        description: t.quickInfo.description || '',
        descriptionEn: t.quickInfo.descriptionEn || '',
        villageLogo: t.quickInfo.villageLogo || t.hero.villageLogo || '',
        stats: t.quickInfo.stats || [],
        welcomeVideo: t.welcomeVideo || {},
      });
    }
    if (method === 'PUT' || method === 'POST') {
      const auth = await requireEditor();
      if (auth.error) return auth.error;
      const body = await request.json();
      const current = await getOrCreateSection1DefaultContent(prisma);
      const template = normalizeSection1Template({
        ...current,
        quickInfo: {
          ...current.quickInfo,
          title: body.title ?? current.quickInfo.title,
          titleEn: body.titleEn ?? current.quickInfo.titleEn,
          description: body.description ?? current.quickInfo.description,
          descriptionEn: body.descriptionEn ?? current.quickInfo.descriptionEn,
          villageLogo: body.villageLogo ?? current.quickInfo.villageLogo,
          stats: Array.isArray(body.stats) ? body.stats : current.quickInfo.stats,
        },
        welcomeVideo: body.welcomeVideo
          ? { ...current.welcomeVideo, ...body.welcomeVideo }
          : current.welcomeVideo,
        hero: {
          ...current.hero,
          villageLogo: body.villageLogo ?? current.hero.villageLogo,
        },
      });
      await saveTemplate(template, (auth.session?.user as { id?: string })?.id || null);
      return NextResponse.json({
        id: 'tpl-village-info',
        ...template.quickInfo,
        welcomeVideo: template.welcomeVideo,
      });
    }
  }

  if (path === 'news-items') {
    if (method === 'GET') {
      const auth = await requireViewer();
      if (auth.error) return auth.error;
      const t = await getOrCreateSection1DefaultContent(prisma);
      return NextResponse.json(withNewsIds(t.news));
    }
    if (method === 'POST' || method === 'PUT') {
      const auth = await requireEditor();
      if (auth.error) return auth.error;
      const body = await request.json();
      const current = await getOrCreateSection1DefaultContent(prisma);
      const news = [...current.news];
      const editIdx =
        body.id != null ? Number(String(body.id).replace('tpl-news-', '')) : NaN;

      if (method === 'PUT' && !Number.isNaN(editIdx) && news[editIdx]) {
        news[editIdx] = {
          ...news[editIdx],
          title: body.title ?? news[editIdx].title,
          description: body.description ?? news[editIdx].description,
          date: body.date ?? news[editIdx].date,
          imageUrl: body.imageUrl ?? news[editIdx].imageUrl,
          category: body.category ?? news[editIdx].category,
          categoryColor: body.categoryColor ?? news[editIdx].categoryColor,
          isUrgent: body.isUrgent ?? news[editIdx].isUrgent,
          order: body.order ?? news[editIdx].order,
        };
      } else {
        news.push({
          title: body.title || '',
          description: body.description || '',
          date: body.date || '',
          imageUrl: body.imageUrl || '/images/placeholder.png',
          category: body.category || 'सामान्य',
          categoryColor: body.categoryColor || 'bg-blue-500',
          isUrgent: !!body.isUrgent,
          order: news.length,
        });
      }
      const template = normalizeSection1Template({ ...current, news });
      await saveTemplate(template, (auth.session?.user as { id?: string })?.id || null);
      const withIds = withNewsIds(template.news);
      const outIdx = !Number.isNaN(editIdx) ? editIdx : withIds.length - 1;
      return NextResponse.json(withIds[outIdx]);
    }
  }

  if (path.startsWith('news-items/')) {
    const id = path.split('/')[1];
    const idx = Number(id.replace('tpl-news-', ''));
    if (method === 'PUT') {
      const auth = await requireEditor();
      if (auth.error) return auth.error;
      const body = await request.json();
      const current = await getOrCreateSection1DefaultContent(prisma);
      const news = [...current.news];
      if (news[idx]) {
        news[idx] = {
          ...news[idx],
          title: body.title ?? news[idx].title,
          description: body.description ?? news[idx].description,
          date: body.date ?? news[idx].date,
          imageUrl: body.imageUrl ?? news[idx].imageUrl,
          category: body.category ?? news[idx].category,
          categoryColor: body.categoryColor ?? news[idx].categoryColor,
          isUrgent: body.isUrgent ?? news[idx].isUrgent,
          order: body.order ?? news[idx].order,
        };
      }
      const template = normalizeSection1Template({ ...current, news });
      await saveTemplate(template, (auth.session?.user as { id?: string })?.id || null);
      return NextResponse.json(withNewsIds(template.news)[idx]);
    }
    if (method === 'DELETE') {
      const auth = await requireEditor();
      if (auth.error) return auth.error;
      const current = await getOrCreateSection1DefaultContent(prisma);
      const news = current.news.filter((_, i) => i !== idx);
      const template = normalizeSection1Template({ ...current, news });
      await saveTemplate(template, (auth.session?.user as { id?: string })?.id || null);
      return NextResponse.json({ success: true });
    }
  }

  if (path === 'daily-messages') {
    if (method === 'GET') {
      const auth = await requireViewer();
      if (auth.error) return auth.error;
      const t = await getOrCreateSection1DefaultContent(prisma);
      const d = t.dailyMessage;
      if (!d?.message) return NextResponse.json(null);
      return NextResponse.json({
        id: 'tpl-daily',
        message: d.message,
        authorTitle: d.authorTitle || 'सरपंच',
        date: d.date || '',
        category: d.category || 'governance',
        icon: d.icon || 'User',
        color: d.color || 'from-blue-500 to-indigo-600',
        isActive: true,
      });
    }
    if (method === 'POST' || method === 'PUT') {
      const auth = await requireEditor();
      if (auth.error) return auth.error;
      const body = await request.json();
      const current = await getOrCreateSection1DefaultContent(prisma);
      const template = normalizeSection1Template({
        ...current,
        dailyMessage: {
          message: body.message,
          authorTitle: body.authorTitle,
          date: body.date,
          category: body.category,
          icon: body.icon,
          color: body.color,
        },
      });
      await saveTemplate(template, (auth.session?.user as { id?: string })?.id || null);
      return NextResponse.json({
        id: 'tpl-daily',
        ...template.dailyMessage,
        isActive: true,
      });
    }
  }

  if (path === 'progress-metrics') {
    if (method === 'GET') {
      const auth = await requireViewer();
      if (auth.error) return auth.error;
      const t = await getOrCreateSection1DefaultContent(prisma);
      return NextResponse.json(withProgressIds(t.progressMetrics));
    }
    if (method === 'POST' || method === 'PUT') {
      const auth = await requireEditor();
      if (auth.error) return auth.error;
      const body = await request.json();
      const current = await getOrCreateSection1DefaultContent(prisma);
      const progressMetrics = [...current.progressMetrics];
      const editIdx =
        body.id != null ? Number(String(body.id).replace('tpl-progress-', '')) : NaN;

      if (method === 'PUT' && !Number.isNaN(editIdx) && progressMetrics[editIdx]) {
        progressMetrics[editIdx] = {
          ...progressMetrics[editIdx],
          key: body.key ?? progressMetrics[editIdx].key,
          label: body.label ?? progressMetrics[editIdx].label,
          labelEn: body.labelEn ?? progressMetrics[editIdx].labelEn,
          value:
            body.value !== undefined
              ? Number(body.value)
              : progressMetrics[editIdx].value,
          unit: body.unit ?? progressMetrics[editIdx].unit,
          target:
            body.target !== undefined
              ? Number(body.target)
              : progressMetrics[editIdx].target,
          icon: body.icon ?? progressMetrics[editIdx].icon,
          color: body.color ?? progressMetrics[editIdx].color,
          order: body.order ?? progressMetrics[editIdx].order,
        };
      } else {
        progressMetrics.push({
          key: body.key || `metric_${progressMetrics.length + 1}`,
          label: body.label || '',
          labelEn: body.labelEn || '',
          value: Number(body.value) || 0,
          unit: body.unit || '%',
          target: Number(body.target) || 100,
          icon: body.icon || 'CheckCircle',
          color: body.color || 'green',
          order: progressMetrics.length,
        });
      }
      const template = normalizeSection1Template({ ...current, progressMetrics });
      await saveTemplate(template, (auth.session?.user as { id?: string })?.id || null);
      const withIds = withProgressIds(template.progressMetrics);
      const outIdx = !Number.isNaN(editIdx) ? editIdx : withIds.length - 1;
      return NextResponse.json(withIds[outIdx]);
    }
  }

  if (path.startsWith('progress-metrics/')) {
    const id = path.split('/')[1];
    const idx = Number(id.replace('tpl-progress-', ''));
    if (method === 'PUT') {
      const auth = await requireEditor();
      if (auth.error) return auth.error;
      const body = await request.json();
      const current = await getOrCreateSection1DefaultContent(prisma);
      const progressMetrics = [...current.progressMetrics];
      if (progressMetrics[idx]) {
        progressMetrics[idx] = {
          ...progressMetrics[idx],
          ...stripId(body),
          value: body.value !== undefined ? Number(body.value) : progressMetrics[idx].value,
          target: body.target !== undefined ? Number(body.target) : progressMetrics[idx].target,
        };
      }
      const template = normalizeSection1Template({ ...current, progressMetrics });
      await saveTemplate(template, (auth.session?.user as { id?: string })?.id || null);
      return NextResponse.json(withProgressIds(template.progressMetrics)[idx]);
    }
    if (method === 'DELETE') {
      const auth = await requireEditor();
      if (auth.error) return auth.error;
      const current = await getOrCreateSection1DefaultContent(prisma);
      const progressMetrics = current.progressMetrics.filter((_, i) => i !== idx);
      const template = normalizeSection1Template({ ...current, progressMetrics });
      await saveTemplate(template, (auth.session?.user as { id?: string })?.id || null);
      return NextResponse.json({ success: true });
    }
  }

  const section34 = await handleSection34Resources({
    prisma,
    request,
    path,
    method,
    requireViewer,
    requireEditor,
  });
  if (section34) return section34;

  const section56 = await handleSection56Resources({
    prisma,
    request,
    path,
    method,
    requireViewer,
    requireEditor,
  });
  if (section56) return section56;

  const section78 = await handleSection78Resources({
    prisma,
    request,
    path,
    method,
    requireViewer,
    requireEditor,
  });
  if (section78) return section78;

  const section910 = await handleSection910Resources({
    prisma,
    request,
    path,
    method,
    requireViewer,
    requireEditor,
  });
  if (section910) return section910;

  const section1112 = await handleSection1112Resources({
    prisma,
    request,
    path,
    method,
    requireViewer,
    requireEditor,
  });
  if (section1112) return section1112;

  const section1314 = await handleSection1314Resources({
    prisma,
    request,
    path,
    method,
    requireViewer,
    requireEditor,
  });
  if (section1314) return section1314;

  const section1516 = await handleSection1516Resources({
    prisma,
    request,
    path,
    method,
    requireViewer,
    requireEditor,
  });
  if (section1516) return section1516;

  return NextResponse.json({ error: `Unknown resource: ${path}` }, { status: 404 });
}

type Ctx = { params: Promise<{ slug: string[] }> };

export async function GET(request: NextRequest, ctx: Ctx) {
  const { slug } = await ctx.params;
  return handle(request, slug || [], 'GET');
}

export async function POST(request: NextRequest, ctx: Ctx) {
  const { slug } = await ctx.params;
  return handle(request, slug || [], 'POST');
}

export async function PUT(request: NextRequest, ctx: Ctx) {
  const { slug } = await ctx.params;
  return handle(request, slug || [], 'PUT');
}

export async function DELETE(request: NextRequest, ctx: Ctx) {
  const { slug } = await ctx.params;
  return handle(request, slug || [], 'DELETE');
}

export async function PATCH(request: NextRequest, ctx: Ctx) {
  const { slug } = await ctx.params;
  return handle(request, slug || [], 'PATCH');
}
