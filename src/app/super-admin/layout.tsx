import { Providers } from '@/components/providers/session-provider';
import { Toaster } from 'sonner';

export default function SuperAdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Providers>
      <div className="min-h-screen">
        {children}
        <Toaster position="top-right" richColors />
      </div>
    </Providers>
  );
}
