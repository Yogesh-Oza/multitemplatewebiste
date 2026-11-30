'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Lock, MessageCircle, Copy, Check, X } from 'lucide-react';
import Link from 'next/link';

export type WhatsAppInfo = {
  number: string | null;
  message: string;
  url: string | null;
};

interface SubscriptionRequiredModalProps {
  isOpen: boolean;
  onClose: () => void;
  whatsapp: WhatsAppInfo | null;
  daysRemaining?: number;
  status?: string;
}

export function SubscriptionRequiredModal({
  isOpen,
  onClose,
  whatsapp,
  status,
}: SubscriptionRequiredModalProps) {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopyAndWhatsApp = async () => {
    const message = whatsapp?.message || '';
    try {
      if (message && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(message);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // ignore clipboard failures — still open WhatsApp
    }

    if (whatsapp?.url) {
      window.open(whatsapp.url, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <Card className="w-full max-w-lg shadow-xl">
        <CardHeader className="relative pb-3">
          <button
            type="button"
            onClick={onClose}
            className="absolute right-4 top-4 rounded-md p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="flex items-center gap-3">
            <div className="rounded-full bg-amber-100 p-3">
              <Lock className="h-6 w-6 text-amber-700" />
            </div>
            <div>
              <CardTitle className="text-xl">सब्स्क्रिप्शन आवश्यक</CardTitle>
              <CardDescription className="mt-1">
                हे वैशिष्ट्य वापरण्यासाठी सब्स्क्रिप्शन खरेदी करा
                {status === 'expired' ? ' (मुदत संपली आहे)' : ''}.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-gray-600">
            WhatsApp वर संपर्क साधा. तुमची गाव/डोमेन माहिती संदेशात आपोआप भरली जाईल.
            पेमेंट झाल्यानंतर तुम्हाला अ‍ॅक्टिव्हेशन कोड मिळेल — तो{' '}
            <Link href="/admin/subscription" className="font-medium text-emerald-700 underline">
              सब्स्क्रिप्शन
            </Link>{' '}
            पानावर टाका.
          </p>

          {whatsapp?.message ? (
            <div className="rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs text-gray-700 whitespace-pre-wrap max-h-40 overflow-y-auto">
              {whatsapp.message}
            </div>
          ) : null}

          <div className="flex flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              className="flex-1 bg-emerald-600 hover:bg-emerald-700"
              onClick={handleCopyAndWhatsApp}
              disabled={!whatsapp?.url}
            >
              {copied ? (
                <Check className="mr-2 h-4 w-4" />
              ) : (
                <MessageCircle className="mr-2 h-4 w-4" />
              )}
              {copied ? 'कॉपी झाले — WhatsApp उघडत आहे' : 'WhatsApp वर संपर्क करा'}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={async () => {
                if (!whatsapp?.message) return;
                try {
                  await navigator.clipboard.writeText(whatsapp.message);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                } catch {
                  /* ignore */
                }
              }}
              disabled={!whatsapp?.message}
            >
              <Copy className="mr-2 h-4 w-4" />
              संदेश कॉपी करा
            </Button>
          </div>

          {!whatsapp?.url ? (
            <p className="text-xs text-amber-700">
              WhatsApp क्रमांक अद्याप सेट नाही. कृपया सुपर अॅडमिनशी संपर्क साधा.
            </p>
          ) : null}

          <Button type="button" variant="ghost" className="w-full" asChild>
            <Link href="/admin/subscription" onClick={onClose}>
              अ‍ॅक्टिव्हेशन कोड एंटर करा
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
