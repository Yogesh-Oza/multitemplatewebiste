'use client';

import { useState } from 'react';
import { signOut } from 'next-auth/react';
import { useRouter } from 'next/navigation';

/**
 * Shown on the admin login page when the current (shared *.mahagp.in) session
 * belongs to a different village or a super admin. Prevents the redirect loop
 * and lets the user switch to the correct village account.
 */
export function SubdomainMismatchNotice() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const handleSwitchAccount = async () => {
    setBusy(true);
    try {
      await signOut({ redirect: false });
      // Drop the error/callbackUrl params so the notice clears after sign-out
      router.replace('/admin-login');
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
      <p>
        तुम्ही सध्या दुसऱ्या गावाच्या किंवा सुपर अ‍ॅडमिन खात्याने लॉग इन आहात. या गावाचे
        प्रशासन पॅनेल वापरण्यासाठी त्या गावाच्या खात्याने लॉग इन करा.
      </p>
      <button
        type="button"
        onClick={handleSwitchAccount}
        disabled={busy}
        className="mt-2 rounded-md border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-60"
      >
        {busy ? 'लॉग आउट करत आहे...' : 'लॉग आउट करून दुसरे खाते वापरा'}
      </button>
    </div>
  );
}
