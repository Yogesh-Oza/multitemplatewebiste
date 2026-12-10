import { Metadata } from 'next';
import { AdminLoginForm } from '@/components/admin/admin-login-form';
import { LoginRedirect } from '@/components/admin/login-redirect';
import { SubdomainMismatchNotice } from '@/components/admin/subdomain-mismatch-notice';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { redirect } from 'next/navigation';
import { headers } from 'next/headers';
import { getSubdomainFromHostname } from '@/lib/subdomain-auth';

export const metadata: Metadata = {
  title: 'प्रशासक लॉगिन - ग्रामपंचायत',
  description: 'प्रशासक लॉगिन पृष्ठ',
  robots: {
    index: false,
    follow: false,
  },
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; callbackUrl?: string }>;
}) {
  const params = await searchParams;
  const session = await getServerSession(authOptions);

  const headersList = await headers();
  const host = headersList.get('host') || '';
  const subdomain = getSubdomainFromHostname(host) || null;

  // A shared *.mahagp.in session may belong to a different village (or a super
  // admin). Auto-redirecting such a session to /admin causes an infinite
  // redirect loop with the middleware's subdomain_mismatch check.
  const sessionSubdomain = (session?.user as any)?.subdomain as string | undefined;
  const isMismatch =
    !!session && !!subdomain && (!sessionSubdomain || sessionSubdomain !== subdomain);
  const showMismatchNotice = params?.error === 'subdomain_mismatch' || isMismatch;

  if (session && !showMismatchNotice) {
    // User is already logged in with a matching account
    redirect('/admin');
  }

  const hostname = host.split(':')[0];
  const fullDomain =
    subdomain && !hostname.startsWith(subdomain) ? `${subdomain}.${hostname}` : hostname;

  return (
    <>
      <LoginRedirect disableAutoRedirect={showMismatchNotice} />
      <div className="min-h-screen bg-gradient-to-br from-purple-50 to-blue-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full">
          <div className="bg-white rounded-2xl shadow-xl p-8">
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-gradient-to-r from-purple-600 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold text-white">ग्रा</span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900">प्रशासक लॉगिन</h1>
              <p className="text-gray-600 mt-2">ग्रामपंचायत प्रशासन पैनल</p>
              {fullDomain && (
                <div className="mt-3 text-sm text-gray-500">
                  <p>
                    <span className="font-semibold">डोमेन:</span> {fullDomain}
                  </p>
                  {subdomain && (
                    <p>
                      <span className="font-semibold">गावाचे नाव:</span> {subdomain}
                      {/* Here subdomain is the village identifier, e.g. mymanjari */}
                    </p>
                  )}
                </div>
              )}
            </div>
            
            {showMismatchNotice && <SubdomainMismatchNotice />}
            <AdminLoginForm />
          </div>
        </div>
      </div>
    </>
  );
}
