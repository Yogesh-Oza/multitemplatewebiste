'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { isFreeAdminRoute } from '@/lib/subscription-access';
import { useSubscription } from '@/components/providers/subscription-context';
import { SubscriptionRequiredModal } from '@/components/admin/subscription-required-modal';

export function SubscriptionRouteGuard({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    loading,
    subscription,
    showLockedModal,
    openLockedModal,
    closeLockedModal,
  } = useSubscription();

  const needsPremium =
    !loading &&
    subscription &&
    !subscription.hasPremiumAccess &&
    !isFreeAdminRoute(pathname);

  useEffect(() => {
    if (needsPremium) {
      openLockedModal();
      router.replace('/admin/subscription');
    }
  }, [needsPremium, openLockedModal, router]);

  return (
    <>
      {children}
      <SubscriptionRequiredModal
        isOpen={showLockedModal || Boolean(needsPremium)}
        onClose={closeLockedModal}
        whatsapp={subscription?.whatsapp ?? null}
        status={subscription?.status}
        daysRemaining={subscription?.daysRemaining}
      />
    </>
  );
}
