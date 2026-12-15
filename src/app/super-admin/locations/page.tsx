'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { toast } from 'sonner';
import { Download, Loader2, MapPin, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { InfiniteSelect } from '@/components/ui/infinite-select';
import {
  SACard,
  SAEmptyRow,
  SAPageHeader,
  SATable,
  SATableWrap,
  SATd,
  SATh,
  SAThead,
  SATr,
} from '@/components/admin/super-admin-ui';
import { SuperAdminPagination } from '@/components/admin/super-admin-pagination';
import { useVillageData } from '@/hooks/useVillageData';

type DistrictRow = {
  id: string;
  name: string;
  nameMarathi: string;
  createdAt: string;
  _count?: { subDistricts: number };
};

type SubDistrictRow = {
  id: string;
  name: string;
  nameMarathi: string;
  districtId: string;
  createdAt: string;
  _count?: { villages: number };
};

type VillageRow = {
  id: string;
  name: string;
  nameMarathi: string;
  subDistrictId: string;
  createdAt: string;
};

type Stats = {
  districts: number;
  subDistricts: number;
  villages: number;
};

export default function SuperAdminLocationsPage() {
  const { data: session } = useSession();
  const canEdit = (session?.user as { role?: string } | undefined)?.role === 'super_admin';

  const {
    districts,
    subDistricts,
    loading: villageLoading,
    pagination,
    fetchDistricts,
    fetchSubDistricts,
    fetchVillages,
    clearSubDistricts,
    clearVillages,
  } = useVillageData();

  const [activeTab, setActiveTab] = useState('district');
  const [districtSearchTerm, setDistrictSearchTerm] = useState('');
  const [subDistrictSearchTerm, setSubDistrictSearchTerm] = useState('');
  const [listDistrictSearch, setListDistrictSearch] = useState('');
  const [stats, setStats] = useState<Stats | null>(null);
  const [exporting, setExporting] = useState(false);

  const [districtForm, setDistrictForm] = useState({ name: '', nameMarathi: '' });
  const [savingDistrict, setSavingDistrict] = useState(false);

  const [subDistrictDistrictId, setSubDistrictDistrictId] = useState('');
  const [subDistrictForm, setSubDistrictForm] = useState({ name: '', nameMarathi: '' });
  const [savingSubDistrict, setSavingSubDistrict] = useState(false);

  const [villageDistrictId, setVillageDistrictId] = useState('');
  const [villageSubDistrictId, setVillageSubDistrictId] = useState('');
  const [villageForm, setVillageForm] = useState({ name: '', nameMarathi: '' });
  const [savingVillage, setSavingVillage] = useState(false);

  const [districtRows, setDistrictRows] = useState<DistrictRow[]>([]);
  const [districtPage, setDistrictPage] = useState(1);
  const [districtTotal, setDistrictTotal] = useState(0);
  const [loadingDistricts, setLoadingDistricts] = useState(false);

  const [listDistrictId, setListDistrictId] = useState('');
  const [subDistrictRows, setSubDistrictRows] = useState<SubDistrictRow[]>([]);
  const [subDistrictPage, setSubDistrictPage] = useState(1);
  const [subDistrictTotal, setSubDistrictTotal] = useState(0);
  const [loadingSubDistricts, setLoadingSubDistricts] = useState(false);

  const [listSubDistrictId, setListSubDistrictId] = useState('');
  const [villageRows, setVillageRows] = useState<VillageRow[]>([]);
  const [villagePage, setVillagePage] = useState(1);
  const [villageTotal, setVillageTotal] = useState(0);
  const [loadingVillages, setLoadingVillages] = useState(false);

  const refreshStats = useCallback(async () => {
    try {
      const res = await fetch('/api/super-admin/locations/stats');
      if (!res.ok) return;
      const data = await res.json();
      setStats(data);
    } catch {
      // ignore
    }
  }, []);

  const loadDistrictList = useCallback(
    async (page = 1, search = listDistrictSearch) => {
      setLoadingDistricts(true);
      try {
        const params = new URLSearchParams({
          page: String(page),
          limit: '15',
        });
        if (search.trim()) params.set('search', search.trim());
        const res = await fetch(`/api/super-admin/locations/districts?${params}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load districts');
        setDistrictRows(data.data || []);
        setDistrictTotal(data.pagination?.total || 0);
        setDistrictPage(page);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'Failed to load districts');
      } finally {
        setLoadingDistricts(false);
      }
    },
    [listDistrictSearch]
  );

  const loadSubDistrictList = useCallback(async (districtId: string, page = 1) => {
    if (!districtId) {
      setSubDistrictRows([]);
      setSubDistrictTotal(0);
      return;
    }
    setLoadingSubDistricts(true);
    try {
      const params = new URLSearchParams({
        districtId,
        page: String(page),
        limit: '15',
      });
      const res = await fetch(`/api/super-admin/locations/subdistricts?${params}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load sub-districts');
      setSubDistrictRows(data.data || []);
      setSubDistrictTotal(data.pagination?.total || 0);
      setSubDistrictPage(page);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load sub-districts');
    } finally {
      setLoadingSubDistricts(false);
    }
  }, []);

  const loadVillageList = useCallback(async (subDistrictId: string, page = 1) => {
    if (!subDistrictId) {
      setVillageRows([]);
      setVillageTotal(0);
      return;
    }
    setLoadingVillages(true);
    try {
      const params = new URLSearchParams({
        subDistrictId,
        page: String(page),
        limit: '15',
      });
      const res = await fetch(`/api/super-admin/locations/villages?${params}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load villages');
      setVillageRows(data.data || []);
      setVillageTotal(data.pagination?.total || 0);
      setVillagePage(page);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load villages');
    } finally {
      setLoadingVillages(false);
    }
  }, []);

  useEffect(() => {
    refreshStats();
  }, [refreshStats]);

  useEffect(() => {
    const t = setTimeout(() => {
      fetchDistricts(1, false, districtSearchTerm);
    }, 300);
    return () => clearTimeout(t);
  }, [districtSearchTerm, fetchDistricts]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadDistrictList(1, listDistrictSearch);
    }, 400);
    return () => clearTimeout(t);
  }, [listDistrictSearch, loadDistrictList]);

  const handleDistrictLoadMore = () => {
    if (pagination.districts?.hasMore && !villageLoading.districts) {
      fetchDistricts((pagination.districts?.page || 1) + 1, true, districtSearchTerm);
    }
  };

  const handleSubDistrictLoadMore = (districtId: string) => {
    if (pagination.subDistricts?.hasMore && !villageLoading.subDistricts) {
      fetchSubDistricts(districtId, (pagination.subDistricts?.page || 1) + 1, true);
    }
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const res = await fetch('/api/super-admin/locations/export');
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Export failed');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `locations-all-${new Date().toISOString().split('T')[0]}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success('Excel ready — Districts, Sub-districts, and Villages');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  const handleCreateDistrict = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) {
      toast.error('Only full super_admin can add locations');
      return;
    }
    setSavingDistrict(true);
    try {
      const res = await fetch('/api/super-admin/locations/districts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(districtForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create district');
      toast.success(`District added: ${data.district.name}`);
      setDistrictForm({ name: '', nameMarathi: '' });
      await loadDistrictList(1);
      fetchDistricts(1, false, districtSearchTerm);
      refreshStats();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create district');
    } finally {
      setSavingDistrict(false);
    }
  };

  const handleCreateSubDistrict = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) {
      toast.error('Only full super_admin can add locations');
      return;
    }
    if (!subDistrictDistrictId) {
      toast.error('Select a district first');
      return;
    }
    setSavingSubDistrict(true);
    try {
      const res = await fetch('/api/super-admin/locations/subdistricts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...subDistrictForm,
          districtId: subDistrictDistrictId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create sub-district');
      toast.success(`Sub-district added: ${data.subDistrict.name}`);
      setSubDistrictForm({ name: '', nameMarathi: '' });
      if (listDistrictId === subDistrictDistrictId) {
        await loadSubDistrictList(subDistrictDistrictId, 1);
      }
      fetchSubDistricts(subDistrictDistrictId, 1, false);
      refreshStats();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create sub-district');
    } finally {
      setSavingSubDistrict(false);
    }
  };

  const handleCreateVillage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEdit) {
      toast.error('Only full super_admin can add locations');
      return;
    }
    if (!villageSubDistrictId) {
      toast.error('Select a sub-district first');
      return;
    }
    setSavingVillage(true);
    try {
      const res = await fetch('/api/super-admin/locations/villages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...villageForm,
          subDistrictId: villageSubDistrictId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create village');
      toast.success(`Village added: ${data.village.name}`);
      setVillageForm({ name: '', nameMarathi: '' });
      if (listSubDistrictId === villageSubDistrictId) {
        await loadVillageList(villageSubDistrictId, 1);
      }
      fetchVillages(villageSubDistrictId, undefined, 1, false);
      refreshStats();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create village');
    } finally {
      setSavingVillage(false);
    }
  };

  return (
    <div className="w-full space-y-5 pb-20">
      <SAPageHeader
        title="Locations"
        description="Manage district → sub-district (taluka) → village lists used in registration dropdowns"
        actions={
          <Button
            type="button"
            variant="outline"
            onClick={handleExportExcel}
            disabled={exporting}
          >
            {exporting ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <Download className="mr-2 h-4 w-4" />
            )}
            {exporting ? 'Building Excel…' : 'Export all to Excel'}
          </Button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <SACard className="p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Districts</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">
            {stats?.districts ?? '—'}
          </p>
        </SACard>
        <SACard className="p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            Sub-districts / Taluka
          </p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">
            {stats?.subDistricts ?? '—'}
          </p>
        </SACard>
        <SACard className="p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Villages</p>
          <p className="mt-1 text-2xl font-semibold text-slate-900">
            {stats?.villages ?? '—'}
          </p>
        </SACard>
      </div>

      <SACard className="border-emerald-200 bg-emerald-50/60 p-4">
        <p className="text-sm font-semibold text-emerald-900">How to add (simple order)</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-emerald-900/90">
          <li>
            <strong>District</strong> — add the district first (e.g. Pune / पुणे)
          </li>
          <li>
            <strong>Sub-district</strong> — choose that district, then add taluka (e.g. Haveli)
          </li>
          <li>
            <strong>Village</strong> — choose district + sub-district, then add village
          </li>
        </ol>
        <p className="mt-2 text-xs text-emerald-800">
          New names appear immediately in registration dropdowns. Use{' '}
          <strong>Export all to Excel</strong> for one file (3 sheets). With ~45k
          villages it may take about 20–40 seconds.
        </p>
      </SACard>

      {!canEdit ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          View-only mode: login as full super_admin to add locations. Export still works.
        </p>
      ) : null}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="h-auto flex-wrap gap-1">
          <TabsTrigger value="district">1. District</TabsTrigger>
          <TabsTrigger value="subdistrict">2. Sub-district</TabsTrigger>
          <TabsTrigger value="village">3. Village</TabsTrigger>
        </TabsList>

        <TabsContent value="district" className="space-y-4">
          <SACard className="p-5">
            <div className="mb-1 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-emerald-600" />
              <h2 className="text-base font-semibold text-slate-900">Add a new district</h2>
            </div>
            <p className="mb-4 text-sm text-slate-500">
              Enter English and Marathi names. Example: Pune / पुणे
            </p>
            <form onSubmit={handleCreateDistrict} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="district-name">English name *</Label>
                <Input
                  id="district-name"
                  value={districtForm.name}
                  onChange={(e) =>
                    setDistrictForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g. Pune"
                  required
                  disabled={!canEdit || savingDistrict}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="district-name-mr">Marathi name *</Label>
                <Input
                  id="district-name-mr"
                  value={districtForm.nameMarathi}
                  onChange={(e) =>
                    setDistrictForm((prev) => ({ ...prev, nameMarathi: e.target.value }))
                  }
                  placeholder="उदा. पुणे"
                  required
                  disabled={!canEdit || savingDistrict}
                />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" disabled={!canEdit || savingDistrict}>
                  <Plus className="mr-2 h-4 w-4" />
                  {savingDistrict ? 'Adding…' : 'Add district'}
                </Button>
              </div>
            </form>
          </SACard>

          <SACard className="p-5">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">All districts</h2>
                <p className="text-sm text-slate-500">{districtTotal} total</p>
              </div>
              <Input
                value={listDistrictSearch}
                onChange={(e) => setListDistrictSearch(e.target.value)}
                placeholder="Type to search districts…"
                className="w-full sm:w-64"
              />
            </div>
            <SATableWrap>
              <SATable>
                <SAThead>
                  <tr>
                    <SATh>English</SATh>
                    <SATh>Marathi</SATh>
                    <SATh>Sub-districts</SATh>
                  </tr>
                </SAThead>
                <tbody>
                  {loadingDistricts ? (
                    <SAEmptyRow colSpan={3} message="Loading…" />
                  ) : districtRows.length === 0 ? (
                    <SAEmptyRow colSpan={3} message="No districts found" />
                  ) : (
                    districtRows.map((d) => (
                      <SATr key={d.id}>
                        <SATd className="font-medium">{d.name}</SATd>
                        <SATd>{d.nameMarathi}</SATd>
                        <SATd>{d._count?.subDistricts ?? '—'}</SATd>
                      </SATr>
                    ))
                  )}
                </tbody>
              </SATable>
            </SATableWrap>
            <div className="mt-4">
              <SuperAdminPagination
                page={districtPage}
                pageSize={15}
                total={districtTotal}
                onPageChange={(p) => loadDistrictList(p)}
              />
            </div>
          </SACard>
        </TabsContent>

        <TabsContent value="subdistrict" className="space-y-4">
          <SACard className="p-5">
            <div className="mb-1 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-emerald-600" />
              <h2 className="text-base font-semibold text-slate-900">
                Add a sub-district (taluka)
              </h2>
            </div>
            <p className="mb-4 text-sm text-slate-500">
              First select the parent district, then enter English and Marathi names.
            </p>
            <form onSubmit={handleCreateSubDistrict} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label>Parent district *</Label>
                <InfiniteSelect
                  options={districts}
                  value={subDistrictDistrictId}
                  onChange={(id) => {
                    setSubDistrictDistrictId(id);
                    clearSubDistricts();
                    if (id) fetchSubDistricts(id, 1, false);
                  }}
                  placeholder="Search and select district"
                  loading={villageLoading.districts}
                  hasMore={!!pagination.districts?.hasMore}
                  onLoadMore={handleDistrictLoadMore}
                  searchTerm={districtSearchTerm}
                  onSearchChange={setDistrictSearchTerm}
                  disabled={!canEdit || savingSubDistrict}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sd-name">English name *</Label>
                <Input
                  id="sd-name"
                  value={subDistrictForm.name}
                  onChange={(e) =>
                    setSubDistrictForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g. Haveli"
                  required
                  disabled={!canEdit || savingSubDistrict}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sd-name-mr">Marathi name *</Label>
                <Input
                  id="sd-name-mr"
                  value={subDistrictForm.nameMarathi}
                  onChange={(e) =>
                    setSubDistrictForm((prev) => ({ ...prev, nameMarathi: e.target.value }))
                  }
                  placeholder="उदा. हवेली"
                  required
                  disabled={!canEdit || savingSubDistrict}
                />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" disabled={!canEdit || savingSubDistrict}>
                  <Plus className="mr-2 h-4 w-4" />
                  {savingSubDistrict ? 'Adding…' : 'Add sub-district'}
                </Button>
              </div>
            </form>
          </SACard>

          <SACard className="p-5">
            <div className="mb-4 space-y-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Browse sub-districts</h2>
                <p className="text-sm text-slate-500">
                  Pick a district to see its talukas
                </p>
              </div>
              <div className="max-w-md">
                <Label className="mb-2 block">District</Label>
                <InfiniteSelect
                  options={districts}
                  value={listDistrictId}
                  onChange={(id) => {
                    setListDistrictId(id);
                    setListSubDistrictId('');
                    setVillageRows([]);
                    loadSubDistrictList(id, 1);
                  }}
                  placeholder="Select district to list"
                  loading={villageLoading.districts}
                  hasMore={!!pagination.districts?.hasMore}
                  onLoadMore={handleDistrictLoadMore}
                  searchTerm={districtSearchTerm}
                  onSearchChange={setDistrictSearchTerm}
                />
              </div>
            </div>
            <SATableWrap>
              <SATable>
                <SAThead>
                  <tr>
                    <SATh>English</SATh>
                    <SATh>Marathi</SATh>
                    <SATh>Villages</SATh>
                  </tr>
                </SAThead>
                <tbody>
                  {!listDistrictId ? (
                    <SAEmptyRow colSpan={3} message="Select a district above to view sub-districts" />
                  ) : loadingSubDistricts ? (
                    <SAEmptyRow colSpan={3} message="Loading…" />
                  ) : subDistrictRows.length === 0 ? (
                    <SAEmptyRow colSpan={3} message="No sub-districts in this district yet" />
                  ) : (
                    subDistrictRows.map((sd) => (
                      <SATr key={sd.id}>
                        <SATd className="font-medium">{sd.name}</SATd>
                        <SATd>{sd.nameMarathi}</SATd>
                        <SATd>{sd._count?.villages ?? '—'}</SATd>
                      </SATr>
                    ))
                  )}
                </tbody>
              </SATable>
            </SATableWrap>
            {listDistrictId ? (
              <div className="mt-4">
                <SuperAdminPagination
                  page={subDistrictPage}
                  pageSize={15}
                  total={subDistrictTotal}
                  onPageChange={(p) => loadSubDistrictList(listDistrictId, p)}
                />
              </div>
            ) : null}
          </SACard>
        </TabsContent>

        <TabsContent value="village" className="space-y-4">
          <SACard className="p-5">
            <div className="mb-1 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-emerald-600" />
              <h2 className="text-base font-semibold text-slate-900">Add a village</h2>
            </div>
            <p className="mb-4 text-sm text-slate-500">
              Select district → sub-district, then enter village names in English and Marathi.
            </p>
            <form onSubmit={handleCreateVillage} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>District *</Label>
                <InfiniteSelect
                  options={districts}
                  value={villageDistrictId}
                  onChange={(id) => {
                    setVillageDistrictId(id);
                    setVillageSubDistrictId('');
                    clearSubDistricts();
                    clearVillages();
                    if (id) fetchSubDistricts(id, 1, false);
                  }}
                  placeholder="Search and select district"
                  loading={villageLoading.districts}
                  hasMore={!!pagination.districts?.hasMore}
                  onLoadMore={handleDistrictLoadMore}
                  searchTerm={districtSearchTerm}
                  onSearchChange={setDistrictSearchTerm}
                  disabled={!canEdit || savingVillage}
                />
              </div>
              <div className="space-y-2">
                <Label>Sub-district *</Label>
                <InfiniteSelect
                  options={subDistricts}
                  value={villageSubDistrictId}
                  onChange={(id) => {
                    setVillageSubDistrictId(id);
                    clearVillages();
                    if (id) fetchVillages(id, undefined, 1, false);
                  }}
                  placeholder={
                    villageDistrictId
                      ? 'Search and select sub-district'
                      : 'Select district first'
                  }
                  loading={villageLoading.subDistricts}
                  hasMore={!!pagination.subDistricts?.hasMore}
                  onLoadMore={() => handleSubDistrictLoadMore(villageDistrictId)}
                  searchTerm={subDistrictSearchTerm}
                  onSearchChange={setSubDistrictSearchTerm}
                  disabled={!canEdit || savingVillage || !villageDistrictId}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="v-name">English name *</Label>
                <Input
                  id="v-name"
                  value={villageForm.name}
                  onChange={(e) =>
                    setVillageForm((prev) => ({ ...prev, name: e.target.value }))
                  }
                  placeholder="e.g. Manjari"
                  required
                  disabled={!canEdit || savingVillage}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="v-name-mr">Marathi name *</Label>
                <Input
                  id="v-name-mr"
                  value={villageForm.nameMarathi}
                  onChange={(e) =>
                    setVillageForm((prev) => ({ ...prev, nameMarathi: e.target.value }))
                  }
                  placeholder="उदा. मांजरी"
                  required
                  disabled={!canEdit || savingVillage}
                />
              </div>
              <div className="sm:col-span-2">
                <Button type="submit" disabled={!canEdit || savingVillage}>
                  <Plus className="mr-2 h-4 w-4" />
                  {savingVillage ? 'Adding…' : 'Add village'}
                </Button>
              </div>
            </form>
          </SACard>

          <SACard className="p-5">
            <div className="mb-4 space-y-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Browse villages</h2>
                <p className="text-sm text-slate-500">
                  Select district and sub-district to view villages
                </p>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <Label className="mb-2 block">District</Label>
                  <InfiniteSelect
                    options={districts}
                    value={listDistrictId}
                    onChange={(id) => {
                      setListDistrictId(id);
                      setListSubDistrictId('');
                      setVillageRows([]);
                      clearSubDistricts();
                      clearVillages();
                      if (id) {
                        fetchSubDistricts(id, 1, false);
                        loadSubDistrictList(id, 1);
                      }
                    }}
                    placeholder="Select district"
                    loading={villageLoading.districts}
                    hasMore={!!pagination.districts?.hasMore}
                    onLoadMore={handleDistrictLoadMore}
                    searchTerm={districtSearchTerm}
                    onSearchChange={setDistrictSearchTerm}
                  />
                </div>
                <div>
                  <Label className="mb-2 block">Sub-district</Label>
                  <InfiniteSelect
                    options={subDistricts}
                    value={listSubDistrictId}
                    onChange={(id) => {
                      setListSubDistrictId(id);
                      loadVillageList(id, 1);
                    }}
                    placeholder={
                      listDistrictId ? 'Select sub-district' : 'Select district first'
                    }
                    loading={villageLoading.subDistricts}
                    hasMore={!!pagination.subDistricts?.hasMore}
                    onLoadMore={() => handleSubDistrictLoadMore(listDistrictId)}
                    searchTerm={subDistrictSearchTerm}
                    onSearchChange={setSubDistrictSearchTerm}
                    disabled={!listDistrictId}
                  />
                </div>
              </div>
            </div>
            <SATableWrap>
              <SATable>
                <SAThead>
                  <tr>
                    <SATh>English</SATh>
                    <SATh>Marathi</SATh>
                  </tr>
                </SAThead>
                <tbody>
                  {!listSubDistrictId ? (
                    <SAEmptyRow
                      colSpan={2}
                      message="Select district and sub-district above to view villages"
                    />
                  ) : loadingVillages ? (
                    <SAEmptyRow colSpan={2} message="Loading…" />
                  ) : villageRows.length === 0 ? (
                    <SAEmptyRow colSpan={2} message="No villages in this sub-district yet" />
                  ) : (
                    villageRows.map((v) => (
                      <SATr key={v.id}>
                        <SATd className="font-medium">{v.name}</SATd>
                        <SATd>{v.nameMarathi}</SATd>
                      </SATr>
                    ))
                  )}
                </tbody>
              </SATable>
            </SATableWrap>
            {listSubDistrictId ? (
              <div className="mt-4">
                <SuperAdminPagination
                  page={villagePage}
                  pageSize={15}
                  total={villageTotal}
                  onPageChange={(p) => loadVillageList(listSubDistrictId, p)}
                />
              </div>
            ) : null}
          </SACard>
        </TabsContent>
      </Tabs>
    </div>
  );
}
