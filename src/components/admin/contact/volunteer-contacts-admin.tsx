'use client';

import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit, Trash2, Save, Users } from 'lucide-react';
import { toast } from 'sonner';

interface VolunteerRow {
  id: string;
  type: string;
  name: string;
  nameEn: string;
  designation?: string | null;
  designationEn?: string | null;
  phone?: string | null;
  email?: string | null;
  isActive: boolean;
}

export function VolunteerContactsAdmin({
  hidePageHeader = false,
}: {
  hidePageHeader?: boolean;
} = {}) {
  const [rows, setRows] = useState<VolunteerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<VolunteerRow | null>(null);
  const [isAdding, setIsAdding] = useState(false);

  const load = async () => {
    try {
      const r = await fetch('/api/volunteer-contacts');
      if (r.ok) {
        const data = await r.json();
        setRows(Array.isArray(data) ? data : []);
      }
    } catch {
      toast.error('स्वयंसेवक लोड करताना त्रुटी');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setLoading(true);
    load();
  }, []);

  const visible = useMemo(() => rows.filter((r) => r.type === 'volunteer'), [rows]);

  const empty = (): VolunteerRow => ({
    id: '',
    type: 'volunteer',
    name: '',
    nameEn: '',
    designation: 'स्वयंसेवक',
    designationEn: 'Volunteer',
    phone: '',
    email: '',
    isActive: true,
  });

  const save = async () => {
    if (!editing) return;
    try {
      if (isAdding) {
        const r = await fetch('/api/volunteer-contacts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...editing, type: 'volunteer' }),
        });
        if (!r.ok) throw new Error('create failed');
        toast.success('जोडले');
      } else {
        const r = await fetch(`/api/volunteer-contacts/${editing.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...editing, type: 'volunteer' }),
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
    const r = await fetch(`/api/volunteer-contacts/${id}`, { method: 'DELETE' });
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
            <h1 className="text-3xl font-bold text-gray-900">स्वयंसेवक बना</h1>
            <p className="text-gray-600 mt-1">स्वयंसेवक नोंदी व्यवस्थापित करा</p>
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
                <Users className="h-4 w-4" />
                {row.name}
              </CardTitle>
              <p className="text-sm text-gray-500">
                {row.designation || 'स्वयंसेवक'} · {row.phone || '—'}
              </p>
            </CardHeader>
            <CardContent className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setEditing(row);
                  setIsAdding(false);
                }}
              >
                <Edit className="h-4 w-4" />
              </Button>
              <Button size="sm" variant="outline" onClick={() => remove(row.id)}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        ))}
        {visible.length === 0 && (
          <p className="text-sm text-gray-500 col-span-2">अद्याप स्वयंसेवक नोंदी नाहीत.</p>
        )}
      </div>

      {editing && (
        <Card>
          <CardHeader>
            <CardTitle>{isAdding ? 'नवीन स्वयंसेवक' : 'संपादन'}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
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
              <div>
                <Label>फोन</Label>
                <Input
                  value={editing.phone || ''}
                  onChange={(e) => setEditing({ ...editing, phone: e.target.value })}
                />
              </div>
              <div>
                <Label>ईमेल</Label>
                <Input
                  value={editing.email || ''}
                  onChange={(e) => setEditing({ ...editing, email: e.target.value })}
                />
              </div>
              <div>
                <Label>पद / भूमिका</Label>
                <Input
                  value={editing.designation || ''}
                  onChange={(e) => setEditing({ ...editing, designation: e.target.value })}
                />
              </div>
            </div>
            <div className="flex gap-2 justify-end">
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
      )}
    </div>
  );
}
