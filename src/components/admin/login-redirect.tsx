'use client';

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export function LoginRedirect({ disableAutoRedirect = false }: { disableAutoRedirect?: boolean }) {
  const { data: session, status } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (status === 'loading') return; // Still loading
    if (disableAutoRedirect) return; // e.g. subdomain mismatch — show the login form instead

    if (session) {
      // User is already logged in, redirect to admin dashboard
      router.push('/admin');
    }
  }, [session, status, router, disableAutoRedirect]);

  // Don't render anything while checking authentication
  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
          <p className="text-gray-600">लोड करत आहे...</p>
        </div>
      </div>
    );
  }

  // If user is logged in, don't render the login form
  if (session) {
    return null;
  }

  return null;
}
