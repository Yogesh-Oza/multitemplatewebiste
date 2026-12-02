'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { toast } from 'sonner';
import { ArrowLeft, Save, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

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
    <div className="min-h-screen bg-gray-50">
      <div className="border-b bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <Link href="/super-admin">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <Settings className="h-5 w-5 text-gray-700" />
              <h1 className="text-xl font-semibold">Platform Settings</h1>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-6 py-8">
        {loading ? (
          <p className="text-gray-500">Loading...</p>
        ) : (
          <form onSubmit={handleSave} className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Landing footer / contact</CardTitle>
                <CardDescription>
                  Shown on the main MahaGP landing page footer (email, phone, address, copyright).
                  Use <code className="text-xs">{'{year}'}</code> in copyright for the current year.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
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

                <div className="grid gap-4 sm:grid-cols-2">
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

            <Card>
              <CardHeader>
                <CardTitle>Platform subscription</CardTitle>
                <CardDescription>
                  Trial days apply to newly created websites. WhatsApp number is used for
                  village admin purchase requests. Placeholders:{' '}
                  <code className="text-xs">
                    {'{domain} {villageName} {contactPerson} {email} {phone} {subdomainId}'}
                  </code>
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid gap-4 sm:grid-cols-2">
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
                </div>

                <div className="space-y-2">
                  <Label htmlFor="whatsappNumber">WhatsApp number (with country code)</Label>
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

                <div className="space-y-2">
                  <Label htmlFor="whatsappMessageTemplate">WhatsApp message template</Label>
                  <Textarea
                    id="whatsappMessageTemplate"
                    rows={8}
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

            {canEdit ? (
              <Button type="submit" disabled={saving}>
                <Save className="mr-2 h-4 w-4" />
                {saving ? 'Saving...' : 'Save settings'}
              </Button>
            ) : (
              <p className="text-sm text-amber-700">
                View-only: login as full super_admin to edit.
              </p>
            )}
          </form>
        )}
      </div>
    </div>
  );
}
