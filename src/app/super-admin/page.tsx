'use client';

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { InfiniteSelect } from '@/components/ui/infinite-select';
import { 
  Users, 
  Globe, 
  Activity,
  Shield,
  Eye,
  Edit,
  Trash2,
  Plus,
  Search,
  X,
  KeyRound,
  Ban,
  Unlock,
  CreditCard,
  Clock,
  ShieldOff,
  ShieldCheck,
  IndianRupee,
  CalendarDays,
  ChevronDown,
  Check,
} from 'lucide-react';
import { toast } from 'sonner';
import UserManagementModal from '@/components/admin/user-management-modal';
import SubdomainManagementModal from '@/components/admin/subdomain-management-modal';
import SubdomainRegisterModal from '@/components/admin/subdomain-register-modal';
import ConfirmationModal from '@/components/admin/confirmation-modal';
import ActivationCodeModal from '@/components/admin/activation-code-modal';
import { SuperAdminPagination } from '@/components/admin/super-admin-pagination';
import {
  DonutChart,
  GroupedVerticalBarChart,
  VerticalBarChart,
  formatInr,
} from '@/components/admin/super-admin-charts';
import {
  SAEmptyRow,
  SAFilters,
  SAPageHeader,
  SATable,
  SATableWrap,
  SATd,
  SATh,
  SAThead,
  SATr,
} from '@/components/admin/super-admin-ui';
import { useVillageData } from '@/hooks/useVillageData';
import { getSubscriptionStatus } from '@/lib/subscription-access';
import {
  OVERVIEW_RANGE_OPTIONS,
  normalizeOverviewRange,
  type OverviewRangeKey,
} from '@/lib/overview-range';

const PAGE_SIZE = 20;

type OverviewPayload = {
  stats: {
    totalUsers: number;
    superAdmins: number;
    totalSubdomains: number;
    activeSubdomains: number;
    otpBypassCount?: number;
    totalRevenue?: number;
    usedRevenue?: number;
    paymentTransactions?: number;
  };
  subscriptionMix?: {
    trial: number;
    active: number;
    expired: number;
    blocked: number;
  };
  revenueByPaymentMode?: Array<{
    mode: string;
    label: string;
    amount: number;
  }>;
  revenueByDistrictTop?: Array<{
    district: string;
    amount: number;
  }>;
  revenueBySubDistrictTop?: Array<{
    subDistrict: string;
    amount: number;
  }>;
  monthlyRevenue?: Array<{
    month: string;
    amount: number;
  }>;
  monthlyRevenueBySubDistrict?: Array<{
    month: string;
    series: Array<{ key: string; label: string; amount: number }>;
  }>;
  monthlySubscription?: Array<{
    month: string;
    series: Array<{ key: string; label: string; amount: number }>;
  }>;
  monthlySiteStatus?: Array<{
    month: string;
    series: Array<{ key: string; label: string; amount: number }>;
  }>;
  range?: string;
  bucket?: string;
  recentUsers: Array<{
    id: string;
    username: string;
    email: string;
    role: string;
    createdAt: string;
  }>;
  recentSubdomains: Array<{
    id: string;
    subdomain: string;
    villageName: string;
    status: string;
    createdAt: string;
  }>;
};

interface AdminUser {
  id: string;
  username: string;
  email: string;
  role: string;
  isActive: boolean;
  subdomainId?: string;
  districtId?: string | null;
  districtName?: string | null;
  subDistrictId?: string | null;
  subDistrictName?: string | null;
  subdomain?: {
    subdomain: string;
    villageName: string;
    status: string;
  };
  createdAt: string;
}

interface Subdomain {
  id: string;
  subdomain: string;
  villageName: string;
  villageNameEn: string;
  /** Official village selected from master list at registration */
  villageNameLocal?: string | null;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  adminUsername: string;
  status: string;
  isActive: boolean;
  districtName?: string | null;
  subDistrictName?: string | null;
  trialEndsAt?: string | null;
  subscriptionEndsAt?: string | null;
  adminBlockedAt?: string | null;
  adminBlockReason?: string | null;
  otpBypassEnabled?: boolean;
  createdAt: string;
}

