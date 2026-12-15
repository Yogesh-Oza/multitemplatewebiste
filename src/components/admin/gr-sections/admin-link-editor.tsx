'use client';

import Link from 'next/link';
import { ExternalLink, Info } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

export function AdminLinkEditor({
  adminHref,
  titleMr,
  helpMr,
  mode = 'village',
}: {
  adminHref?: string;
  titleMr?: string;
  helpMr?: string;
  /** Village admin deep-links to existing CRUD; Super Admin shows defaults guidance */
  mode?: 'village' | 'defaults';
}) {
  if (mode === 'defaults') {
    return (
      <Card className="border-amber-100 bg-amber-50/50">
        <CardContent className="p-5 space-y-3">
          <div className="flex items-start gap-3">
            <Info className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
            <div className="space-y-2 text-sm text-gray-800">
              <p className="font-medium text-gray-900">
                {titleMr || 'उप-विभाग'} — Platform default
              </p>
              <p>
                सध्या JSON टेम्प्लेट एडिटर मुख्यपृष्ठ (Section 1) साठी उपलब्ध आहे. या
                विभागासाठी नवीन गाव तयार करताना शासन निर्णय / गव्हर्नन्स डीफॉल्ट सीड
                होते (idempotent — गावातील नंतरचे संपादन ओव्हरराइट होत नाही).
              </p>
              {helpMr ? <p className="text-gray-600">{helpMr}</p> : null}
              {adminHref ? (
                <p className="text-gray-600">
                  गाव अॅडमिन हे{' '}
                  <code className="text-xs bg-white px-1 py-0.5 rounded border">
                    {adminHref}
                  </code>{' '}
                  फॉर्मद्वारे भरतो.
                </p>
              ) : null}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!adminHref) {
    return (
      <p className="text-sm text-gray-500">या उप-विभागासाठी फॉर्म लिंक उपलब्ध नाही.</p>
    );
  }

  return (
    <Card className="border-blue-100 bg-blue-50/40">
      <CardContent className="p-5 space-y-4">
        <div className="flex items-start gap-3">
          <Info className="h-5 w-5 text-blue-700 shrink-0 mt-0.5" />
          <div className="space-y-1 text-sm text-gray-800">
            <p className="font-medium text-gray-900">
              {titleMr ? `${titleMr} — संपादन` : 'संपादन फॉर्म'}
            </p>
            {helpMr ? <p className="text-gray-600">{helpMr}</p> : null}
            <p className="text-gray-600">
              ही माहिती विद्यमान अॅडमिन फॉर्ममध्ये भरा. सेव्ह केल्यानंतर या GR उप-विभागाची
              अद्यतन स्थिती अॅक्टिव्हिटी नोंदीनुसार अपडेट होते.
            </p>
          </div>
        </div>
        <Button asChild>
          <Link href={adminHref}>
            फॉर्म उघडा
            <ExternalLink className="h-4 w-4 ml-2" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
