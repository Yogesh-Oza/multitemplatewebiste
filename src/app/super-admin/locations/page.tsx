'use client';

import { useCallback, useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { toast } from 'sonner';
import { MapPin, Plus } from 'lucide-react';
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

  // Form: district
  const [districtForm, setDistrictForm] = useState({ name: '', nameMarathi: '' });
  const [savingDistrict, setSavingDistrict] = useState(false);

  // Form: sub-district
  const [subDistrictDistrictId, setSubDistrictDistrictId] = useState('');
  const [subDistrictForm, setSubDistrictForm] = useState({ name: '', nameMarathi: '' });
  const [savingSubDistrict, setSavingSubDistrict] = useState(false);

  // Form: village
  const [villageDistrictId, setVillageDistrictId] = useState('');
  const [villageSubDistrictId, setVillageSubDistrictId] = useState('');
  const [villageForm, setVillageForm] = useState({ name: '', nameMarathi: '' });
  const [savingVillage, setSavingVillage] = useState(false);

  // Lists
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

  const loadDistrictList = useCallback(async (page = 1, search = listDistrictSearch) => {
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
  }, [listDistrictSearch]);

  const loadSubDistrictList = useCallback(
    async (districtId: string, page = 1) => {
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
    },
    []
  );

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
    loadDistrictList(1);
  }, [loadDistrictList]);

  // Debounced district search for InfiniteSelect (forms)
  useEffect(() => {
    const t = setTimeout(() => {
      fetchDistricts(1, false, districtSearchTerm);
    }, 300);
    return () => clearTimeout(t);
  }, [districtSearchTerm, fetchDistricts]);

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
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create village');
    } finally {
      setSavingVillage(false);
    }
  };

  return (
    <div className="w-full space-y-4 pb-20">
      <SAPageHeader
        title="Locations"
        description="Add districts, sub-districts, and villages used in registration dropdowns"
      />

      {!canEdit ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          View-only: login as full super_admin to add locations.
        </p>
      ) : null}

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="district">District</TabsTrigger>
          <TabsTrigger value="subdistrict">Sub-district</TabsTrigger>
          <TabsTrigger value="village">Village</TabsTrigger>
        </TabsList>

        <TabsContent value="district" className="space-y-4">
          <SACard className="p-5">
            <div className="mb-4 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-semibold text-slate-900">Add district</h2>
            </div>
            <form onSubmit={handleCreateDistrict} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="district-name">Name (English)</Label>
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
                <Label htmlFor="district-name-mr">Name (Marathi)</Label>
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
                  {savingDistrict ? 'Saving…' : 'Add district'}
                </Button>
              </div>
            </form>
          </SACard>

          <SACard className="p-5">
            <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Districts</h2>
              <div className="flex gap-2">
                <Input
                  value={listDistrictSearch}
                  onChange={(e) => setListDistrictSearch(e.target.value)}
                  placeholder="Search districts…"
                  className="w-56"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => loadDistrictList(1, listDistrictSearch)}
                >
                  Search
                </Button>
              </div>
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
                        <SATd>{d.name}</SATd>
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
            <div className="mb-4 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-semibold text-slate-900">Add sub-district</h2>
            </div>
            <form onSubmit={handleCreateSubDistrict} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2 sm:col-span-2">
                <Label>District</Label>
                <InfiniteSelect
                  options={districts}
                  value={subDistrictDistrictId}
                  onChange={(id) => {
                    setSubDistrictDistrictId(id);
                    clearSubDistricts();
                    if (id) fetchSubDistricts(id, 1, false);
                  }}
                  placeholder="Select district"
                  loading={villageLoading.districts}
                  hasMore={!!pagination.districts?.hasMore}
                  onLoadMore={handleDistrictLoadMore}
                  searchTerm={districtSearchTerm}
                  onSearchChange={setDistrictSearchTerm}
                  disabled={!canEdit || savingSubDistrict}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="sd-name">Name (English)</Label>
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
                <Label htmlFor="sd-name-mr">Name (Marathi)</Label>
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
                  {savingSubDistrict ? 'Saving…' : 'Add sub-district'}
                </Button>
              </div>
            </form>
          </SACard>

          <SACard className="p-5">
            <div className="mb-4 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">Sub-districts</h2>
              <div className="max-w-md">
                <Label className="mb-2 block">Filter by district</Label>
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
                    <SAEmptyRow colSpan={3} message="Select a district to view sub-districts" />
                  ) : loadingSubDistricts ? (
                    <SAEmptyRow colSpan={3} message="Loading…" />
                  ) : subDistrictRows.length === 0 ? (
                    <SAEmptyRow colSpan={3} message="No sub-districts found" />
                  ) : (
                    subDistrictRows.map((sd) => (
                      <SATr key={sd.id}>
                        <SATd>{sd.name}</SATd>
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
            <div className="mb-4 flex items-center gap-2">
              <MapPin className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-semibold text-slate-900">Add village</h2>
            </div>
            <form onSubmit={handleCreateVillage} className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>District</Label>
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
                  placeholder="Select district"
                  loading={villageLoading.districts}
                  hasMore={!!pagination.districts?.hasMore}
                  onLoadMore={handleDistrictLoadMore}
                  searchTerm={districtSearchTerm}
                  onSearchChange={setDistrictSearchTerm}
                  disabled={!canEdit || savingVillage}
                />
              </div>
              <div className="space-y-2">
                <Label>Sub-district</Label>
                <InfiniteSelect
                  options={subDistricts}
                  value={villageSubDistrictId}
                  onChange={(id) => {
                    setVillageSubDistrictId(id);
                    clearVillages();
                    if (id) fetchVillages(id, undefined, 1, false);
                  }}
                  placeholder="Select sub-district"
                  loading={villageLoading.subDistricts}
                  hasMore={!!pagination.subDistricts?.hasMore}
                  onLoadMore={() => handleSubDistrictLoadMore(villageDistrictId)}
                  searchTerm={subDistrictSearchTerm}
                  onSearchChange={setSubDistrictSearchTerm}
                  disabled={!canEdit || savingVillage || !villageDistrictId}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="v-name">Name (English)</Label>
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
                <Label htmlFor="v-name-mr">Name (Marathi)</Label>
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
                  {savingVillage ? 'Saving…' : 'Add village'}
                </Button>
              </div>
            </form>
          </SACard>

          <SACard className="p-5">
            <div className="mb-4 space-y-3">
              <h2 className="text-sm font-semibold text-slate-900">Villages</h2>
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
                    placeholder="Select sub-district"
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
                    <SAEmptyRow colSpan={2} message="Select a sub-district to view villages" />
                  ) : loadingVillages ? (
                    <SAEmptyRow colSpan={2} message="Loading…" />
                  ) : villageRows.length === 0 ? (
                    <SAEmptyRow colSpan={2} message="No villages found" />
                  ) : (
                    villageRows.map((v) => (
                      <SATr key={v.id}>
                        <SATd>{v.name}</SATd>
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
