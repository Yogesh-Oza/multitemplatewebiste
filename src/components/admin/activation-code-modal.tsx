'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Check, Copy, KeyRound, X } from 'lucide-react';

type SubdomainRef = {
  id: string;
  subdomain: string;
  villageName: string;
  trialEndsAt?: string | null;
  subscriptionEndsAt?: string | null;
};

type CodeRow = {
  id: string;
  codePrefix: string | null;
  days: number;
  expiresAt: string | null;
  usedAt: string | null;
  isRevoked: boolean;
  createdAt: string;
};

interface ActivationCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  subdomain: SubdomainRef | null;
  canGenerate: boolean;
}

export default function ActivationCodeModal({
  isOpen,
  onClose,
  subdomain,
  canGenerate,
}: ActivationCodeModalProps) {
  const [days, setDays] = useState(365);
  const [codeExpiresInDays, setCodeExpiresInDays] = useState(7);
  const [generating, setGenerating] = useState(false);
  const [plaintext, setPlaintext] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [codes, setCodes] = useState<CodeRow[]>([]);
  const [loadingCodes, setLoadingCodes] = useState(false);

  useEffect(() => {
    if (!isOpen || !subdomain) return;

    const loadDefaultsAndCodes = async () => {
      setPlaintext(null);
      setLoadingCodes(true);
      try {
        const [settingsRes, codesRes] = await Promise.all([
          fetch('/api/super-admin/subscription-settings'),
          fetch(`/api/super-admin/subdomains/${subdomain.id}/activation-codes`),
        ]);
        if (settingsRes.ok) {
          const settings = await settingsRes.json();
          setDays(settings.defaultSubscriptionDays || 365);
        }
        if (codesRes.ok) {
          setCodes(await codesRes.json());
        }
      } catch {
        toast.error('Failed to load activation codes');
      } finally {
        setLoadingCodes(false);
      }
    };

    loadDefaultsAndCodes();
  }, [isOpen, subdomain]);

  if (!isOpen || !subdomain) return null;

  const handleGenerate = async () => {
    if (!canGenerate) {
      toast.error('Only super_admin can generate codes');
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch(
        `/api/super-admin/subdomains/${subdomain.id}/activation-codes`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ days, codeExpiresInDays }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to generate code');
        return;
      }
      setPlaintext(data.code);
      toast.success('Code generated — copy it now');
      const codesRes = await fetch(
        `/api/super-admin/subdomains/${subdomain.id}/activation-codes`
      );
      if (codesRes.ok) setCodes(await codesRes.json());
    } catch {
      toast.error('Failed to generate code');
    } finally {
      setGenerating(false);
    }
  };

  const handleRevoke = async (codeId: string) => {
    if (!canGenerate) return;
    try {
      const res = await fetch(
        `/api/super-admin/subdomains/${subdomain.id}/activation-codes/${codeId}`,
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'revoke' }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Revoke failed');
        return;
      }
      toast.success('Code revoked');
      setCodes((prev) =>
        prev.map((c) => (c.id === codeId ? { ...c, isRevoked: true } : c))
      );
    } catch {
      toast.error('Revoke failed');
    }
  };

  const copyCode = async () => {
    if (!plaintext) return;
    await navigator.clipboard.writeText(plaintext);
    setCopied(true);
    toast.success('Code copied');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <CardHeader className="relative pb-3">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-md p-1 text-gray-400 hover:bg-gray-100"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-emerald-100 p-2">
              <KeyRound className="h-5 w-5 text-emerald-700" />
            </div>
            <div>
              <CardTitle>Activation code</CardTitle>
              <CardDescription>
                {subdomain.villageName} ({subdomain.subdomain}.mahagp.in)
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 text-sm">
            <div className="rounded-lg border p-3">
              <p className="text-xs text-gray-500">Trial ends</p>
              <p className="font-medium">
                {subdomain.trialEndsAt
                  ? new Date(subdomain.trialEndsAt).toLocaleDateString()
                  : '—'}
              </p>
            </div>
            <div className="rounded-lg border p-3">
              <p className="text-xs text-gray-500">Subscription ends</p>
              <p className="font-medium">
                {subdomain.subscriptionEndsAt
                  ? new Date(subdomain.subscriptionEndsAt).toLocaleDateString()
                  : '—'}
              </p>
            </div>
          </div>

          {canGenerate ? (
            <div className="space-y-3 rounded-lg border p-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="days">Subscription days</Label>
                  <Input
                    id="days"
                    type="number"
                    min={1}
                    value={days}
                    onChange={(e) => setDays(Number(e.target.value))}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="codeExpires">Code valid for (days)</Label>
                  <Input
                    id="codeExpires"
                    type="number"
                    min={0}
                    value={codeExpiresInDays}
                    onChange={(e) => setCodeExpiresInDays(Number(e.target.value))}
                  />
                </div>
              </div>
              <Button type="button" onClick={handleGenerate} disabled={generating}>
                {generating ? 'Generating...' : 'Generate one-time code'}
              </Button>
            </div>
          ) : (
            <p className="text-sm text-amber-700">View-only: cannot generate codes.</p>
          )}

          {plaintext ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 space-y-2">
              <p className="text-xs font-medium text-emerald-800">
                Copy this code now — it will not be shown again
              </p>
              <div className="flex items-center gap-2">
                <code className="flex-1 rounded bg-white px-3 py-2 font-mono text-sm border">
                  {plaintext}
                </code>
                <Button type="button" variant="outline" onClick={copyCode}>
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
            </div>
          ) : null}

          <div>
            <h3 className="mb-2 text-sm font-medium text-gray-900">Recent codes</h3>
            {loadingCodes ? (
              <p className="text-sm text-gray-500">Loading...</p>
            ) : codes.length === 0 ? (
              <p className="text-sm text-gray-500">No codes yet</p>
            ) : (
              <div className="space-y-2">
                {codes.map((c) => (
                  <div
                    key={c.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm"
                  >
                    <div>
                      <span className="font-mono">{c.codePrefix || '****'}…</span>
                      <span className="ml-2 text-gray-500">{c.days} days</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {c.usedAt ? (
                        <Badge className="bg-gray-100 text-gray-700">Used</Badge>
                      ) : c.isRevoked ? (
                        <Badge className="bg-red-100 text-red-700">Revoked</Badge>
                      ) : (
                        <Badge className="bg-emerald-100 text-emerald-700">Unused</Badge>
                      )}
                      {!c.usedAt && !c.isRevoked && canGenerate ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          className="text-red-600"
                          onClick={() => handleRevoke(c.id)}
                        >
                          Revoke
                        </Button>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