export default function SuperAdminPage() {
  const sessionResult = useSession();
  const session = sessionResult?.data;
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = (searchParams.get('tab') || 'overview') as
    | 'overview'
    | 'users'
    | 'subdomains'
    | 'campaign-forms';

  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [subdomains, setSubdomains] = useState<Subdomain[]>([]);
  const [overview, setOverview] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [overviewLoaded, setOverviewLoaded] = useState(false);
  const [overviewRange, setOverviewRange] = useState<OverviewRangeKey>(() =>
    normalizeOverviewRange(searchParams.get('range'))
  );
  const [customFrom, setCustomFrom] = useState(
    () => searchParams.get('from') || ''
  );
  const [customTo, setCustomTo] = useState(() => searchParams.get('to') || '');
  const [timePeriodOpen, setTimePeriodOpen] = useState(false);
  const timePeriodRef = useRef<HTMLDivElement>(null);

  const overviewRangeLabel =
    OVERVIEW_RANGE_OPTIONS.find((o) => o.key === overviewRange)?.label ||
    'This Month';
  const [usersLoaded, setUsersLoaded] = useState(false);
  const [subdomainsLoaded, setSubdomainsLoaded] = useState(false);
  const [userPage, setUserPage] = useState(1);
  const [subdomainPage, setSubdomainPage] = useState(() => {
    const page = parseInt(searchParams.get('page') || '1', 10);
    return Number.isFinite(page) && page > 0 ? page : 1;
  });
  const [selectedSubdomainIds, setSelectedSubdomainIds] = useState<Set<string>>(new Set());
  const [subdomainTotal, setSubdomainTotal] = useState(0);
  const [matchingSubdomainIds, setMatchingSubdomainIds] = useState<string[]>([]);
  // Full subdomain list for the admin-user modal dropdown (loaded on demand)
  const [subdomainOptions, setSubdomainOptions] = useState<Subdomain[]>([]);
  const [subdomainOptionsLoaded, setSubdomainOptionsLoaded] = useState(false);
  const [bulkBusy, setBulkBusy] = useState(false);
  
  // Check if current user can delete (only full super_admin)
  const currentUserRole = (session?.user as any)?.role;
  const canDelete = currentUserRole === 'super_admin';

  // Modal states
  const [userModal, setUserModal] = useState<{
    isOpen: boolean;
    mode: 'view' | 'edit' | 'add';
    user: AdminUser | null;
  }>({
    isOpen: false,
    mode: 'view',
    user: null
  });
  
  const [subdomainModal, setSubdomainModal] = useState<{
    isOpen: boolean;
    mode: 'view' | 'edit' | 'add';
    subdomain: Subdomain | null;
  }>({
    isOpen: false,
    mode: 'view',
    subdomain: null
  });
  
  const [subdomainRegisterModal, setSubdomainRegisterModal] = useState(false);
  const [activationModal, setActivationModal] = useState<{
    isOpen: boolean;
    subdomain: Subdomain | null;
  }>({
    isOpen: false,
    subdomain: null,
  });
  
  // Confirmation modal states
  const [confirmationModal, setConfirmationModal] = useState<{
    isOpen: boolean;
    type: 'user' | 'subdomain';
    title: string;
    description: string;
    itemName: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    type: 'user',
    title: '',
    description: '',
    itemName: '',
    onConfirm: () => {}
  });
  
  // Search and filter states (subdomain filters hydrate from URL)
  const [userSearchTerm, setUserSearchTerm] = useState('');
  const [subdomainSearchTerm, setSubdomainSearchTerm] = useState(
    () => searchParams.get('q') || ''
  );
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [subdomainStatusFilter, setSubdomainStatusFilter] = useState(
    () => searchParams.get('status') || 'all'
  );
  const [subscriptionFilter, setSubscriptionFilter] = useState(
    () => searchParams.get('subscription') || 'all'
  );
  const [otpBypassFilter, setOtpBypassFilter] = useState(
    () => searchParams.get('otpBypass') || 'all'
  );
  // Additional filters for subdomains (API-driven)
  const [selectedDistrictId, setSelectedDistrictId] = useState(
    () => searchParams.get('district') || ''
  );
  const [selectedSubDistrictId, setSelectedSubDistrictId] = useState(
    () => searchParams.get('taluka') || ''
  );
  const [selectedVillageId, setSelectedVillageId] = useState(
    () => searchParams.get('village') || ''
  );
  // Sorting
  const [subdomainSortKey, setSubdomainSortKey] = useState<
    'createdAt' | 'villageName' | 'subdomain' | 'status'
  >(() => {
    const sort = searchParams.get('sort');
    if (sort === 'villageName' || sort === 'subdomain' || sort === 'status' || sort === 'createdAt') {
      return sort;
    }
    return 'createdAt';
  });
  const [subdomainSortDir, setSubdomainSortDir] = useState<'asc' | 'desc'>(() =>
    searchParams.get('dir') === 'asc' ? 'asc' : 'desc'
  );
  // Village data for filters (same sources as registration page)
  const {
    districts,
    subDistricts,
    villages,
    loading: villageLoading,
    pagination,
    fetchDistricts,
    fetchSubDistricts,
    fetchVillages,
    clearSubDistricts,
    clearVillages
  } = useVillageData();

  // Infinite select helpers and search terms
  const [districtSearchTerm, setDistrictSearchTerm] = useState('');
  const [subDistrictSearchTerm, setSubDistrictSearchTerm] = useState('');
  const [villageSearchTerm, setVillageSearchTerm] = useState('');
  const locationFiltersHydratedRef = useRef(false);
  const skipNextUrlSyncRef = useRef(false);
  const subdomainPageResetInitRef = useRef(false);

  const buildFilterParams = useCallback(
    (overrides?: {
      q?: string;
      status?: string;
      subscription?: string;
      otpBypass?: string;
      district?: string;
      taluka?: string;
      village?: string;
      range?: string;
      from?: string;
      to?: string;
      sort?: string;
      dir?: string;
      page?: number;
    }) => {
      const q = overrides?.q ?? subdomainSearchTerm;
      const status = overrides?.status ?? subdomainStatusFilter;
      const subscription = overrides?.subscription ?? subscriptionFilter;
      const otpBypass = overrides?.otpBypass ?? otpBypassFilter;
      const district = overrides?.district ?? selectedDistrictId;
      const taluka = overrides?.taluka ?? selectedSubDistrictId;
      const village = overrides?.village ?? selectedVillageId;
      const range = overrides?.range ?? overviewRange;
      const from = overrides?.from ?? customFrom;
      const to = overrides?.to ?? customTo;
      const sort = overrides?.sort ?? subdomainSortKey;
      const dir = overrides?.dir ?? subdomainSortDir;
      const page = overrides?.page ?? subdomainPage;

      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (status && status !== 'all') params.set('status', status);
      if (subscription && subscription !== 'all') params.set('subscription', subscription);
      if (otpBypass && otpBypass !== 'all') params.set('otpBypass', otpBypass);
      if (district) params.set('district', district);
      if (taluka) params.set('taluka', taluka);
      if (village) params.set('village', village);
      if (range && range !== 'thisMonth') params.set('range', range);
      if (range === 'custom' && from) params.set('from', from);
      if (range === 'custom' && to) params.set('to', to);
      if (sort && sort !== 'createdAt') params.set('sort', sort);
      if (dir && dir !== 'desc') params.set('dir', dir);
      if (page > 1) params.set('page', String(page));
      return params;
    },
    [
      subdomainSearchTerm,
      subdomainStatusFilter,
      subscriptionFilter,
      otpBypassFilter,
      selectedDistrictId,
      selectedSubDistrictId,
      selectedVillageId,
      overviewRange,
      customFrom,
      customTo,
      subdomainSortKey,
      subdomainSortDir,
      subdomainPage,
    ]
  );

  const buildSubdomainsHref = useCallback(
    (overrides?: Parameters<typeof buildFilterParams>[0]) => {
      const params = buildFilterParams(overrides);
      params.set('tab', 'subdomains');
      return `/super-admin?${params.toString()}`;
    },
    [buildFilterParams]
  );

  const buildOverviewHref = useCallback(
    (overrides?: Parameters<typeof buildFilterParams>[0]) => {
      const params = buildFilterParams({ ...overrides, page: 1 });
      params.delete('sort');
      params.delete('dir');
      params.delete('page');
      const qs = params.toString();
      return qs ? `/super-admin?${qs}` : '/super-admin';
    },
    [buildFilterParams]
  );

  const setTab = (tab: 'overview' | 'users' | 'subdomains') => {
    if (tab === 'overview') router.push(buildOverviewHref());
    else if (tab === 'users') router.push('/super-admin?tab=users');
    else router.push(buildSubdomainsHref({ page: subdomainPage }));
  };

  /** Navigate to Subdomains with current filters + click overrides (charts/KPI). */
  const openFilteredSubdomains = (overrides?: {
    q?: string;
    status?: string;
    subscription?: string;
    otpBypass?: string;
    district?: string;
    taluka?: string;
    village?: string;
    range?: string;
    from?: string;
    to?: string;
  }) => {
    if (overrides?.q !== undefined) setSubdomainSearchTerm(overrides.q);
    if (overrides?.status !== undefined) setSubdomainStatusFilter(overrides.status);
    if (overrides?.subscription !== undefined) {
      setSubscriptionFilter(overrides.subscription);
    }
    if (overrides?.otpBypass !== undefined) setOtpBypassFilter(overrides.otpBypass);
    if (overrides?.district !== undefined) setSelectedDistrictId(overrides.district);
    if (overrides?.taluka !== undefined) setSelectedSubDistrictId(overrides.taluka);
    if (overrides?.village !== undefined) setSelectedVillageId(overrides.village);
    if (overrides?.range !== undefined) {
      setOverviewRange(normalizeOverviewRange(overrides.range));
    }
    if (overrides?.from !== undefined) setCustomFrom(overrides.from);
    if (overrides?.to !== undefined) setCustomTo(overrides.to);
    setSubdomainPage(1);
    skipNextUrlSyncRef.current = true;
    router.push(buildSubdomainsHref({ ...overrides, page: 1 }));
  };

  const resetSharedFilters = () => {
    setSubdomainStatusFilter('all');
    setSubscriptionFilter('all');
    setOtpBypassFilter('all');
    setSelectedDistrictId('');
    setSelectedSubDistrictId('');
    setSelectedVillageId('');
    clearSubDistricts();
    clearVillages();
    setSubdomainSearchTerm('');
    setOverviewRange('thisMonth');
    setCustomFrom('');
    setCustomTo('');
    setSubdomainSortKey('createdAt');
    setSubdomainSortDir('desc');
    setSubdomainPage(1);
  };

  // Keep filters in the URL (overview + subdomains)
  useEffect(() => {
    if (activeTab !== 'subdomains' && activeTab !== 'overview') return;
    if (skipNextUrlSyncRef.current) {
      skipNextUrlSyncRef.current = false;
      return;
    }
    const nextHref =
      activeTab === 'overview' ? buildOverviewHref() : buildSubdomainsHref();
    const currentHref = `/super-admin${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
    if (currentHref !== nextHref) {
      router.replace(nextHref, { scroll: false });
    }
  }, [activeTab, buildOverviewHref, buildSubdomainsHref, router, searchParams]);

  // Restore district → taluka → village option lists from URL ids
  useEffect(() => {
    if (
      (activeTab !== 'subdomains' && activeTab !== 'overview') ||
      locationFiltersHydratedRef.current
    ) {
      return;
    }
    locationFiltersHydratedRef.current = true;
    const districtId = selectedDistrictId;
    const talukaId = selectedSubDistrictId;
    if (!districtId) return;
    void (async () => {
      await fetchSubDistricts(districtId);
      if (talukaId) {
        await fetchVillages(talukaId);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const handleDistrictLoadMore = async () => {
    const nextPage = (pagination?.districts?.page || 1) + 1;
    if (pagination?.districts?.hasMore) {
      await fetchDistricts(nextPage, true, districtSearchTerm);
    }
  };

  const handleSubDistrictLoadMore = async () => {
    if (!selectedDistrictId) return;
    const nextPage = (pagination?.subDistricts?.page || 1) + 1;
    if (pagination?.subDistricts?.hasMore) {
      await fetchSubDistricts(selectedDistrictId, nextPage, true);
    }
  };

  const handleVillageLoadMore = async () => {
    if (!selectedSubDistrictId) return;
    const nextPage = (pagination?.villages?.page || 1) + 1;
    if (pagination?.villages?.hasMore) {
      await fetchVillages(selectedSubDistrictId, villageSearchTerm, nextPage, true);
    }
  };


  const loadOverview = async (range = overviewRange) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set('range', range);
      if (range === 'custom') {
        if (customFrom) params.set('from', customFrom);
        if (customTo) params.set('to', customTo);
      }
      if (subdomainSearchTerm.trim()) params.set('q', subdomainSearchTerm.trim());
      if (subdomainStatusFilter !== 'all') params.set('status', subdomainStatusFilter);
      if (subscriptionFilter !== 'all') params.set('subscription', subscriptionFilter);
      if (otpBypassFilter !== 'all') params.set('otpBypass', otpBypassFilter);

      const districtName =
        districts.find((d) => d.id === selectedDistrictId)?.name || '';
      const talukaName =
        subDistricts.find((sd) => sd.id === selectedSubDistrictId)?.name || '';
      const villageName =
        villages.find((v) => v.id === selectedVillageId)?.name || '';
      if (districtName) params.set('districtName', districtName);
      if (talukaName) params.set('talukaName', talukaName);
      if (villageName) params.set('villageName', villageName);

      const res = await fetch(`/api/super-admin/overview?${params.toString()}`, {
        cache: 'no-store',
      });
      if (res.ok) {
        setOverview(await res.json());
        setOverviewLoaded(true);
      }
    } catch (error) {
      console.error('Error fetching overview:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!timePeriodOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (
        timePeriodRef.current &&
        !timePeriodRef.current.contains(e.target as Node)
      ) {
        setTimePeriodOpen(false);
      }
    };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [timePeriodOpen]);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/super-admin/users', { cache: 'no-store' });
      if (res.ok) {
        setAdminUsers(await res.json());
        setUsersLoaded(true);
      }
    } catch (error) {
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadSubdomains = async (opts?: { silent?: boolean }) => {
    const showSpinner = !opts?.silent && !subdomainsLoaded;
    if (showSpinner) setLoading(true);
    try {
      const params = buildFilterParams();
      params.set('page', String(subdomainPage));
      params.set('limit', String(PAGE_SIZE));
      params.set('sort', subdomainSortKey);
      params.set('dir', subdomainSortDir);
      params.set('range', overviewRange);
      if (overviewRange === 'custom') {
        if (customFrom) params.set('from', customFrom);
        if (customTo) params.set('to', customTo);
      }

      const districtName =
        districts.find((d) => d.id === selectedDistrictId)?.name || '';
      const talukaName =
        subDistricts.find((sd) => sd.id === selectedSubDistrictId)?.name || '';
      const villageName =
        villages.find((v) => v.id === selectedVillageId)?.name || '';
      if (districtName) params.set('districtName', districtName);
      if (talukaName) params.set('talukaName', talukaName);
      if (villageName) params.set('villageName', villageName);

      const res = await fetch(`/api/super-admin/subdomains?${params.toString()}`, {
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        setSubdomains(data.subdomains);
        setSubdomainTotal(data.pagination?.total ?? 0);
        setMatchingSubdomainIds(data.matchingIds ?? []);
        setSubdomainsLoaded(true);
      }
    } catch (error) {
      console.error('Error fetching subdomains:', error);
    } finally {
      if (showSpinner) setLoading(false);
    }
  };

  // Full list (unpaginated) for the admin-user modal's subdomain dropdown
  const loadSubdomainOptions = async () => {
    try {
      const res = await fetch('/api/super-admin/subdomains', { cache: 'no-store' });
      if (res.ok) {
        setSubdomainOptions(await res.json());
        setSubdomainOptionsLoaded(true);
      }
    } catch (error) {
      console.error('Error fetching subdomain options:', error);
    }
  };

  const refreshLists = async () => {
    if (activeTab === 'overview') {
      await loadOverview();
      return;
    }
    if (activeTab === 'users') {
      await loadUsers();
      return;
    }
    if (activeTab === 'subdomains') {
      await loadSubdomains();
    }
  };

  useEffect(() => {
    if (activeTab === 'users') {
      if (!usersLoaded) loadUsers();
      else setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const overviewDistrictName =
    districts.find((d) => d.id === selectedDistrictId)?.name || '';
  const overviewTalukaName =
    subDistricts.find((sd) => sd.id === selectedSubDistrictId)?.name || '';
  const overviewVillageName =
    villages.find((v) => v.id === selectedVillageId)?.name || '';

  // Reload overview whenever date / shared filters change
  useEffect(() => {
    if (activeTab !== 'overview') return;
    // Wait until location names resolve when IDs are selected
    if (selectedDistrictId && !overviewDistrictName) return;
    if (selectedSubDistrictId && !overviewTalukaName) return;
    if (selectedVillageId && !overviewVillageName) return;

    const timer = setTimeout(() => {
      void loadOverview(overviewRange);
    }, subdomainSearchTerm.trim() ? 350 : 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeTab,
    overviewRange,
    customFrom,
    customTo,
    subdomainSearchTerm,
    subdomainStatusFilter,
    subscriptionFilter,
    otpBypassFilter,
    selectedDistrictId,
    selectedSubDistrictId,
    selectedVillageId,
    overviewDistrictName,
    overviewTalukaName,
    overviewVillageName,
  ]);

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'super_admin': return 'bg-purple-500';
      case 'super_admin_viewer': return 'bg-purple-400';
      case 'activity_viewer': return 'bg-amber-500';
      case 'admin': return 'bg-blue-500';
      case 'editor': return 'bg-green-500';
      default: return 'bg-gray-500';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'bg-green-500';
      case 'inactive': return 'bg-red-500';
      case 'pending': return 'bg-yellow-500';
      default: return 'bg-gray-500';
    }
  };

  const getSubscriptionBadge = (subdomain: Subdomain) => {
    const status = getSubscriptionStatus({
      trialEndsAt: subdomain.trialEndsAt,
      subscriptionEndsAt: subdomain.subscriptionEndsAt,
      adminBlockedAt: subdomain.adminBlockedAt,
    });
    if (status === 'blocked') {
      return { label: 'Blocked by SA', className: 'bg-red-100 text-red-800' };
    }
    if (status === 'active') {
      return { label: 'Paid (unlocked)', className: 'bg-emerald-100 text-emerald-800' };
    }
    if (status === 'trial') {
      return { label: 'Trial (locked)', className: 'bg-sky-100 text-sky-800' };
    }
    return { label: 'Expired (locked)', className: 'bg-amber-100 text-amber-800' };
  };

  // Filter functions
  const filteredUsers = adminUsers.filter(user => {
    const matchesSearch = user.username.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
                         user.email.toLowerCase().includes(userSearchTerm.toLowerCase());
    const matchesRole = userRoleFilter === 'all' || user.role === userRoleFilter;
    return matchesSearch && matchesRole;
  });

  // Helper: resolve selected names for matching against subdomain records
  const selectedDistrictName = districts.find(d => d.id === selectedDistrictId)?.name || '';
  const selectedSubDistrictName = subDistricts.find(sd => sd.id === selectedSubDistrictId)?.name || '';
  const selectedVillageName = villages.find(v => v.id === selectedVillageId)?.name || '';

  // Fetch the current page of subdomains from the API whenever filters,
  // sorting, or page change (server-side pagination).
  useEffect(() => {
    if (activeTab !== 'subdomains') return;
    // Wait until location names resolve when IDs are selected
    if (selectedDistrictId && !selectedDistrictName) return;
    if (selectedSubDistrictId && !selectedSubDistrictName) return;
    if (selectedVillageId && !selectedVillageName) return;

    const timer = setTimeout(() => {
      void loadSubdomains({ silent: subdomainsLoaded });
    }, subdomainSearchTerm.trim() ? 350 : 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    activeTab,
    subdomainSearchTerm,
    subdomainStatusFilter,
    subscriptionFilter,
    otpBypassFilter,
    selectedDistrictId,
    selectedSubDistrictId,
    selectedVillageId,
    selectedDistrictName,
    selectedSubDistrictName,
    selectedVillageName,
    overviewRange,
    customFrom,
    customTo,
    subdomainSortKey,
    subdomainSortDir,
    subdomainPage,
  ]);

  useEffect(() => {
    setUserPage(1);
  }, [userSearchTerm, userRoleFilter]);

  useEffect(() => {
    // Skip the initial mount so a page hydrated from the URL is preserved
    if (!subdomainPageResetInitRef.current) {
      subdomainPageResetInitRef.current = true;
      return;
    }
    setSubdomainPage(1);
  }, [
    subdomainSearchTerm,
    subdomainStatusFilter,
    subscriptionFilter,
    otpBypassFilter,
    selectedDistrictId,
    selectedSubDistrictId,
    selectedVillageId,
    overviewRange,
    customFrom,
    customTo,
    subdomainSortKey,
    subdomainSortDir,
  ]);

  const pagedUsers = useMemo(() => {
    const start = (userPage - 1) * PAGE_SIZE;
    return filteredUsers.slice(start, start + PAGE_SIZE);
  }, [filteredUsers, userPage]);

  // Modal handlers
  const openUserModal = (mode: 'view' | 'edit' | 'add', user: AdminUser | null = null) => {
    if (!subdomainOptionsLoaded) {
      void loadSubdomainOptions();
    }
    setUserModal({ isOpen: true, mode, user });
  };

  const closeUserModal = () => {
    setUserModal({ isOpen: false, mode: 'view', user: null });
  };

  const openSubdomainModal = (mode: 'view' | 'edit' | 'add', subdomain: Subdomain | null = null) => {
    setSubdomainModal({ isOpen: true, mode, subdomain });
  };

  const closeSubdomainModal = () => {
    setSubdomainModal({ isOpen: false, mode: 'view', subdomain: null });
  };

  const handleUserUpdated = () => {
    setOverviewLoaded(false);
    setUsersLoaded(false);
    refreshLists();
  };

  const handleSubdomainUpdated = () => {
    setOverviewLoaded(false);
    setSubdomainsLoaded(false);
    setSelectedSubdomainIds(new Set());
    if (subdomainOptionsLoaded) {
      void loadSubdomainOptions();
    }
    refreshLists();
  };

  const toggleSubdomainSelected = (id: string) => {
    setSelectedSubdomainIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleSelectAllFiltered = () => {
    const allIds = matchingSubdomainIds;
    const allSelected = allIds.length > 0 && allIds.every((id) => selectedSubdomainIds.has(id));
    if (allSelected) {
      setSelectedSubdomainIds(new Set());
      return;
    }
    setSelectedSubdomainIds(new Set(allIds));
  };

  const toggleSelectPage = () => {
    const pageIds = subdomains.map((s) => s.id);
    const allPageSelected =
      pageIds.length > 0 && pageIds.every((id) => selectedSubdomainIds.has(id));
    setSelectedSubdomainIds((prev) => {
      const next = new Set(prev);
      if (allPageSelected) {
        pageIds.forEach((id) => next.delete(id));
      } else {
        pageIds.forEach((id) => next.add(id));
      }
      return next;
    });
  };

  const runBulkSubscriptionAction = async (
    action: 'paid' | 'trial' | 'block' | 'unblock' | 'bypass-otp' | 'clear-otp-bypass'
  ) => {
    if (!canDelete) {
      toast.error('Only full super_admin can change subscription status');
      return;
    }
    const ids = Array.from(selectedSubdomainIds);
    if (!ids.length) {
      toast.error('Select at least one subdomain');
      return;
    }

    const labels = {
      paid: `Mark ${ids.length} site(s) as Paid (unlocked)?`,
      trial: `Reset ${ids.length} site(s) to Trial (locked)?`,
      block: `Block ${ids.length} site(s)? Their public website will show a blocked page.`,
      unblock: `Unblock ${ids.length} site(s)?`,
      'bypass-otp': `Bypass OTP for ${ids.length} site(s)? Profile/domain updates will skip email OTP.`,
      'clear-otp-bypass': `Clear OTP bypass for ${ids.length} site(s)? Updates will require OTP again.`,
    };
    if (!confirm(labels[action])) return;

    setBulkBusy(true);
    try {
      const res = await fetch('/api/super-admin/subdomains/bulk-subscription', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids, action }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Bulk update failed');
        return;
      }
      toast.success(`Updated ${data.updated} subdomain(s)`);
      handleSubdomainUpdated();
    } catch {
      toast.error('Bulk update failed');
    } finally {
      setBulkBusy(false);
    }
  };

  // Delete confirmation handlers
  const handleDeleteUser = (user: AdminUser) => {
    setConfirmationModal({
      isOpen: true,
      type: 'user',
      title: 'Delete User',
      description: 'This will permanently delete the user and all associated data.',
      itemName: `${user.username} (${user.email})`,
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/super-admin/users/${user.id}`, {
            method: 'DELETE',
          });

          if (!response.ok) {
            const errorData = await response.json();
            alert(`Error: ${errorData.error || 'Failed to delete user'}`);
            return;
          }

          setOverviewLoaded(false);
          setUsersLoaded(false);
          await refreshLists();
          setConfirmationModal(prev => ({ ...prev, isOpen: false }));
        } catch (error) {
          alert('An error occurred while deleting the user');
        }
      }
    });
  };

  const handleDeleteSubdomain = (subdomain: Subdomain) => {
    setConfirmationModal({
      isOpen: true,
      type: 'subdomain',
      title: 'Delete Subdomain',
      description: 'This will permanently delete the subdomain and ALL associated data.',
      itemName: `${subdomain.subdomain}.mahagp.in`,
      onConfirm: async () => {
        try {
          const response = await fetch(`/api/super-admin/subdomains/${subdomain.id}`, {
            method: 'DELETE',
          });

          if (!response.ok) {
            const errorData = await response.json();
            alert(`Error: ${errorData.error || 'Failed to delete subdomain'}`);
            return;
          }

          setOverviewLoaded(false);
          setSubdomainsLoaded(false);
          await refreshLists();
          setConfirmationModal(prev => ({ ...prev, isOpen: false }));
        } catch (error) {
          alert('An error occurred while deleting the subdomain');
        }
      }
    });
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-emerald-600 border-t-transparent" />
          <p className="mt-4 text-slate-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  const stats = overview?.stats;

  return (
    <div className="w-full space-y-6">
        <SAPageHeader
          title={
            activeTab === 'users'
              ? 'Users'
              : activeTab === 'subdomains'
                ? 'Subdomains'
                : 'Overview'
          }
          description={
            activeTab === 'users'
              ? `${filteredUsers.length} users matching filters`
              : activeTab === 'subdomains'
                ? `${subdomainTotal} subdomains matching filters`
                : 'Platform + revenue overview (click charts to open filtered subdomains)'
          }
          actions={
            activeTab === 'subdomains' ? (
              <Button
                onClick={() => setSubdomainRegisterModal(true)}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                <Plus className="mr-2 h-4 w-4" />
                Add Subdomain
              </Button>
            ) : null
          }
        />

        {/* Overview Tab */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <SAFilters>
              <div className="flex flex-col gap-3">
                <div className="relative w-full">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    placeholder="Search subdomains by village name or contact..."
                    value={subdomainSearchTerm}
                    onChange={(e) => setSubdomainSearchTerm(e.target.value)}
                    className="h-10 pl-10"
                  />
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
                  <div className="relative w-full" ref={timePeriodRef}>
                    <button
                      type="button"
                      onClick={() => setTimePeriodOpen((o) => !o)}
                      className="flex h-10 w-full items-center justify-between gap-2 rounded-md border border-violet-200 bg-violet-50/70 px-3 text-left text-sm transition hover:bg-violet-50"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <CalendarDays className="h-4 w-4 shrink-0 text-violet-600" />
                        <span className="min-w-0 truncate">
                          <span className="block text-[10px] font-medium leading-none text-violet-600">
                            Time Period
                          </span>
                          <span className="block truncate font-medium text-slate-900">
                            {overviewRangeLabel}
                          </span>
                        </span>
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-400 transition ${
                          timePeriodOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {timePeriodOpen ? (
                      <div className="absolute left-0 right-0 z-30 mt-1 overflow-hidden rounded-md border border-slate-200 bg-white py-1 shadow-lg">
                        {OVERVIEW_RANGE_OPTIONS.map((opt) => {
                          const selected = overviewRange === opt.key;
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => {
                                setOverviewRange(opt.key);
                                setTimePeriodOpen(false);
                              }}
                              className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-50 ${
                                selected
                                  ? 'bg-violet-50 font-medium text-slate-900'
                                  : 'text-slate-700'
                              }`}
                            >
                              <span>{opt.label}</span>
                              {selected ? (
                                <Check className="h-4 w-4 text-violet-600" />
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                  <select
                    value={subdomainStatusFilter}
                    onChange={(e) => setSubdomainStatusFilter(e.target.value)}
                    className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="pending">Pending</option>
                    <option value="suspended">Suspended</option>
                  </select>
                  <select
                    value={subscriptionFilter}
                    onChange={(e) => setSubscriptionFilter(e.target.value)}
                    className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="all">All Subscription</option>
                    <option value="trial">Trial</option>
                    <option value="active">Paid</option>
                    <option value="expired">Expired</option>
                    <option value="blocked">Blocked</option>
                  </select>
                  <select
                    value={otpBypassFilter}
                    onChange={(e) => setOtpBypassFilter(e.target.value)}
                    className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="all">All OTP Bypass</option>
                    <option value="enabled">OTP Bypass On</option>
                    <option value="disabled">OTP Bypass Off</option>
                  </select>
                  <InfiniteSelect
                    options={districts.map((d) => ({
                      id: d.id,
                      name: d.name,
                      nameMarathi: d.nameMarathi,
                    }))}
                    value={selectedDistrictId}
                    onChange={(value) => {
                      setSelectedDistrictId(value);
                      setSelectedSubDistrictId('');
                      setSelectedVillageId('');
                      clearSubDistricts();
                      clearVillages();
                      if (value) fetchSubDistricts(value);
                    }}
                    placeholder="जिल्हा / District"
                    loading={villageLoading.districts}
                    hasMore={pagination.districts?.hasMore || false}
                    onLoadMore={handleDistrictLoadMore}
                    searchTerm={districtSearchTerm}
                    onSearchChange={(term) => {
                      setDistrictSearchTerm(term);
                      fetchDistricts(1, false, term);
                    }}
                    triggerClassName="h-10 px-3 text-sm rounded-md border-slate-200"
                  />
                  <InfiniteSelect
                    options={subDistricts.map((sd) => ({
                      id: sd.id,
                      name: sd.name,
                      nameMarathi: sd.nameMarathi,
                    }))}
                    value={selectedSubDistrictId}
                    onChange={(value) => {
                      setSelectedSubDistrictId(value);
                      setSelectedVillageId('');
                      clearVillages();
                      if (value) fetchVillages(value);
                    }}
                    placeholder="तालुका / Sub-District"
                    loading={villageLoading.subDistricts}
                    hasMore={pagination.subDistricts?.hasMore || false}
                    onLoadMore={handleSubDistrictLoadMore}
                    searchTerm={subDistrictSearchTerm}
                    onSearchChange={(term) => {
                      setSubDistrictSearchTerm(term);
                    }}
                    disabled={!selectedDistrictId}
                    triggerClassName="h-10 px-3 text-sm rounded-md border-slate-200"
                  />
                  <InfiniteSelect
                    options={villages.map((v) => ({
                      id: v.id,
                      name: v.name,
                      nameMarathi: v.nameMarathi,
                    }))}
                    value={selectedVillageId}
                    onChange={(value) => setSelectedVillageId(value)}
                    placeholder="गाव / Village"
                    loading={villageLoading.villages}
                    hasMore={pagination.villages?.hasMore || false}
                    onLoadMore={handleVillageLoadMore}
                    searchTerm={villageSearchTerm}
                    onSearchChange={(term) => {
                      setVillageSearchTerm(term);
                      if (selectedSubDistrictId) {
                        fetchVillages(selectedSubDistrictId, term, 1, false);
                      }
                    }}
                    disabled={!selectedSubDistrictId}
                    triggerClassName="h-10 px-3 text-sm rounded-md border-slate-200"
                  />
                  <Button
                    variant="outline"
                    onClick={() => {
                      resetSharedFilters();
                      router.replace('/super-admin', { scroll: false });
                    }}
                    className="h-10 w-full"
                  >
                    Reset
                  </Button>
                </div>
                {overviewRange === 'custom' ? (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    <label className="flex flex-col gap-1 text-xs text-slate-500">
                      From
                      <Input
                        type="date"
                        value={customFrom}
                        onChange={(e) => setCustomFrom(e.target.value)}
                        className="h-10"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs text-slate-500">
                      To
                      <Input
                        type="date"
                        value={customTo}
                        onChange={(e) => setCustomTo(e.target.value)}
                        className="h-10"
                      />
                    </label>
                  </div>
                ) : null}
              </div>
            </SAFilters>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Card
                className="cursor-pointer border-slate-200 shadow-sm transition hover:border-emerald-300"
                onClick={() => openFilteredSubdomains({ subscription: 'active' })}
              >
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-500">Paid (unlocked)</p>
                      <p className="mt-1 text-3xl font-semibold text-slate-900">
                        {overview?.subscriptionMix?.active ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                      <CreditCard className="h-5 w-5" />
                    </div>
                  </div>
                  <p className="mt-3 text-xs font-medium text-emerald-700">
                    Open paid filter →
                  </p>
                </CardContent>
              </Card>

              <Card
                className="cursor-pointer border-slate-200 shadow-sm transition hover:border-sky-300"
                onClick={() => openFilteredSubdomains({ subscription: 'trial' })}
              >
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-500">Trial</p>
                      <p className="mt-1 text-3xl font-semibold text-slate-900">
                        {overview?.subscriptionMix?.trial ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl bg-sky-50 p-3 text-sky-700">
                      <Clock className="h-5 w-5" />
                    </div>
                  </div>
                  <p className="mt-3 text-xs font-medium text-sky-700">
                    Open trial filter →
                  </p>
                </CardContent>
              </Card>

              <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-500">Total Revenue</p>
                      <p className="mt-1 text-2xl font-semibold text-slate-900">
                        {formatInr(stats?.totalRevenue ?? 0)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-amber-50 p-3 text-amber-700">
                      <IndianRupee className="h-5 w-5" />
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-slate-500">
                    {stats?.paymentTransactions ?? 0} payment records · redeemed{' '}
                    {formatInr(stats?.usedRevenue ?? 0)}
                  </p>
                </CardContent>
              </Card>

              <Card
                className="cursor-pointer border-slate-200 shadow-sm transition hover:border-violet-300"
                onClick={() => openFilteredSubdomains({ otpBypass: 'enabled' })}
              >
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-500">OTP Bypass On</p>
                      <p className="mt-1 text-3xl font-semibold text-slate-900">
                        {stats?.otpBypassCount ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl bg-violet-50 p-3 text-violet-700">
                      <ShieldOff className="h-5 w-5" />
                    </div>
                  </div>
                  <p className="mt-3 text-xs font-medium text-violet-700">
                    Open OTP bypass filter →
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-500">Total Users</p>
                      <p className="mt-1 text-3xl font-semibold text-slate-900">
                        {stats?.totalUsers ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl bg-sky-50 p-3 text-sky-700">
                      <Users className="h-5 w-5" />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('users')}
                    className="mt-3 text-xs font-medium text-emerald-700 hover:underline"
                  >
                    View all users
                  </button>
                </CardContent>
              </Card>

              <Card
                className="cursor-pointer border-slate-200 shadow-sm"
                onClick={() => setTab('subdomains')}
              >
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-500">Active Subdomains</p>
                      <p className="mt-1 text-3xl font-semibold text-slate-900">
                        {stats?.activeSubdomains ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl bg-emerald-50 p-3 text-emerald-700">
                      <Globe className="h-5 w-5" />
                    </div>
                  </div>
                  <p className="mt-3 text-xs font-medium text-emerald-700">
                    Manage subdomains →
                  </p>
                </CardContent>
              </Card>

              <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-500">Super Admins</p>
                      <p className="mt-1 text-3xl font-semibold text-slate-900">
                        {stats?.superAdmins ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl bg-slate-100 p-3 text-slate-700">
                      <Shield className="h-5 w-5" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card
                className="cursor-pointer border-slate-200 shadow-sm"
                onClick={() => openFilteredSubdomains({ subscription: 'expired' })}
              >
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-500">Expired / Blocked</p>
                      <p className="mt-1 text-3xl font-semibold text-slate-900">
                        {(overview?.subscriptionMix?.expired ?? 0) +
                          (overview?.subscriptionMix?.blocked ?? 0)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-amber-50 p-3 text-amber-700">
                      <Activity className="h-5 w-5" />
                    </div>
                  </div>
                  <p className="mt-3 text-xs text-slate-500">
                    Expired {overview?.subscriptionMix?.expired ?? 0} · Blocked{' '}
                    {overview?.subscriptionMix?.blocked ?? 0}
                  </p>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-5">
                  <VerticalBarChart
                    title="Revenue by period"
                    description={`Activation payment revenue (${overviewRangeLabel}). Click a bar to open paid subdomains.`}
                    bars={(overview?.monthlyRevenue || []).map((row) => ({
                      key: row.month,
                      label: row.month,
                      value: row.amount,
                      color: '#111827',
                    }))}
                    onBarClick={() =>
                      openFilteredSubdomains({ subscription: 'active' })
                    }
                  />
                </CardContent>
              </Card>

              <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-5">
                  <GroupedVerticalBarChart
                    title="Sub-district revenue by period"
                    description={`Top talukas by activation payments (${overviewRangeLabel}). Click chart to open paid subdomains.`}
                    months={overview?.monthlyRevenueBySubDistrict || []}
                    seriesKeys={(overview?.revenueBySubDistrictTop || [])
                      .slice(0, 5)
                      .map((row, i) => ({
                        key: row.subDistrict,
                        label: row.subDistrict,
                        color: [
                          '#0f766e',
                          '#0284c7',
                          '#ea580c',
                          '#7c3aed',
                          '#111827',
                        ][i % 5],
                      }))}
                    onClick={() =>
                      openFilteredSubdomains({ subscription: 'active' })
                    }
                  />
                </CardContent>
              </Card>

              <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-5">
                  <GroupedVerticalBarChart
                    title="Subscriptions by period"
                    description={`New subdomains by subscription status (${overviewRangeLabel}).`}
                    valueFormat="count"
                    variant="stacked"
                    months={overview?.monthlySubscription || []}
                    seriesKeys={[
                      { key: 'trial', label: 'Trial', color: '#38bdf8' },
                      { key: 'active', label: 'Paid', color: '#f97316' },
                      { key: 'expired', label: 'Expired', color: '#facc15' },
                      { key: 'blocked', label: 'Blocked', color: '#b91c1c' },
                    ]}
                    onClick={() => openFilteredSubdomains()}
                  />
                </CardContent>
              </Card>

              <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-5">
                  <GroupedVerticalBarChart
                    title="Site status by period"
                    description={`New subdomains by site status (${overviewRangeLabel}).`}
                    valueFormat="count"
                    variant="stacked"
                    months={overview?.monthlySiteStatus || []}
                    seriesKeys={[
                      { key: 'active', label: 'Active', color: '#0f766e' },
                      { key: 'pending', label: 'Pending', color: '#0284c7' },
                      { key: 'suspended', label: 'Suspended', color: '#ea580c' },
                      { key: 'other', label: 'Other', color: '#64748b' },
                    ]}
                    onClick={() => openFilteredSubdomains()}
                  />
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-5">
                  <DonutChart
                    title="Subscription status"
                    description="Click a slice to filter the subdomain register."
                    slices={[
                      {
                        key: 'expired',
                        label: 'Expired',
                        value: overview?.subscriptionMix?.expired ?? 0,
                        color: '#f59e0b',
                      },
                      {
                        key: 'blocked',
                        label: 'Blocked',
                        value: overview?.subscriptionMix?.blocked ?? 0,
                        color: '#b45309',
                      },
                      {
                        key: 'trial',
                        label: 'Trial',
                        value: overview?.subscriptionMix?.trial ?? 0,
                        color: '#fbbf24',
                      },
                      {
                        key: 'active',
                        label: 'Paid / active',
                        value: overview?.subscriptionMix?.active ?? 0,
                        color: '#111827',
                      },
                    ]}
                    onSliceClick={(slice) =>
                      openFilteredSubdomains({ subscription: slice.key })
                    }
                  />
                </CardContent>
              </Card>

              <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-5">
                  <DonutChart
                    title="Revenue by payment mode"
                    description="Share of recorded activation payments. Click a slice for paid sites."
                    valueMode="amount"
                    slices={(overview?.revenueByPaymentMode || []).map((row, i) => ({
                      key: row.mode,
                      label: row.label,
                      value: row.amount,
                      amount: row.amount,
                      color: ['#111827', '#334155', '#64748b', '#0f766e', '#0369a1', '#7c3aed'][
                        i % 6
                      ],
                    }))}
                    onSliceClick={() =>
                      openFilteredSubdomains({ subscription: 'active' })
                    }
                  />
                </CardContent>
              </Card>

              <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-5">
                  <DonutChart
                    title="Revenue by district"
                    description="Top districts by activation payment revenue."
                    valueMode="amount"
                    slices={(overview?.revenueByDistrictTop || []).map((row, i) => ({
                      key: row.district,
                      label: row.district,
                      value: row.amount,
                      amount: row.amount,
                      color: ['#0f766e', '#0284c7', '#ea580c', '#111827', '#65a30d', '#7c3aed'][
                        i % 6
                      ],
                    }))}
                    onSliceClick={() =>
                      openFilteredSubdomains({ subscription: 'active' })
                    }
                  />
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-5">
                  <DonutChart
                    title="Revenue by sub-district"
                    description="Top talukas / sub-districts by activation payment revenue."
                    valueMode="amount"
                    slices={(overview?.revenueBySubDistrictTop || []).map((row, i) => ({
                      key: row.subDistrict,
                      label: row.subDistrict,
                      value: row.amount,
                      amount: row.amount,
                      color: [
                        '#0284c7',
                        '#0f766e',
                        '#ea580c',
                        '#7c3aed',
                        '#111827',
                        '#65a30d',
                        '#b45309',
                        '#0369a1',
                      ][i % 8],
                    }))}
                    onSliceClick={() =>
                      openFilteredSubdomains({ subscription: 'active' })
                    }
                  />
                </CardContent>
              </Card>

              <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-5">
                  <DonutChart
                    title="OTP bypass"
                    description="Click a slice to filter subdomains by OTP bypass."
                    slices={[
                      {
                        key: 'enabled',
                        label: 'Bypass On',
                        value: stats?.otpBypassCount ?? 0,
                        color: '#7c3aed',
                      },
                      {
                        key: 'disabled',
                        label: 'Bypass Off',
                        value: Math.max(
                          0,
                          (stats?.totalSubdomains ?? 0) - (stats?.otpBypassCount ?? 0)
                        ),
                        color: '#cbd5e1',
                      },
                    ]}
                    onSliceClick={(slice) =>
                      openFilteredSubdomains({ otpBypass: slice.key })
                    }
                  />
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <Card className="border-slate-200 shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center text-base">
                    <Users className="mr-2 h-4 w-4 text-slate-500" />
                    Recent Users
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <SATableWrap>
                    <SATable>
                      <SAThead>
                        <tr>
                          <SATh>User</SATh>
                          <SATh>Role</SATh>
                        </tr>
                      </SAThead>
                      <tbody>
                        {(overview?.recentUsers || []).map((user) => (
                          <SATr key={user.id}>
                            <SATd>
                              <p className="font-medium text-slate-900">{user.username}</p>
                              <p className="text-xs text-slate-500">{user.email}</p>
                            </SATd>
                            <SATd>
                              <Badge className={getRoleColor(user.role)}>
                                {user.role.replace('_', ' ')}
                              </Badge>
                            </SATd>
                          </SATr>
                        ))}
                        {(overview?.recentUsers || []).length === 0 ? (
                          <SAEmptyRow colSpan={2} message="No recent users" />
                        ) : null}
                      </tbody>
                    </SATable>
                  </SATableWrap>
                </CardContent>
              </Card>

              <Card className="border-slate-200 shadow-sm">
                <CardHeader className="pb-3">
                  <CardTitle className="flex items-center text-base">
                    <Globe className="mr-2 h-4 w-4 text-slate-500" />
                    Recent Subdomains
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <SATableWrap>
                    <SATable>
                      <SAThead>
                        <tr>
                          <SATh>Village</SATh>
                          <SATh>Status</SATh>
                        </tr>
                      </SAThead>
                      <tbody>
                        {(overview?.recentSubdomains || []).map((subdomain) => (
                          <SATr key={subdomain.id}>
                            <SATd>
                              <p className="font-medium text-slate-900">{subdomain.villageName}</p>
                              <p className="text-xs text-slate-500">
                                {subdomain.subdomain}.mahagp.in
                              </p>
                            </SATd>
                            <SATd>
                              <Badge className={getStatusColor(subdomain.status)}>
                                {subdomain.status}
                              </Badge>
                            </SATd>
                          </SATr>
                        ))}
                        {(overview?.recentSubdomains || []).length === 0 ? (
                          <SAEmptyRow colSpan={2} message="No recent subdomains" />
                        ) : null}
                      </tbody>
                    </SATable>
                  </SATableWrap>
                </CardContent>
              </Card>
            </div>
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="space-y-4">
              <SAPageHeader
                title="Users"
                description="Create platform users (Super Admin, Viewer, Activity Viewer). Village admins are created with subdomains."
                actions={
                  canDelete ? (
                    <Button onClick={() => openUserModal('add')}>
                      <Plus className="mr-2 h-4 w-4" />
                      Add User
                    </Button>
                  ) : null
                }
              />
              <SAFilters>
              <div className="flex flex-col gap-3 sm:flex-row">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      placeholder="Search users by name or email..."
                      value={userSearchTerm}
                      onChange={(e) => setUserSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                  >
                    <option value="all">All Roles</option>
                    <option value="super_admin">Super Admin</option>
                    <option value="super_admin_viewer">Super Admin Viewer</option>
                    <option value="activity_viewer">Activity Viewer</option>
                    <option value="admin">Admin</option>
                    <option value="editor">Editor</option>
                  </select>
                  {userSearchTerm && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setUserSearchTerm('')}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  )}
                </div>
              </div>
              </SAFilters>

              <SATableWrap>
                <SATable>
                  <SAThead>
                    <tr>
                      <SATh>User</SATh>
                      <SATh>Role</SATh>
                      <SATh>Scope</SATh>
                      <SATh>Status</SATh>
                      <SATh>Created</SATh>
                      <SATh>Actions</SATh>
                    </tr>
                  </SAThead>
                  <tbody>
                    {pagedUsers.map((user) => (
                      <SATr key={user.id}>
                        <SATd>
                          <p className="font-medium text-slate-900">{user.username}</p>
                          <p className="text-xs text-slate-500">{user.email}</p>
                        </SATd>
                        <SATd>
                          <Badge className={getRoleColor(user.role)}>
                            {user.role.replace(/_/g, ' ')}
                          </Badge>
                        </SATd>
                        <SATd>
                          {user.role === 'activity_viewer' ? (
                            <span className="text-slate-600">
                              {user.districtName || '—'}
                              {user.subDistrictName ? ` / ${user.subDistrictName}` : ''}
                            </span>
                          ) : user.subdomain ? (
                            <span className="text-slate-600">
                              {user.subdomain.subdomain}.mahagp.in
                            </span>
                          ) : (
                            <span className="text-slate-400">No subdomain</span>
                          )}
                        </SATd>
                        <SATd>
                          <Badge className={user.isActive ? 'bg-emerald-500 text-white' : 'bg-red-500 text-white'}>
                            {user.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </SATd>
                        <SATd className="text-slate-500">
                          {new Date(user.createdAt).toLocaleDateString()}
                        </SATd>
                        <SATd>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openUserModal('view', user)}
                              title="View User"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => openUserModal('edit', user)}
                              title="Edit User"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            {canDelete &&
                              user.role !== 'super_admin' &&
                              user.role !== 'super_admin_viewer' && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="text-red-600 hover:text-red-700"
                                  onClick={() => handleDeleteUser(user)}
                                  title="Delete User"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                          </div>
                        </SATd>
                      </SATr>
                    ))}
                    {pagedUsers.length === 0 ? (
                      <SAEmptyRow colSpan={6} message="No users found matching your criteria." />
                    ) : null}
                  </tbody>
                </SATable>
              </SATableWrap>
              <SuperAdminPagination
                page={userPage}
                pageSize={PAGE_SIZE}
                total={filteredUsers.length}
                onPageChange={setUserPage}
              />
          </div>
        )}

        {/* Subdomains Tab */}
        {activeTab === 'subdomains' && (
          <div className="space-y-4">
              <SAFilters>
              <div className="flex flex-col gap-3">
                <div className="relative w-full">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <Input
                    placeholder="Search subdomains by village name or contact..."
                    value={subdomainSearchTerm}
                    onChange={(e) => setSubdomainSearchTerm(e.target.value)}
                    className="h-10 pl-10"
                  />
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-8">
                  <div className="relative w-full" ref={timePeriodRef}>
                    <button
                      type="button"
                      onClick={() => setTimePeriodOpen((o) => !o)}
                      className="flex h-10 w-full items-center justify-between gap-2 rounded-md border border-violet-200 bg-violet-50/70 px-3 text-left text-sm transition hover:bg-violet-50"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <CalendarDays className="h-4 w-4 shrink-0 text-violet-600" />
                        <span className="min-w-0 truncate">
                          <span className="block text-[10px] font-medium leading-none text-violet-600">
                            Time Period
                          </span>
                          <span className="block truncate font-medium text-slate-900">
                            {overviewRangeLabel}
                          </span>
                        </span>
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-slate-400 transition ${
                          timePeriodOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {timePeriodOpen ? (
                      <div className="absolute left-0 right-0 z-30 mt-1 overflow-hidden rounded-md border border-slate-200 bg-white py-1 shadow-lg">
                        {OVERVIEW_RANGE_OPTIONS.map((opt) => {
                          const selected = overviewRange === opt.key;
                          return (
                            <button
                              key={opt.key}
                              type="button"
                              onClick={() => {
                                setOverviewRange(opt.key);
                                setTimePeriodOpen(false);
                              }}
                              className={`flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-50 ${
                                selected
                                  ? 'bg-violet-50 font-medium text-slate-900'
                                  : 'text-slate-700'
                              }`}
                            >
                              <span>{opt.label}</span>
                              {selected ? (
                                <Check className="h-4 w-4 text-violet-600" />
                              ) : null}
                            </button>
                          );
                        })}
                      </div>
                    ) : null}
                  </div>
                  <select
                    value={subdomainStatusFilter}
                    onChange={(e) => setSubdomainStatusFilter(e.target.value)}
                    className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="pending">Pending</option>
                    <option value="suspended">Suspended</option>
                  </select>
                  <select
                    value={subscriptionFilter}
                    onChange={(e) => setSubscriptionFilter(e.target.value)}
                    className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="all">All Subscription</option>
                    <option value="trial">Trial</option>
                    <option value="active">Paid</option>
                    <option value="expired">Expired</option>
                    <option value="blocked">Blocked</option>
                  </select>
                  <select
                    value={otpBypassFilter}
                    onChange={(e) => setOtpBypassFilter(e.target.value)}
                    className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="all">All OTP Bypass</option>
                    <option value="enabled">OTP Bypass On</option>
                    <option value="disabled">OTP Bypass Off</option>
                  </select>
                  <InfiniteSelect
                    options={districts.map(d => ({ id: d.id, name: d.name, nameMarathi: d.nameMarathi }))}
                    value={selectedDistrictId}
                    onChange={(value) => {
                      setSelectedDistrictId(value);
                      setSelectedSubDistrictId('');
                      setSelectedVillageId('');
                      clearSubDistricts();
                      clearVillages();
                      if (value) fetchSubDistricts(value);
                    }}
                    placeholder="जिल्हा / District"
                    loading={villageLoading.districts}
                    hasMore={pagination.districts?.hasMore || false}
                    onLoadMore={handleDistrictLoadMore}
                    searchTerm={districtSearchTerm}
                    onSearchChange={(term) => {
                      setDistrictSearchTerm(term);
                      fetchDistricts(1, false, term);
                    }}
                    triggerClassName="h-10 px-3 text-sm rounded-md border-slate-200"
                  />
                  <InfiniteSelect
                    options={subDistricts.map(sd => ({ id: sd.id, name: sd.name, nameMarathi: sd.nameMarathi }))}
                    value={selectedSubDistrictId}
                    onChange={(value) => {
                      setSelectedSubDistrictId(value);
                      setSelectedVillageId('');
                      clearVillages();
                      if (value) fetchVillages(value);
                    }}
                    placeholder="तालुका / Sub-District"
                    loading={villageLoading.subDistricts}
                    hasMore={pagination.subDistricts?.hasMore || false}
                    onLoadMore={handleSubDistrictLoadMore}
                    searchTerm={subDistrictSearchTerm}
                    onSearchChange={(term) => {
                      setSubDistrictSearchTerm(term);
                    }}
                    disabled={!selectedDistrictId}
                    triggerClassName="h-10 px-3 text-sm rounded-md border-slate-200"
                  />
                  <InfiniteSelect
                    options={villages.map(v => ({ id: v.id, name: v.name, nameMarathi: v.nameMarathi }))}
                    value={selectedVillageId}
                    onChange={(value) => setSelectedVillageId(value)}
                    placeholder="गाव / Village"
                    loading={villageLoading.villages}
                    hasMore={pagination.villages?.hasMore || false}
                    onLoadMore={handleVillageLoadMore}
                    searchTerm={villageSearchTerm}
                    onSearchChange={(term) => {
                      setVillageSearchTerm(term);
                      if (selectedSubDistrictId) fetchVillages(selectedSubDistrictId, term, 1, false);
                    }}
                    disabled={!selectedSubDistrictId}
                    triggerClassName="h-10 px-3 text-sm rounded-md border-slate-200"
                  />
                  <Button
                    variant="outline"
                    onClick={() => {
                      resetSharedFilters();
                      router.replace('/super-admin?tab=subdomains', { scroll: false });
                    }}
                    className="h-10 w-full"
                  >
                    Reset
                  </Button>
                </div>
                {overviewRange === 'custom' ? (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    <label className="flex flex-col gap-1 text-xs text-slate-500">
                      From
                      <Input
                        type="date"
                        value={customFrom}
                        onChange={(e) => setCustomFrom(e.target.value)}
                        className="h-10"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs text-slate-500">
                      To
                      <Input
                        type="date"
                        value={customTo}
                        onChange={(e) => setCustomTo(e.target.value)}
                        className="h-10"
                      />
                    </label>
                  </div>
                ) : null}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  <select
                    value={subdomainSortKey}
                    onChange={(e) => setSubdomainSortKey(e.target.value as any)}
                    className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="createdAt">Sort by: Created</option>
                    <option value="villageName">Sort by: Village Name</option>
                    <option value="subdomain">Sort by: Subdomain</option>
                    <option value="status">Sort by: Status</option>
                  </select>
                  <select
                    value={subdomainSortDir}
                    onChange={(e) => setSubdomainSortDir(e.target.value as any)}
                    className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm"
                  >
                    <option value="asc">Asc</option>
                    <option value="desc">Desc</option>
                  </select>
                </div>
              </div>
              </SAFilters>

              {canDelete ? (
                <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
                    <label className="inline-flex items-center gap-2">
                      <input
                        type="checkbox"
                        className="h-4 w-4 rounded border-slate-300"
                        checked={
                          subdomains.length > 0 &&
                          subdomains.every((s) => selectedSubdomainIds.has(s.id))
                        }
                        onChange={toggleSelectPage}
                      />
                      <span>Select page</span>
                    </label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={toggleSelectAllFiltered}
                    >
                      {matchingSubdomainIds.length > 0 &&
                      matchingSubdomainIds.every((id) => selectedSubdomainIds.has(id))
                        ? 'Clear all'
                        : `Select all ${matchingSubdomainIds.length}`}
                    </Button>
                    <span className="font-medium text-slate-800">
                      {selectedSubdomainIds.size} selected
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      className="bg-emerald-600 hover:bg-emerald-700"
                      disabled={bulkBusy || selectedSubdomainIds.size === 0}
                      onClick={() => runBulkSubscriptionAction('paid')}
                    >
                      <CreditCard className="mr-1.5 h-3.5 w-3.5" />
                      Mark Paid
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={bulkBusy || selectedSubdomainIds.size === 0}
                      onClick={() => runBulkSubscriptionAction('trial')}
                    >
                      <Clock className="mr-1.5 h-3.5 w-3.5" />
                      Mark Trial
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="border-red-200 text-red-700 hover:bg-red-50"
                      disabled={bulkBusy || selectedSubdomainIds.size === 0}
                      onClick={() => runBulkSubscriptionAction('block')}
                    >
                      <Ban className="mr-1.5 h-3.5 w-3.5" />
                      Block site
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={bulkBusy || selectedSubdomainIds.size === 0}
                      onClick={() => runBulkSubscriptionAction('unblock')}
                    >
                      <Unlock className="mr-1.5 h-3.5 w-3.5" />
                      Unblock
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="border-violet-200 text-violet-700 hover:bg-violet-50"
                      disabled={bulkBusy || selectedSubdomainIds.size === 0}
                      onClick={() => runBulkSubscriptionAction('bypass-otp')}
                    >
                      <ShieldOff className="mr-1.5 h-3.5 w-3.5" />
                      Bypass OTP
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={bulkBusy || selectedSubdomainIds.size === 0}
                      onClick={() => runBulkSubscriptionAction('clear-otp-bypass')}
                    >
                      <ShieldCheck className="mr-1.5 h-3.5 w-3.5" />
                      Clear OTP Bypass
                    </Button>
                  </div>
                </div>
              ) : null}

              <SATableWrap>
                <SATable>
                  <SAThead>
                    <tr>
                      {canDelete ? <SATh className="w-10"> </SATh> : null}
                      <SATh>जिल्हा / District</SATh>
                      <SATh>तालुका / Sub-District</SATh>
                      <SATh>मूळ गाव / Original Village</SATh>
                      <SATh>घेतलेले गाव नाव / Taken Village</SATh>
                      <SATh>Subdomain</SATh>
                      <SATh>Contact</SATh>
                      <SATh>Status</SATh>
                      <SATh>Subscription</SATh>
                      <SATh>Created</SATh>
                      <SATh>Actions</SATh>
                    </tr>
                  </SAThead>
                  <tbody>
                    {subdomains.map((subdomain) => {
                      const subBadge = getSubscriptionBadge(subdomain);
                      return (
                        <SATr key={subdomain.id}>
                          {canDelete ? (
                            <SATd>
                              <input
                                type="checkbox"
                                className="h-4 w-4 rounded border-slate-300"
                                checked={selectedSubdomainIds.has(subdomain.id)}
                                onChange={() => toggleSubdomainSelected(subdomain.id)}
                                aria-label={`Select ${subdomain.villageName}`}
                              />
                            </SATd>
                          ) : null}
                          <SATd>
                            <span className="text-slate-800">
                              {subdomain.districtName?.trim() || '—'}
                            </span>
                          </SATd>
                          <SATd>
                            <span className="text-slate-800">
                              {subdomain.subDistrictName?.trim() || '—'}
                            </span>
                          </SATd>
                          <SATd>
                            <p className="font-medium text-slate-900">
                              {subdomain.villageNameLocal?.trim() || '—'}
                            </p>
                            <p className="text-xs text-slate-500">मूळ गाव</p>
                          </SATd>
                          <SATd>
                            <p className="font-medium text-slate-900">{subdomain.villageName}</p>
                            <p className="text-xs text-slate-500">{subdomain.villageNameEn}</p>
                          </SATd>
                          <SATd>
                            <a
                              href={`https://${subdomain.subdomain}.mahagp.in`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-mono text-sky-700 hover:text-sky-900 hover:underline"
                              title="Open website in a new tab"
                            >
                              {subdomain.subdomain}.mahagp.in
                            </a>
                          </SATd>
                          <SATd>
                            <p className="text-slate-800">{subdomain.contactPerson}</p>
                            <p className="text-xs text-slate-500">{subdomain.email}</p>
                          </SATd>
                          <SATd>
                            <div className="flex flex-col gap-1">
                              <Badge className={getStatusColor(subdomain.status)}>
                                {subdomain.status}
                              </Badge>
                              {subdomain.otpBypassEnabled ? (
                                <Badge className="bg-violet-100 text-violet-800 hover:bg-violet-100">
                                  OTP Bypass
                                </Badge>
                              ) : null}
                            </div>
                          </SATd>
                          <SATd>
                            <Badge className={subBadge.className}>{subBadge.label}</Badge>
                            <p className="mt-1 text-xs text-slate-500">
                              {subdomain.adminBlockedAt
                                ? `Blocked ${new Date(subdomain.adminBlockedAt).toLocaleDateString()}`
                                : subdomain.subscriptionEndsAt
                                  ? `Paid until ${new Date(subdomain.subscriptionEndsAt).toLocaleDateString()}`
                                  : subdomain.trialEndsAt
                                    ? `Trial until ${new Date(subdomain.trialEndsAt).toLocaleDateString()}`
                                    : '—'}
                            </p>
                          </SATd>
                          <SATd className="text-slate-500">
                            {new Date(subdomain.createdAt).toLocaleDateString()}
                          </SATd>
                          <SATd>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openSubdomainModal('view', subdomain)}
                                title="View Subdomain"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => openSubdomainModal('edit', subdomain)}
                                title="Edit Subdomain"
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="outline"
                                className="text-emerald-700"
                                onClick={() =>
                                  setActivationModal({ isOpen: true, subdomain })
                                }
                                title="Generate activation code"
                              >
                                <KeyRound className="h-4 w-4" />
                              </Button>
                              {canDelete && (
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="text-red-600 hover:text-red-700"
                                  onClick={() => handleDeleteSubdomain(subdomain)}
                                  title="Delete Subdomain"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </SATd>
                        </SATr>
                      );
                    })}
                    {subdomains.length === 0 ? (
                      <SAEmptyRow
                        colSpan={canDelete ? 11 : 10}
                        message="No subdomains found matching your criteria."
                      />
                    ) : null}
                  </tbody>
                </SATable>
              </SATableWrap>
              <SuperAdminPagination
                page={subdomainPage}
                pageSize={PAGE_SIZE}
                total={subdomainTotal}
                onPageChange={setSubdomainPage}
              />
          </div>
        )}

      {/* User Management Modal */}
      <UserManagementModal
        isOpen={userModal.isOpen}
        onClose={closeUserModal}
        mode={userModal.mode}
        user={userModal.user}
        onUserUpdated={handleUserUpdated}
        subdomains={subdomainOptions.map(s => ({
          id: s.id,
          subdomain: s.subdomain,
          villageName: s.villageName,
          status: s.status
        }))}
      />

      {/* Subdomain Management Modal */}
      <SubdomainManagementModal
        isOpen={subdomainModal.isOpen}
        onClose={closeSubdomainModal}
        mode={subdomainModal.mode}
        subdomain={subdomainModal.subdomain}
        onSubdomainUpdated={handleSubdomainUpdated}
      />

      {/* Subdomain Register Modal */}
      <SubdomainRegisterModal
        isOpen={subdomainRegisterModal}
        onClose={() => setSubdomainRegisterModal(false)}
        onSubdomainCreated={handleSubdomainUpdated}
      />

      <ActivationCodeModal
        isOpen={activationModal.isOpen}
        onClose={() => setActivationModal({ isOpen: false, subdomain: null })}
        subdomain={activationModal.subdomain}
        canGenerate={canDelete}
      />

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={confirmationModal.isOpen}
        onClose={() => setConfirmationModal(prev => ({ ...prev, isOpen: false }))}
        onConfirm={confirmationModal.onConfirm}
        type={confirmationModal.type}
        title={confirmationModal.title}
        description={confirmationModal.description}
        itemName={confirmationModal.itemName}
      />
    </div>
  );
}
