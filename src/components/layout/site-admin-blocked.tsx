'use client';

import { useState } from 'react';
import { Ban, Check, Copy, MessageCircle, Phone } from 'lucide-react';
import { Button } from '@/components/ui/button';

type Props = {
  villageName: string;
  reason?: string | null;
  contactPhone?: string | null;
  contactEmail?: string | null;
  whatsappUrl?: string | null;
  whatsappMessage?: string | null;
};

export function SiteAdminBlocked({
  villageName,
  reason,
  contactPhone,
  contactEmail,
  whatsappUrl,
  whatsappMessage,
}: Props) {
  const [copied, setCopied] = useState(false);

  const handleWhatsApp = async () => {
    try {
      if (whatsappMessage && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(whatsappMessage);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
      }
    } catch {
      // ignore
    }
    if (whatsappUrl) {
      window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 via-white to-amber-50 px-4 py-16">
      <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-lg">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-red-100">
          <Ban className="h-7 w-7 text-red-600" />
        </div>
        <h1 className="text-center text-2xl font-semibold text-slate-900">
          वेबसाइट ब्लॉक केली आहे
        </h1>
        <p className="mt-2 text-center text-sm text-slate-500">{villageName}</p>
        <p className="mt-4 text-center text-slate-700">
          {reason ||
            'ही वेबसाइट सुपर अॅडमिनने ब्लॉक केली आहे. अधिक माहितीसाठी कृपया संपर्क साधा.'}
        </p>
        <p className="mt-3 text-center text-sm text-slate-500">
          This site has been blocked by the MahaGP super admin. Please contact support for
          subscription / reactivation.
        </p>

        <div className="mt-6 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
          {contactPhone ? (
            <p className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-slate-500" />
              <a href={`tel:${contactPhone}`} className="hover:underline">
                {contactPhone}
              </a>
            </p>
          ) : null}
          {contactEmail ? (
            <p>
              Email:{' '}
              <a href={`mailto:${contactEmail}`} className="text-sky-700 hover:underline">
                {contactEmail}
              </a>
            </p>
          ) : null}
        </div>

        <div className="mt-6 flex flex-col gap-2">
          {whatsappUrl ? (
            <Button
              type="button"
              className="w-full bg-emerald-600 hover:bg-emerald-700"
              onClick={handleWhatsApp}
            >
              {copied ? (
                <Check className="mr-2 h-4 w-4" />
              ) : (
                <MessageCircle className="mr-2 h-4 w-4" />
              )}
              {copied ? 'Copied — opening WhatsApp…' : 'WhatsApp वर संपर्क साधा'}
            </Button>
          ) : null}
          {whatsappMessage ? (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(whatsappMessage);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                } catch {
                  // ignore
                }
              }}
            >
              <Copy className="mr-2 h-4 w-4" />
              संदेश कॉपी करा
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
