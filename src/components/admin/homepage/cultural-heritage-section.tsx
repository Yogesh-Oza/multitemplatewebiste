'use client';

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Badge } from '@/components/ui/badge';
import { Globe } from 'lucide-react';
import { CulturalHeritageAdmin } from '@/components/admin/culture/cultural-heritage-admin';
import { useEffect, useState } from 'react';

export function CulturalHeritageSection() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    fetch('/api/cultural-heritage')
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setCount(Array.isArray(data) ? data.length : 0))
      .catch(() => setCount(0));
  }, []);

  return (
    <Accordion type="single" collapsible className="w-full">
      <AccordionItem value="cultural-heritage">
        <AccordionTrigger className="hover:no-underline">
          <div className="flex items-center justify-between w-full pr-4">
            <div className="flex items-center space-x-3">
              <Globe className="h-5 w-5 text-green-600" />
              <div className="text-left">
                <h2 className="text-xl font-semibold text-gray-900">सांस्कृतिक वारसा</h2>
                <p className="text-sm text-gray-600">सांस्कृतिक उत्सव आणि परंपरागत कला व्यवस्थापन</p>
              </div>
            </div>
            <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
              {count} आयटम
            </Badge>
          </div>
        </AccordionTrigger>
        <AccordionContent>
          <div className="pt-4">
            <CulturalHeritageAdmin hidePageHeader focusCategory="all" />
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
