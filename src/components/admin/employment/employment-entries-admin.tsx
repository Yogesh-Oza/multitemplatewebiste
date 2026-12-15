'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit, Trash2, Save } from 'lucide-react';
import { toast } from 'sonner';

export type EmploymentEntryFocus = 'farmer-support' | 'women-stories';

interface Entry {
  id: string;
  type: string;
  title: string;
  titleEn: string;
  organization: string;
  organizationEn: string;
  location: string;
  locationEn: string;
  description: string;
  descriptionEn: string;
  category: string;
  categoryEn: string;
  link?: string | null;
  isActive: boolean;
  order: number;
}

const LABELS: Record<EmploymentEntryFocus, { title: string; subtitle: string }> = {
  'farmer-support': {
    title: 'शेतकरी सहाय्य केंद्र',
    subtitle: 'शेतकरी सहाय्य सेवा आणि कार्यक्रम',
  },
  'women-stories': {
    title: 'महिला प्रेरणादायी कथा',
    subtitle: 'महिला कौशल्य आणि प्रेरणादायी कथा',
  },
};

export function EmploymentEntriesAdmin({
  hidePageHeader = false,
  focus = 'farmer-support',
}: {
  hidePageHeader?: boolean;
  focus?: EmploymentEntryFocus;
} = {}) {
  const [rows, setRows] = useState<Entry[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Entry | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const labels = LABELS[focus];

  const load = async () => {
    try {
      const r = await fetch(`/api/employment?type=${focus}`);
      if (r.ok) {
        const data = await r.json();
        setRows(Array.isArray(data) ? data : []);
      }
    } catch {
      toast.error('लोड करताना त्रुटी');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus]);

  const empty = (): Entry => ({
    id: '',
    type: focus,
    title: '',
    titleEn: '',
    organization: '',
    organizationEn: '',
    location: '',
    locationEn: '',
    description: '',
    descriptionEn: '',
    category: focus,
    categoryEn: focus === 'farmer-support' ? 'Farmer Support' : 'Women Stories',
    link: '',
    isActive: true,
    order: rows.length,
  });

  const save = async () => {
    if (!editing) return;
    try {
      const method = isAdding ? 'POST' : 'PUT';
      const body = isAdding ? editing : editing;
      const r = await fetch('/api/employment', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!r.ok) throw new Error('save failed');
      toast.success(isAdding ? 'जोडले' : 'अपडेट केले');
      setEditing(null);
      setIsAdding(false);
      load();
    } catch {
      toast.error('सेव्ह अयशस्वी');
    }
  };

  const remove = async (id: string) => {
    if (!confirm('हटवायचे?')) return;
    const r = await fetch(`/api/employment?id=${id}`, { method: 'DELETE' });
    if (r.ok) {
      toast.success('हटवले');
      load();
    } else toast.error('हटवता आले नाही');
  };

  if (loading) {
    return (
      <div className="flex justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-emerald-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {!hidePageHeader && (
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{labels.title}</h1>
            <p className="text-gray-600 mt-1">{labels.subtitle}</p>
          </div>
          <Badge variant="outline">{rows.length} नोंदी</Badge>
        </div>
      )}

      <div className="flex justify-end">
        <Button
          onClick={() => {
            setEditing(empty());
            setIsAdding(true);
          }}
          className="bg-emerald-600 hover:bg-emerald-700"
        >
          <Plus className="h-4 w-4 mr-2" />
          नवीन
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {rows.map((row) => (
          <Card key={row.id}>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg">{row.title}</CardTitle>
              <p className="text-sm text-gray-500">{row.organization}</p>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-gray-600 line-clamp-3">{row.description}</p>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setEditing(row);
                    setIsAdding(false);
                  }}
                >
                  <Edit className="h-4 w-4 mr-1" />
                  संपादन
                </Button>
                <Button size="sm" variant="outline" className="text-red-600" onClick={() => remove(row.id)}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <CardTitle>{isAdding ? 'नवीन नोंद' : 'संपादन'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>शीर्षक (मराठी)</Label>
                  <Input
                    value={editing.title}
                    onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                  />
                </div>
                <div>
                  <Label>शीर्षक (इंग्रजी)</Label>
                  <Input
                    value={editing.titleEn}
                    onChange={(e) => setEditing({ ...editing, titleEn: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>संस्था (मराठी)</Label>
                  <Input
                    value={editing.organization}
                    onChange={(e) => setEditing({ ...editing, organization: e.target.value })}
                  />
                </div>
                <div>
                  <Label>संस्था (इंग्रजी)</Label>
                  <Input
                    value={editing.organizationEn}
                    onChange={(e) => setEditing({ ...editing, organizationEn: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>वर्णन (मराठी)</Label>
                  <Textarea
                    rows={3}
                    value={editing.description}
                    onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                  />
                </div>
                <div>
                  <Label>वर्णन (इंग्रजी)</Label>
                  <Textarea
                    rows={3}
                    value={editing.descriptionEn}
                    onChange={(e) => setEditing({ ...editing, descriptionEn: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>स्थान</Label>
                  <Input
                    value={editing.location}
                    onChange={(e) => setEditing({ ...editing, location: e.target.value })}
                  />
                </div>
                <div>
                  <Label>लिंक</Label>
                  <Input
                    value={editing.link || ''}
                    onChange={(e) => setEditing({ ...editing, link: e.target.value })}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3">
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditing(null);
                    setIsAdding(false);
                  }}
                >
                  रद्द
                </Button>
                <Button onClick={save} className="bg-emerald-600 hover:bg-emerald-700">
                  <Save className="h-4 w-4 mr-2" />
                  सेव्ह
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
