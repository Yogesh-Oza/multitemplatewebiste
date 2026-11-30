'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useSubscription } from '@/components/providers/subscription-context';
import { Check, Copy, CreditCard, MessageCircle, Shield } from 'lucide-react';

function formatDate(value?: string | null) {
  if (!value) return '—';
  try {
    return new Date(value).toLocaleDateString('mr-IN', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return value;
  }
}

export default function AdminSubscriptionPage() {
  const { loading, subscription, refresh } = useSubscription();
  const [code, setCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copied, setCopied] = useState(false);

  const statusLabel =
    subscription?.status === 'active'
      ? 'पेड / सक्रिय'
      : subscription?.status === 'trial'
        ? 'ट्रायल (कुलूपबंद)'
        : 'मुदत संपली';

  const statusClass =
    subscription?.status === 'active'
      ? 'bg-emerald-100 text-emerald-800'
      : subscription?.status === 'trial'
        ? 'bg-sky-100 text-sky-800'
        : 'bg-amber-100 text-amber-800';

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim()) {
      toast.error('कृपया अ‍ॅक्टिव्हेशन कोड टाका');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: code.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'कोड सक्रिय करता आला नाही');
        return;
      }
      toast.success(data.message || 'सब्स्क्रिप्शन सक्रिय झाले');
      setCode('');
      await refresh();
    } catch {
      toast.error('काहीतरी चुकले. पुन्हा प्रयत्न करा.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleWhatsApp = async () => {
    const message = subscription?.whatsapp?.message || '';
    try {
      if (message) {
        await navigator.clipboard.writeText(message);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      /* ignore */
    }
    if (subscription?.whatsapp?.url) {
      window.open(subscription.whatsapp.url, '_blank', 'noopener,noreferrer');
    } else {
      toast.error('WhatsApp क्रमांक सेट नाही');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20 text-gray-500">
        सब्स्क्रिप्शन माहिती लोड होत आहे...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">सब्स्क्रिप्शन</h1>
        <p className="mt-1 text-sm text-gray-600">
          ट्रायल / सब्स्क्रिप्शन स्थिती पहा आणि अ‍ॅक्टिव्हेशन कोड वापरा
        </p>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-gray-100 p-2">
                <Shield className="h-5 w-5 text-gray-700" />
              </div>
              <div>
                <CardTitle>सद्यस्थिती</CardTitle>
                <CardDescription>
                  {subscription?.village?.villageName} ({subscription?.village?.domain})
                </CardDescription>
              </div>
            </div>
            <Badge className={statusClass}>{statusLabel}</Badge>
          </div>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border p-4">
            <p className="text-xs text-gray-500">पेड सब्स्क्रिप्शन उरलेले दिवस</p>
            <p className="mt-1 text-2xl font-semibold">{subscription?.daysRemaining ?? 0}</p>
            {!subscription?.hasPremiumAccess ? (
              <p className="mt-1 text-xs text-amber-700">ट्रायलमध्ये फक्त मुख्यपृष्ठ मोकळे</p>
            ) : null}
          </div>
          <div className="rounded-lg border p-4">
            <p className="text-xs text-gray-500">ट्रायल समाप्ती</p>
            <p className="mt-1 text-sm font-medium">{formatDate(subscription?.trialEndsAt)}</p>
          </div>
          <div className="rounded-lg border p-4 sm:col-span-2">
            <p className="text-xs text-gray-500">पेड सब्स्क्रिप्शन समाप्ती</p>
            <p className="mt-1 text-sm font-medium">
              {formatDate(subscription?.subscriptionEndsAt)}
            </p>
          </div>
        </CardContent>
      </Card>

      {!subscription?.hasPremiumAccess ? (
        <Card className="border-amber-200 bg-amber-50/40">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <CreditCard className="h-5 w-5" />
              सब्स्क्रिप्शन खरेदी करा
            </CardTitle>
            <CardDescription>
              WhatsApp वर संपर्क साधा. पेमेंट झाल्यानंतर तुम्हाला कोड मिळेल.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {subscription?.whatsapp?.message ? (
              <div className="rounded-lg border bg-white p-3 text-xs whitespace-pre-wrap text-gray-700">
                {subscription.whatsapp.message}
              </div>
            ) : null}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                className="bg-emerald-600 hover:bg-emerald-700"
                onClick={handleWhatsApp}
              >
                {copied ? <Check className="h-4 w-4" /> : <MessageCircle className="h-4 w-4" />}
                WhatsApp वर संपर्क करा
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={async () => {
                  if (!subscription?.whatsapp?.message) return;
                  await navigator.clipboard.writeText(subscription.whatsapp.message);
                  setCopied(true);
                  toast.success('संदेश कॉपी झाला');
                  setTimeout(() => setCopied(false), 2000);
                }}
              >
                <Copy className="h-4 w-4" />
                संदेश कॉपी करा
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>अ‍ॅक्टिव्हेशन कोड</CardTitle>
          <CardDescription>
            सुपर अॅडमिनकडून मिळालेला एकदाच वापरता येणारा कोड येथे टाका
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleRedeem} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="activation-code">कोड</Label>
              <Input
                id="activation-code"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="GP-XXXX-XXXX-XXXX"
                autoComplete="off"
              />
            </div>
            <Button type="submit" disabled={submitting}>
              {submitting ? 'तपासत आहे...' : 'सब्स्क्रिप्शन सक्रिय करा'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
