import { Suspense } from 'react';
import { Providers } from '@/components/providers/session-provider';
import { SuperAdminShell } from '@/components/admin/super-admin-sidebar';
import { Toaster } from 'sonner';

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Providers>
      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-500">
            Loading...
          </div>
        }
      >
        <SuperAdminShell>{children}</SuperAdminShell>
      </Suspense>
      <Toaster position="top-right" richColors />
    </Providers>
  );
}
