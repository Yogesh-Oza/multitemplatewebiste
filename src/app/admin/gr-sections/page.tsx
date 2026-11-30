'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Award,
  BarChart3,
  Briefcase,
  Camera,
  ClipboardList,
  DollarSign,
  FileText,
  FolderOpen,
  GraduationCap,
  History,
  Home,
  Info,
  Leaf,
  Megaphone,
  MessageSquare,
  Phone,
  Wrench,
  Lock,
} from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { RefreshStatusBadge, sectionCardTone } from '@/components/admin/gr-sections/status-badge';
import type { RefreshStatus } from '@/lib/gr-sections';
import { FREE_GR_SECTION_IDS } from '@/lib/subscription-access';
import { useSubscription } from '@/components/providers/subscription-context';

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Home,
  Info,
  FolderOpen,
  Award,
  Megaphone,
  Wrench,
  DollarSign,
  FileText,
  History,
  Briefcase,
  GraduationCap,
  MessageSquare,
  Leaf,
  Camera,
  Phone,
  BarChart3,
};

interface SectionSummary {
  id: string;
  number: number;
  titleMr: string;
  titleEn: string;
  icon: string;
  comingSoon: boolean;
  filled: number;
  total: number;
  worstStatus: RefreshStatus;
}

export default function GrSectionsPage() {
  const [sections, setSections] = useState<SectionSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { loading: subLoading, subscription, openLockedModal } = useSubscription();
  const premiumLocked = Boolean(subscription && !subscription.hasPremiumAccess);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/admin/gr-sections/tracker');
        if (res.ok) {
          const data = await res.json();
          setSections(data.sections || []);
        }
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3 mb-2">
          <ClipboardList className="h-7 w-7 text-blue-700" />
          <h1 className="text-3xl font-bold text-gray-900">माहिती भरा (शासन निर्णयानुसार)</h1>
        </div>
        <p className="text-gray-600">
          विभाग निवडा → उप-विभाग उघडा → फॉर्म भरा. प्रत्येक उप-विभागाला अद्ययावत करण्याचा कालावधी (डिफॉल्ट ३० दिवस)
          आहे.
        </p>
      </div>

      {!subLoading && premiumLocked ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <div className="flex items-start gap-2">
            <Lock className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              <p className="font-medium">पेड सब्स्क्रिप्शन आवश्यक</p>
              <p className="mt-0.5 text-amber-800">
                ट्रायल दरम्यान फक्त <strong>मुख्यपृष्ठ (Home)</strong> मोकळे आहे. इतर विभाग कुलूपबंद आहेत —
                क्लिक करून WhatsApp वर सब्स्क्रिप्शन खरेदी करा.
              </p>
              <p className="mt-1 text-xs text-amber-700">
                टीप: लाल &quot;मुदत संपली&quot; हा फक्त फॉर्म अद्ययावत कालावधी आहे, सब्स्क्रिप्शन कुलूप नाही.
              </p>
            </div>
          </div>
        </div>
      ) : null}

      {isLoading ? (
        <p>लोड होत आहे...</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {sections.map((section) => {
            const Icon = ICONS[section.icon] || FileText;
            const sectionLocked =
              premiumLocked && !FREE_GR_SECTION_IDS.has(section.id);

            const card = (
              <Card
                className={`relative transition-shadow ${sectionCardTone(section.worstStatus, section.comingSoon)} ${
                  section.comingSoon && !sectionLocked
                    ? 'cursor-not-allowed'
                    : 'hover:shadow-md cursor-pointer'
                } ${sectionLocked ? 'border-amber-300 bg-amber-50/50' : ''}`}
              >
                {sectionLocked ? (
                  <div className="absolute right-3 top-3 z-10 rounded-full bg-amber-500 p-1.5 shadow-sm">
                    <Lock className="h-3.5 w-3.5 text-white" />
                  </div>
                ) : null}

                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="h-10 w-10 rounded-full bg-white border flex items-center justify-center text-sm font-bold text-blue-700">
                        {section.number}
                      </div>
                      <div>
                        <CardTitle className="text-base leading-snug pr-8">
                          {section.titleMr}
                        </CardTitle>
                        <p className="text-xs text-gray-500 mt-1">{section.titleEn}</p>
                      </div>
                    </div>
                    <Icon className="h-5 w-5 text-gray-500 shrink-0" />
                  </div>
                </CardHeader>
                <CardContent className="flex items-center justify-between gap-2 flex-wrap">
                  {sectionLocked ? (
                    <Badge className="bg-amber-500 text-white hover:bg-amber-500">
                      <Lock className="h-3 w-3 mr-1" />
                      सब्स्क्रिप्शन आवश्यक
                    </Badge>
                  ) : section.comingSoon ? (
                    <Badge className="bg-gray-200 text-gray-700 hover:bg-gray-200">लवकरच</Badge>
                  ) : (
                    <>
                      <span className="text-sm text-gray-600">
                        {section.total} पैकी {section.filled} अद्ययावत
                      </span>
                      <RefreshStatusBadge status={section.worstStatus} daysLeft={null} />
                    </>
                  )}
                </CardContent>
              </Card>
            );

            if (sectionLocked) {
              return (
                <button
                  key={section.id}
                  type="button"
                  className="text-left w-full"
                  onClick={openLockedModal}
                >
                  {card}
                </button>
              );
            }

            if (section.comingSoon) {
              return <div key={section.id}>{card}</div>;
            }

            return (
              <Link key={section.id} href={`/admin/gr-sections/${section.id}`}>
                {card}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
