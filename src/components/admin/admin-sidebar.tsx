'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Settings,
  ClipboardList,
  Lock,
  CreditCard,
  BarChart3,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { isFreeAdminNavHref } from '@/lib/subscription-access';
import { useSubscription } from '@/components/providers/subscription-context';

/** GR Sections is the single content CMS; keep only tools outside GR content. */
const adminNavItems = [
  {
    href: '/admin/gr-sections',
    label: 'माहिती भरा (शासन निर्णयानुसार)',
    icon: ClipboardList,
    description: 'विभाग → उप-विभाग → फॉर्म. अद्ययावत कालावधी आणि क्रियाकलाप नोंदी',
  },
  {
    href: '/admin/campaign-form',
    label: 'अभियान फॉर्म',
    icon: BarChart3,
    description: 'अभियान फॉर्म व्यवस्थापन',
  },
  {
    href: '/admin/subscription',
    label: 'सब्स्क्रिप्शन',
    icon: CreditCard,
    description: 'ट्रायल / सब्स्क्रिप्शन स्थिती आणि अ‍ॅक्टिव्हेशन कोड',
  },
  {
    href: '/admin/settings',
    label: 'सेटिंग्स',
    icon: Settings,
    description: 'थीम, फॉन्ट आणि सामान्य सेटिंग्स',
  },
];

interface AdminSidebarProps {
  subdomain?: string;
}

export function AdminSidebar({ subdomain }: AdminSidebarProps) {
  const pathname = usePathname();
  const { subscription, openLockedModal } = useSubscription();
  const locked = Boolean(subscription && !subscription.hasPremiumAccess);

  return (
    <aside className="fixed left-0 top-16 h-[calc(100vh-4rem)] w-80 bg-white border-r border-gray-200 overflow-y-auto">
      <div className="p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">वेबसाइट व्यवस्थापन</h2>
        {locked ? (
          <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            ट्रायल/बिना-पेड — फक्त मुख्यपृष्ठ मोकळे. पूर्ण अॅक्सेससाठी सब्स्क्रिप्शन सक्रिय करा.
          </div>
        ) : null}
        <nav className="space-y-3">
          {adminNavItems.map((item) => {
            const href = subdomain
              ? `/subdomain/${subdomain}/admin${item.href.replace('/admin', '')}`
              : item.href;
            const isActive =
              pathname === href ||
              (item.href !== '/admin' && pathname.startsWith(href + '/'));
            const isLocked = locked && !isFreeAdminNavHref(item.href);

            if (isLocked) {
              return (
                <button
                  key={item.href}
                  type="button"
                  onClick={openLockedModal}
                  className={cn(
                    'w-full text-left block p-4 rounded-xl transition-all duration-200',
                    'text-gray-500 hover:bg-gray-50 border border-transparent hover:border-amber-100'
                  )}
                >
                  <div className="flex items-start space-x-3">
                    <div className="p-2 rounded-lg bg-gray-100 relative">
                      <item.icon className="h-5 w-5 opacity-60" />
                      <Lock className="h-3 w-3 absolute -right-1 -top-1 text-amber-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-sm flex items-center gap-2">
                        {item.label}
                        <Lock className="h-3.5 w-3.5 text-amber-600" />
                      </h3>
                      <p className="text-xs text-gray-500 mt-1">{item.description}</p>
                    </div>
                  </div>
                </button>
              );
            }

            return (
              <Link
                key={item.href}
                href={href}
                className={cn(
                  'block p-4 rounded-xl transition-all duration-200 hover:shadow-md',
                  isActive
                    ? 'bg-gradient-to-r from-purple-50 to-purple-100 text-purple-700 border border-purple-200 shadow-sm'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                )}
              >
                <div className="flex items-start space-x-3">
                  <div
                    className={cn(
                      'p-2 rounded-lg',
                      isActive ? 'bg-purple-100' : 'bg-gray-100'
                    )}
                  >
                    <item.icon className="h-5 w-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-medium text-sm">{item.label}</h3>
                    <p className="text-xs text-gray-500 mt-1">{item.description}</p>
                  </div>
                </div>
              </Link>
            );
          })}
        </nav>
      </div>
    </aside>
  );
}
