'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import type { WhatsAppInfo } from '@/components/admin/subscription-required-modal';

export type SubscriptionInfo = {
  status: 'trial' | 'active' | 'expired';
  hasPremiumAccess: boolean;
  daysRemaining: number;
  trialEndsAt: string | null;
  subscriptionEndsAt: string | null;
  whatsapp: WhatsAppInfo;
  village?: {
    id: string;
    subdomain: string;
    villageName: string;
    domain: string;
  };
};

type SubscriptionContextValue = {
  loading: boolean;
  subscription: SubscriptionInfo | null;
  refresh: () => Promise<void>;
  showLockedModal: boolean;
  openLockedModal: () => void;
  closeLockedModal: () => void;
};

const SubscriptionContext = createContext<SubscriptionContextValue>({
  loading: true,
  subscription: null,
  refresh: async () => {},
  showLockedModal: false,
  openLockedModal: () => {},
  closeLockedModal: () => {},
});

export function SubscriptionProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [subscription, setSubscription] = useState<SubscriptionInfo | null>(null);
  const [showLockedModal, setShowLockedModal] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/subscription', { cache: 'no-store' });
      if (!res.ok) {
        setSubscription(null);
        return;
      }
      const data = await res.json();
      setSubscription({
        status: data.status,
        hasPremiumAccess: Boolean(data.hasPremiumAccess),
        daysRemaining: Number(data.daysRemaining) || 0,
        trialEndsAt: data.trialEndsAt ?? null,
        subscriptionEndsAt: data.subscriptionEndsAt ?? null,
        whatsapp: data.whatsapp ?? { number: null, message: '', url: null },
        village: data.village,
      });
    } catch (error) {
      console.error('Failed to load subscription:', error);
      setSubscription(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return (
    <SubscriptionContext.Provider
      value={{
        loading,
        subscription,
        refresh,
        showLockedModal,
        openLockedModal: () => setShowLockedModal(true),
        closeLockedModal: () => setShowLockedModal(false),
      }}
    >
      {children}
    </SubscriptionContext.Provider>
  );
}

export function useSubscription() {
  return useContext(SubscriptionContext);
}
