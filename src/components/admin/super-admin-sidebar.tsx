'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import {
  Activity,
  BarChart3,
  FileText,
  Globe,
  LayoutTemplate,
  LogOut,
  MapPin,
  Menu,
  Settings,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { signOut, useSession } from 'next-auth/react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

const navItems = [
  {
    label: 'Overview',
    href: '/super-admin',
    tab: 'overview',
    icon: BarChart3,
  },
  {
    label: 'Users',
    href: '/super-admin?tab=users',
    tab: 'users',
    icon: Users,
  },
  {
    label: 'Subdomains',
    href: '/super-admin?tab=subdomains',
    tab: 'subdomains',
    icon: Globe,
  },
  {
    label: 'Locations',
    href: '/super-admin/locations',
    icon: MapPin,
  },
  {
    label: 'Default Village Data',
    href: '/super-admin/default-village-content',
    icon: LayoutTemplate,
  },
  {
    label: 'Campaign Forms',
    href: '/super-admin/campaign-forms',
    icon: FileText,
  },
  {
    label: 'Activity Logs',
    href: '/super-admin/activity-logs',
    icon: Activity,
  },
  {
    label: 'Platform Settings',
    href: '/super-admin/settings',
    icon: Settings,
  },
];

function isActive(
  pathname: string,
  searchParams: URLSearchParams,
  item: (typeof navItems)[number]
) {
  if (item.href.startsWith('/super-admin/')) {
    return pathname === item.href || pathname.startsWith(item.href + '/');
  }
  // Main dashboard tabs
  if (pathname !== '/super-admin') return false;
  const tab = searchParams.get('tab') || 'overview';
  return tab === (item.tab || 'overview');
}

export function SuperAdminSidebar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { data: session } = useSession();
  const [mobileOpen, setMobileOpen] = useState(false);
  const role = (session?.user as any)?.role as string | undefined;
  const isActivityViewer = role === 'activity_viewer';

  const visibleNavItems = useMemo(() => {
    if (isActivityViewer) {
      return navItems.filter((item) => item.href === '/super-admin/activity-logs');
    }
    return navItems;
  }, [isActivityViewer]);

  const Nav = (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-800 px-5 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <Shield className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white">MahaGP Admin</p>
            <p className="text-xs text-slate-400">
              {isActivityViewer ? 'Activity Viewer' : 'Super Admin Panel'}
            </p>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          Management
        </p>
        {visibleNavItems.map((item) => {
          const active = isActive(pathname, searchParams, item);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors',
                active
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-2 border-t border-slate-800 p-3">
        <Link
          href="/"
          className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          Back to site
        </Link>
        <button
          type="button"
          onClick={() => signOut({ callbackUrl: '/super-admin-login' })}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-slate-300 hover:bg-slate-800 hover:text-white"
        >
          <LogOut className="h-4 w-4" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <>
      <div className="fixed left-0 right-0 top-0 z-40 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4 lg:hidden">
        <div className="flex items-center gap-2">
          <Shield className="h-5 w-5 text-emerald-700" />
          <span className="font-semibold text-slate-900">Super Admin</span>
        </div>
        <Button
          type="button"
          variant="outline"
          size="icon"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </Button>
      </div>

      {mobileOpen ? (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setMobileOpen(false)}
        />
      ) : null}

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 w-64 bg-slate-950 text-white transition-transform lg:translate-x-0',
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {Nav}
      </aside>
    </>
  );
}

export function SuperAdminShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <SuperAdminSidebar />
      <div className="lg:pl-64">
        <main className="min-h-screen px-4 pb-10 pt-16 lg:px-8 lg:pt-8">{children}</main>
      </div>
    </div>
  );
}
