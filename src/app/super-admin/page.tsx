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
} from 'lucide-react';
import { toast } from 'sonner';
import UserManagementModal from '@/components/admin/user-management-modal';
import SubdomainManagementModal from '@/components/admin/subdomain-management-modal';
import SubdomainRegisterModal from '@/components/admin/subdomain-register-modal';
import ConfirmationModal from '@/components/admin/confirmation-modal';
import ActivationCodeModal from '@/components/admin/activation-code-modal';
import { SuperAdminPagination } from '@/components/admin/super-admin-pagination';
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

const PAGE_SIZE = 20;

type OverviewPayload = {
  stats: {
    totalUsers: number;
    superAdmins: number;
    totalSubdomains: number;
    activeSubdomains: number;
  };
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
  const [usersLoaded, setUsersLoaded] = useState(false);
  const [subdomainsLoaded, setSubdomainsLoaded] = useState(false);
  const [userPage, setUserPage] = useState(1);
  const [subdomainPage, setSubdomainPage] = useState(() => {
    const page = parseInt(searchParams.get('page') || '1', 10);
    return Number.isFinite(page) && page > 0 ? page : 1;
  });
  const [selectedSubdomainIds, setSelectedSubdomainIds] = useState<Set<string>>(new Set());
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

  const buildSubdomainsHref = useCallback(
    (overrides?: {
      q?: string;
      status?: string;
      subscription?: string;
      otpBypass?: string;
      district?: string;
      taluka?: string;
      village?: string;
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
      const sort = overrides?.sort ?? subdomainSortKey;
      const dir = overrides?.dir ?? subdomainSortDir;
      const page = overrides?.page ?? subdomainPage;

      const params = new URLSearchParams();
      params.set('tab', 'subdomains');
      if (q.trim()) params.set('q', q.trim());
      if (status && status !== 'all') params.set('status', status);
      if (subscription && subscription !== 'all') params.set('subscription', subscription);
      if (otpBypass && otpBypass !== 'all') params.set('otpBypass', otpBypass);
      if (district) params.set('district', district);
      if (taluka) params.set('taluka', taluka);
      if (village) params.set('village', village);
      if (sort && sort !== 'createdAt') params.set('sort', sort);
      if (dir && dir !== 'desc') params.set('dir', dir);
      if (page > 1) params.set('page', String(page));
      return `/super-admin?${params.toString()}`;
    },
    [
      subdomainSearchTerm,
      subdomainStatusFilter,
      subscriptionFilter,
      otpBypassFilter,
      selectedDistrictId,
      selectedSubDistrictId,
      selectedVillageId,
      subdomainSortKey,
      subdomainSortDir,
      subdomainPage,
    ]
  );

  const setTab = (tab: 'overview' | 'users' | 'subdomains') => {
    if (tab === 'overview') router.push('/super-admin');
    else if (tab === 'users') router.push('/super-admin?tab=users');
    else router.push(buildSubdomainsHref({ page: subdomainPage }));
  };

  // Keep subdomain filters in the URL
  useEffect(() => {
    if (activeTab !== 'subdomains') return;
    if (skipNextUrlSyncRef.current) {
      skipNextUrlSyncRef.current = false;
      return;
    }
    const nextHref = buildSubdomainsHref();
    const currentHref = `/super-admin${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;
    if (currentHref !== nextHref) {
      router.replace(nextHref, { scroll: false });
    }
  }, [activeTab, buildSubdomainsHref, router, searchParams]);

  // Restore district → taluka → village option lists from URL ids
  useEffect(() => {
    if (activeTab !== 'subdomains' || locationFiltersHydratedRef.current) return;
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


  const loadOverview = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/super-admin/overview', { cache: 'no-store' });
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
    if (!opts?.silent) setLoading(true);
    try {
      const res = await fetch('/api/super-admin/subdomains', { cache: 'no-store' });
      if (res.ok) {
        setSubdomains(await res.json());
        setSubdomainsLoaded(true);
      }
    } catch (error) {
      console.error('Error fetching subdomains:', error);
    } finally {
      if (!opts?.silent) setLoading(false);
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
    if (activeTab === 'overview') {
      if (!overviewLoaded) loadOverview();
      else setLoading(false);
      return;
    }
    if (activeTab === 'users') {
      if (!usersLoaded) loadUsers();
      else setLoading(false);
      return;
    }
    if (activeTab === 'subdomains') {
      if (!subdomainsLoaded) loadSubdomains();
      else setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'super_admin': return 'bg-purple-500';
      case 'super_admin_viewer': return 'bg-purple-400';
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

  const filteredSubdomains = subdomains.filter(subdomain => {
    const q = subdomainSearchTerm.toLowerCase().trim();
    const matchesSearch =
      !q ||
      subdomain.villageName.toLowerCase().includes(q) ||
      subdomain.villageNameEn.toLowerCase().includes(q) ||
      subdomain.subdomain.toLowerCase().includes(q) ||
      subdomain.contactPerson.toLowerCase().includes(q) ||
      subdomain.email.toLowerCase().includes(q) ||
      (subdomain.phone || '').includes(q) ||
      (subdomain.districtName || '').toLowerCase().includes(q) ||
      (subdomain.subDistrictName || '').toLowerCase().includes(q);

    const matchesStatus =
      subdomainStatusFilter === 'all' || subdomain.status === subdomainStatusFilter;

    const subscriptionStatus = getSubscriptionStatus({
      trialEndsAt: subdomain.trialEndsAt,
      subscriptionEndsAt: subdomain.subscriptionEndsAt,
      adminBlockedAt: subdomain.adminBlockedAt,
    });
    const matchesSubscription =
      subscriptionFilter === 'all' || subscriptionStatus === subscriptionFilter;

    const matchesOtpBypass =
      otpBypassFilter === 'all' ||
      (otpBypassFilter === 'enabled' && !!subdomain.otpBypassEnabled) ||
      (otpBypassFilter === 'disabled' && !subdomain.otpBypassEnabled);

    const sAny = subdomain as any;
    const matchesDistrict =
      !selectedDistrictName || (sAny.districtName || '') === selectedDistrictName;
    const matchesSubDistrict =
      !selectedSubDistrictName || (sAny.subDistrictName || '') === selectedSubDistrictName;
    const matchesVillage =
      !selectedVillageName ||
      (sAny.villageNameLocal || '') === selectedVillageName ||
      subdomain.villageName === selectedVillageName ||
      subdomain.villageNameEn === selectedVillageName;

    return (
      matchesSearch &&
      matchesStatus &&
      matchesSubscription &&
      matchesOtpBypass &&
      matchesDistrict &&
      matchesSubDistrict &&
      matchesVillage
    );
  });

  const sortedSubdomains = useMemo(() => {
    return [...filteredSubdomains].sort((a, b) => {
      const dir = subdomainSortDir === 'asc' ? 1 : -1;
      if (subdomainSortKey === 'createdAt') {
        const aTime = new Date(a.createdAt).getTime();
        const bTime = new Date(b.createdAt).getTime();
        return (aTime - bTime) * dir;
      }
      const aVal = (a as any)[subdomainSortKey] || '';
      const bVal = (b as any)[subdomainSortKey] || '';
      return String(aVal).localeCompare(String(bVal)) * dir;
    });
  }, [filteredSubdomains, subdomainSortDir, subdomainSortKey]);

  useEffect(() => {
    setUserPage(1);
  }, [userSearchTerm, userRoleFilter]);

  useEffect(() => {
    setSubdomainPage(1);
  }, [
    subdomainSearchTerm,
    subdomainStatusFilter,
    subscriptionFilter,
    otpBypassFilter,
    selectedDistrictId,
    selectedSubDistrictId,
    selectedVillageId,
    subdomainSortKey,
    subdomainSortDir,
  ]);

  const pagedUsers = useMemo(() => {
    const start = (userPage - 1) * PAGE_SIZE;
    return filteredUsers.slice(start, start + PAGE_SIZE);
  }, [filteredUsers, userPage]);

  const pagedSubdomains = useMemo(() => {
    const start = (subdomainPage - 1) * PAGE_SIZE;
    return sortedSubdomains.slice(start, start + PAGE_SIZE);
  }, [sortedSubdomains, subdomainPage]);

  // Modal handlers
  const openUserModal = (mode: 'view' | 'edit' | 'add', user: AdminUser | null = null) => {
    if (!subdomainsLoaded) {
      void loadSubdomains({ silent: true });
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
    const allIds = sortedSubdomains.map((s) => s.id);
    const allSelected = allIds.length > 0 && allIds.every((id) => selectedSubdomainIds.has(id));
    if (allSelected) {
      setSelectedSubdomainIds(new Set());
      return;
    }
    setSelectedSubdomainIds(new Set(allIds));
  };

  const toggleSelectPage = () => {
    const pageIds = pagedSubdomains.map((s) => s.id);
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
                ? `${sortedSubdomains.length} subdomains matching filters`
                : 'Fast platform summary (counts + latest 5 records)'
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

              <Card className="border-slate-200 shadow-sm">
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
                  <button
                    type="button"
                    onClick={() => setTab('subdomains')}
                    className="mt-3 text-xs font-medium text-emerald-700 hover:underline"
                  >
                    Manage subdomains
                  </button>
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

              <Card className="border-slate-200 shadow-sm">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-500">Total Subdomains</p>
                      <p className="mt-1 text-3xl font-semibold text-slate-900">
                        {stats?.totalSubdomains ?? 0}
                      </p>
                    </div>
                    <div className="rounded-xl bg-amber-50 p-3 text-amber-700">
                      <Activity className="h-5 w-5" />
                    </div>
                  </div>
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
                      <SATh>Subdomain</SATh>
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
                            {user.role.replace('_', ' ')}
                          </Badge>
                        </SATd>
                        <SATd>
                          {user.subdomain ? (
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
              <div className="flex flex-col gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <Input
                      placeholder="Search subdomains by village name or contact..."
                      value={subdomainSearchTerm}
                      onChange={(e) => setSubdomainSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                  <select
                    value={subdomainStatusFilter}
                    onChange={(e) => setSubdomainStatusFilter(e.target.value)}
                    className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                  >
                    <option value="all">All Status</option>
                    <option value="active">Active</option>
                    <option value="pending">Pending</option>
                    <option value="suspended">Suspended</option>
                  </select>
                  <select
                    value={subscriptionFilter}
                    onChange={(e) => setSubscriptionFilter(e.target.value)}
                    className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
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
                    className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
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
                  />
                </div>
                <div className="flex flex-col items-start gap-2 md:flex-row md:items-center">
                  <div className="flex gap-2">
                    <select
                      value={subdomainSortKey}
                      onChange={(e) => setSubdomainSortKey(e.target.value as any)}
                      className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="createdAt">Sort by: Created</option>
                      <option value="villageName">Sort by: Village Name</option>
                      <option value="subdomain">Sort by: Subdomain</option>
                      <option value="status">Sort by: Status</option>
                    </select>
                    <select
                      value={subdomainSortDir}
                      onChange={(e) => setSubdomainSortDir(e.target.value as any)}
                      className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
                    >
                      <option value="asc">Asc</option>
                      <option value="desc">Desc</option>
                    </select>
                  </div>
                  <div className="flex gap-2">
                    {subdomainSearchTerm && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setSubdomainSearchTerm('')}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSubdomainStatusFilter('all');
                        setSubscriptionFilter('all');
                        setOtpBypassFilter('all');
                        setSelectedDistrictId('');
                        setSelectedSubDistrictId('');
                        setSelectedVillageId('');
                        clearSubDistricts();
                        clearVillages();
                        setSubdomainSearchTerm('');
                        setSubdomainSortKey('createdAt');
                        setSubdomainSortDir('desc');
                        setSubdomainPage(1);
                        router.replace('/super-admin?tab=subdomains', { scroll: false });
                      }}
                    >
                      Reset
                    </Button>
                  </div>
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
                          pagedSubdomains.length > 0 &&
                          pagedSubdomains.every((s) => selectedSubdomainIds.has(s.id))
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
                      {sortedSubdomains.length > 0 &&
                      sortedSubdomains.every((s) => selectedSubdomainIds.has(s.id))
                        ? 'Clear all'
                        : `Select all ${sortedSubdomains.length}`}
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
                      <SATh>गाव / Village</SATh>
                      <SATh>Subdomain</SATh>
                      <SATh>Contact</SATh>
                      <SATh>Status</SATh>
                      <SATh>Subscription</SATh>
                      <SATh>Created</SATh>
                      <SATh>Actions</SATh>
                    </tr>
                  </SAThead>
                  <tbody>
                    {pagedSubdomains.map((subdomain) => {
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
                            <p className="font-medium text-slate-900">{subdomain.villageName}</p>
                            <p className="text-xs text-slate-500">{subdomain.villageNameEn}</p>
                          </SATd>
                          <SATd>
                            <span className="font-mono text-sky-700">
                              {subdomain.subdomain}.mahagp.in
                            </span>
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
                    {pagedSubdomains.length === 0 ? (
                      <SAEmptyRow
                        colSpan={canDelete ? 8 : 7}
                        message="No subdomains found matching your criteria."
                      />
                    ) : null}
                  </tbody>
                </SATable>
              </SATableWrap>
              <SuperAdminPagination
                page={subdomainPage}
                pageSize={PAGE_SIZE}
                total={sortedSubdomains.length}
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
        subdomains={subdomains.map(s => ({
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
