'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { RefreshStatusBadge } from '@/components/admin/gr-sections/status-badge';
import { GrSubsectionEditor } from '@/components/admin/gr-sections/editor-map';
import { DefaultTemplateApiProvider } from '@/components/admin/default-village-content/template-api-provider';
import { getSubsection, type RefreshStatus } from '@/lib/gr-sections';

const BASE = '/super-admin/default-village-content';

/** Sections with platform JSON template remapping */
const TEMPLATE_SECTION_IDS = new Set([
  'home',
  'projects',
  'schemes',
  'announcements',
  'infrastructure',
  'budget',
  'citizen-services',
  'culture',
  'employment',
  'education',
  'grievance',
  'environment',
  'gallery',
  'contact',
  'dashboard',
]);

export default function DefaultVillageSubsectionFormPage() {
  const params = useParams();
  const sectionId = String(params.sectionId || '');
  const subId = String(params.subId || '');
  const match = getSubsection(sectionId, subId);

  const [status, setStatus] = useState<RefreshStatus>('never');
  const [daysLeft, setDaysLeft] = useState<number | null>(null);

  useEffect(() => {
    if (!sectionId || !subId) return;
    const load = async () => {
      try {
        const res = await fetch(
          `/api/super-admin/default-village-content/resources/admin/gr-sections/tracker?sectionId=${sectionId}`
        );
        if (!res.ok) return;
        const data = await res.json();
        const section = (data.sections || [])[0];
        const sub = section?.subsections?.find((s: { id: string }) => s.id === subId);
        if (sub) {
          setStatus(sub.status);
          setDaysLeft(sub.daysLeft);
        }
      } catch {
        // form still usable
      }
    };
    load();
  }, [sectionId, subId]);

  if (!match) {
    return (
      <div className="space-y-4">
        <Link href={BASE} className="inline-flex items-center text-sm text-blue-700">
          मागे
        </Link>
        <p>उप-विभाग सापडला नाही</p>
      </div>
    );
  }

  const { section, subsection } = match;
  const usesTemplate = TEMPLATE_SECTION_IDS.has(sectionId);

  const editorBody = (
    <div className="space-y-6 pb-16">
      <div>
        <div className="flex flex-wrap items-center gap-2 text-sm text-gray-500 mb-3">
          <Link href={BASE} className="text-blue-700 hover:underline">
            विभाग
          </Link>
          <span>/</span>
          <Link href={`${BASE}/${sectionId}`} className="text-blue-700 hover:underline">
            {section.titleMr}
          </Link>
          <span>/</span>
          <span className="text-gray-800">{subsection.titleMr}</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-gray-900">{subsection.titleMr}</h1>
          <RefreshStatusBadge status={status} daysLeft={daysLeft} />
        </div>
        <p className="text-sm text-gray-500">{subsection.titleEn}</p>
        <p className="text-sm text-gray-600 mt-2">{subsection.helpMr}</p>
        <p className="mt-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-100 rounded px-2 py-1 inline-block">
          Platform default —{' '}
          {usesTemplate
            ? 'saves to Default Village Data template (not a live village)'
            : 'guidance only until JSON template is extended for this section'}
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">फॉर्म</CardTitle>
        </CardHeader>
        <CardContent>
          <GrSubsectionEditor
            editor={subsection.editor}
            sectionId={sectionId}
            subSectionId={subId}
            adminHref={subsection.adminHref}
            titleMr={subsection.titleMr}
            helpMr={subsection.helpMr}
            mode={usesTemplate ? 'village' : 'defaults'}
          />
        </CardContent>
      </Card>
    </div>
  );

  if (usesTemplate) {
    return <DefaultTemplateApiProvider>{editorBody}</DefaultTemplateApiProvider>;
  }

  return editorBody;
}
