'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit, Trash2, Save, Phone } from 'lucide-react';
import { toast } from 'sonner';

export type HelplineFocus = 'helpline' | 'whatsapp' | 'escalation' | 'all';

interface ContactRow {
  id: string;
  type: string;
  name: string;
  nameEn: string;
  designation?: string | null;
  designationEn?: string | null;
  phone?: string | null;
  email?: string | null;
  address?: string | null;
  addressEn?: string | null;
  isActive: boolean;
}

const LABELS: Record<Exclude<HelplineFocus, 'all'>, { title: string; subtitle: string }> = {
  helpline: {
    title: 'टोल-फ्री / हेल्पलाइन',
    subtitle: 'टोल-फ्री आणि कार्यालयीन संपर्क',
  },
  whatsapp: {
    title: 'WhatsApp संपर्क',
    subtitle: 'WhatsApp बॉट / हेल्पलाइन नंबर',
  },
  escalation: {
    title: 'एस्कलेशन मॅट्रिक्स',
    subtitle: 'तक्रार एस्कलेशन स्तर आणि संपर्क',
  },
};

export function HelplineContactsAdmin({
  hidePageHeader = false,
  focus = 'helpline',
}: {
  hidePageHeader?: boolean;
  focus?: HelplineFocus;
} = {}) {
  const [rows, setRows] = useState<ContactRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<ContactRow | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const defaultType = focus === 'all' ? 'helpline' : focus;
  const labels = LABELS[focus === 'all' ? 'helpline' : focus];

  const load = async () => {
    try {
      const r = await fetch('/api/contacts');
      if (r.ok) {
        const data = await r.json();
        setRows(Array.isArray(data) ? data : []);
      }
    } catch {
      toast.error('संपर्क लोड करताना त्रुटी');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    load();
  }, []);

  const visible = useMemo(() => {
    if (focus === 'all') {
      return rows.filter((r) =>
        ['helpline', 'whatsapp', 'escalation'].includes(r.type)
      );
    }
    return rows.filter((r) => r.type === focus);
  }, [rows, focus]);

  const empty = (): ContactRow => ({
    id: '',
    type: defaultType,
    name: '',
    nameEn: '',
    designation: focus === 'escalation' ? 'स्तर १' : '',
    designationEn: focus === 'escalation' ? 'Level 1' : '',
    phone: '',
    email: '',
    address: '',
    addressEn: '',
    isActive: true,
  });

  const save = async () => {
    if (!editing) return;
    try {
      if (isAdding) {
        const r = await fetch('/api/contacts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(editing),
        });
        if (!r.ok) throw new Error('create failed');
        toast.success('जोडले');
      } else {
        const r = await fetch(`/api/contacts/${editing.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(editing),
        });
        if (!r.ok) throw new Error('update failed');
        toast.success('अपडेट केले');
      }
      setEditing(null);
      setIsAdding(false);
      load();
    } catch {
      toast.error('सेव्ह अयशस्वी');
    }
  };

  const remove = async (id: string) => {
    if (!confirm('हटवायचे?')) return;
    const r = await fetch(`/api/contacts/${id}`, { method: 'DELETE' });
    if (r.ok) {
      toast.success('हटवले');
      load();
    } else toast.error('हटवता आले नाही');
  };

  if (loading) {
    return (
      <div className="flex justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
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
          <Badge variant="outline">{visible.length} नोंदी</Badge>
        </div>
      )}

      <div className="flex justify-end">
        <Button
          onClick={() => {
            setEditing(empty());
            setIsAdding(true);
          }}
          className="bg-blue-600 hover:bg-blue-700"
        >
          <Plus className="h-4 w-4 mr-2" />
          नवीन
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {visible.map((row) => (
          <Card key={row.id}>
            <CardHeader className="pb-2">
              <CardTitle className="text-lg flex items-center gap-2">
                <Phone className="h-4 w-4" />
                {row.name}
              </CardTitle>
              <p className="text-sm text-gray-500">
                {row.designation || row.type} · {row.phone || '—'}
              </p>
            </CardHeader>
            <CardContent className="flex gap-2">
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
            </CardContent>
          </Card>
        ))}
      </div>

      {editing && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <Card className="w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <CardHeader>
              <CardTitle>{isAdding ? 'नवीन संपर्क' : 'संपादन'}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label>प्रकार</Label>
                <select
                  className="w-full p-2 border rounded-md"
                  value={editing.type}
                  disabled={focus !== 'all'}
                  onChange={(e) => setEditing({ ...editing, type: e.target.value })}
                >
                  <option value="helpline">Helpline</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="escalation">Escalation</option>
                </select>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>नाव (मराठी)</Label>
                  <Input
                    value={editing.name}
                    onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                  />
                </div>
                <div>
                  <Label>नाव (इंग्रजी)</Label>
                  <Input
                    value={editing.nameEn}
                    onChange={(e) => setEditing({ ...editing, nameEn: e.target.value })}
                  />
                </div>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <Label>पदनाम / स्तर</Label>
                  <Input
                    value={editing.designation || ''}
                    onChange={(e) => setEditing({ ...editing, designation: e.target.value })}
                  />
                </div>
                <div>
                  <Label>फोन</Label>
                  <Input
                    value={editing.phone || ''}
                    onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                  />
                </div>
              </div>
              <div>
                <Label>ईमेल</Label>
                <Input
                  value={editing.email || ''}
                  onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                />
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
                <Button onClick={save} className="bg-blue-600 hover:bg-blue-700">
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
