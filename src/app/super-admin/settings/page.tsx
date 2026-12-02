'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { toast } from 'sonner';
import { Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { SAPageHeader } from '@/components/admin/super-admin-ui';

type SettingsForm = {
  trialDays: number;
  defaultSubscriptionDays: number;
  whatsappNumber: string;
  whatsappMessageTemplate: string;
  siteNameMr: string;
  siteNameEn: string;
  siteTagline: string;
  contactEmail: string;
  contactPhone: string;
  contactAddress: string;
  copyrightText: string;
};

const EMPTY_FORM: SettingsForm = {
  trialDays: 90,
  defaultSubscriptionDays: 365,
  whatsappNumber: '',
  whatsappMessageTemplate: '',
  siteNameMr: 'महागप.इन',
  siteNameEn: 'MahaGP.in',
  siteTagline: 'महाराष्ट्रातील सर्वोत्तम वेबसाइट टेम्प्लेट प्लॅटफॉर्म',
  contactEmail: 'info@mahagp.in',
  contactPhone: '+91 77439 66987',
  contactAddress: 'महाराष्ट्र, भारत',
  copyrightText: '© {year} MahaGP.in. All rights reserved.',
};

export default function SuperAdminSettingsPage() {
  const { data: session } = useSession();
  const canEdit = (session?.user as { role?: string } | undefined)?.role === 'super_admin';
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<SettingsForm>(EMPTY_FORM);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/super-admin/subscription-settings');
        if (!res.ok) throw new Error('Failed to load');
        const data = await res.json();
        setForm({
          trialDays: data.trialDays ?? 90,
          defaultSubscriptionDays: data.defaultSubscriptionDays ?? 365,
          whatsappNumber: data.whatsappNumber ?? '',
          whatsappMessageTemplate: data.whatsappMessageTemplate ?? '',
          siteNameMr: data.siteNameMr ?? EMPTY_FORM.siteNameMr,
          siteNameEn: data.siteNameEn ?? EMPTY_FORM.siteNameEn,
          siteTagline: data.siteTagline ?? EMPTY_FORM.siteTagline,
          contactEmail: data.contactEmail ?? EMPTY_FORM.contactEmail,
          contactPhone: data.contactPhone ?? EMPTY_FORM.contactPhone,
          contactAddress: data.contactAddress ?? EMPTY_FORM.contactAddress,
          copyrightText: data.copyrightText ?? EMPTY_FORM.copyrightText,
        });
      } catch {
        toast.error('Settings लोड करता आली नाहीत');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) {
      toast.error('फक्त super_admin सेटिंग्ज बदलू शकतो');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/super-admin/subscription-settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'सेव्ह अयशस्वी');
        return;
      }
      toast.success('सेटिंग्ज सेव्ह झाल्या');
      setForm({
        trialDays: data.trialDays,
        defaultSubscriptionDays: data.defaultSubscriptionDays,
        whatsappNumber: data.whatsappNumber,
        whatsappMessageTemplate: data.whatsappMessageTemplate,
        siteNameMr: data.siteNameMr,
        siteNameEn: data.siteNameEn,
        siteTagline: data.siteTagline,
        contactEmail: data.contactEmail,
        contactPhone: data.contactPhone,
        contactAddress: data.contactAddress,
        copyrightText: data.copyrightText,
      });
    } catch {
      toast.error('सेव्ह अयशस्वी');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="w-full space-y-4 pb-20">
      <SAPageHeader
        title="Platform Settings"
        description="Landing footer contact and subscription configuration"
      />

      {loading ? (
        <p className="text-slate-500">Loading...</p>
      ) : (
        <form id="platform-settings-form" onSubmit={handleSave} className="space-y-5">
          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Landing footer / contact</CardTitle>
                <CardDescription>
                  Main MahaGP landing footer. Use{' '}
                  <code className="rounded bg-slate-100 px-1 text-xs">{'{year}'}</code> in
                  copyright for the current year.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="siteNameMr">Site name (Marathi)</Label>
                    <Input
                      id="siteNameMr"
                      value={form.siteNameMr}
                      disabled={!canEdit}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, siteNameMr: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="siteNameEn">Site name (English)</Label>
                    <Input
                      id="siteNameEn"
                      value={form.siteNameEn}
                      disabled={!canEdit}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, siteNameEn: e.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="siteTagline">Tagline</Label>
                  <Input
                    id="siteTagline"
                    value={form.siteTagline}
                    disabled={!canEdit}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, siteTagline: e.target.value }))
                    }
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="contactEmail">Email</Label>
                    <Input
                      id="contactEmail"
                      type="email"
                      value={form.contactEmail}
                      disabled={!canEdit}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, contactEmail: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="contactPhone">Phone</Label>
                    <Input
                      id="contactPhone"
                      value={form.contactPhone}
                      disabled={!canEdit}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, contactPhone: e.target.value }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="contactAddress">Address / location</Label>
                    <Input
                      id="contactAddress"
                      value={form.contactAddress}
                      disabled={!canEdit}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, contactAddress: e.target.value }))
                      }
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="copyrightText">Copyright text</Label>
                  <Input
                    id="copyrightText"
                    value={form.copyrightText}
                    disabled={!canEdit}
                    placeholder="© {year} MahaGP.in. All rights reserved."
                    onChange={(e) =>
                      setForm((f) => ({ ...f, copyrightText: e.target.value }))
                    }
                  />
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">Platform subscription</CardTitle>
                <CardDescription>
                  Trial for new sites and WhatsApp purchase flow. Placeholders:{' '}
                  <code className="text-xs">
                    {'{domain} {villageName} {contactPerson} {email} {phone} {subdomainId}'}
                  </code>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="space-y-2">
                    <Label htmlFor="trialDays">Free trial days</Label>
                    <Input
                      id="trialDays"
                      type="number"
                      min={1}
                      max={3650}
                      value={form.trialDays}
                      disabled={!canEdit}
                      onChange={(e) =>
                        setForm((f) => ({ ...f, trialDays: Number(e.target.value) }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="defaultSubscriptionDays">Default paid days</Label>
                    <Input
                      id="defaultSubscriptionDays"
                      type="number"
                      min={1}
                      max={3650}
                      value={form.defaultSubscriptionDays}
                      disabled={!canEdit}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          defaultSubscriptionDays: Number(e.target.value),
                        }))
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="whatsappNumber">WhatsApp number</Label>
                    <Input
                      id="whatsappNumber"
                      placeholder="919876543210"
                      value={form.whatsappNumber}
                      disabled={!canEdit}
                      onChange={(e) =>
                        setForm((f) => ({
                          ...f,
                          whatsappNumber: e.target.value.replace(/\D/g, ''),
                        }))
                      }
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="whatsappMessageTemplate">WhatsApp message template</Label>
                  <Textarea
                    id="whatsappMessageTemplate"
                    rows={10}
                    className="min-h-[220px]"
                    value={form.whatsappMessageTemplate}
                    disabled={!canEdit}
                    onChange={(e) =>
                      setForm((f) => ({
                        ...f,
                        whatsappMessageTemplate: e.target.value,
                      }))
                    }
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {canEdit ? (
            <div className="flex justify-end border-t border-slate-200 pt-4">
              <Button
                type="submit"
                disabled={saving}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                <Save className="mr-2 h-4 w-4" />
                {saving ? 'Saving...' : 'Save settings'}
              </Button>
            </div>
          ) : (
            <p className="text-sm text-amber-700">
              View-only: login as full super_admin to edit.
            </p>
          )}
        </form>
      )}
    </div>
  );
}
