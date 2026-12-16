'use client';

import { useState, useEffect, useCallback } from 'react';
import { useSession } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Download,
  X,
  ArrowUpDown,
} from 'lucide-react';
import { useVillageData } from '@/hooks/useVillageData';
import { InfiniteSelect } from '@/components/ui/infinite-select';
import { toast } from 'sonner';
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
import { SuperAdminPagination } from '@/components/admin/super-admin-pagination';

interface ActivityLog {
  id: string;
  action: string;
  model: string;
  modelId: string;
  userName: string;
  userEmail: string;
  subdomainName: string | null;
  villageName: string | null;
  districtName: string | null;
  subDistrictName: string | null;
  description: string;
  createdAt: string;
}

interface PaginationInfo {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

const ACTION_TYPES = ['CREATE', 'UPDATE', 'DELETE'];
const MODEL_TYPES = [
  'Announcement',
  'Program',
  'Gallery',
  'HeroImage',
  'Leader',
  'ProgressMetric',
  'NewsItem',
  'DailyMessage',
  'HistoryCard',
  'TimelineItem',
  'CulturalHeritage',
  'Facility',
  'Contact',
  'Department',
  'GovernmentScheme',
  'GovernmentResolution',
  'Project',
  'IncomeExpense',
  'VillageInfo',
  'HomepageSettings',
  'QRCodeSettings',
  'FooterContent',
  'DashboardMetric',
  'TeamMember',
];

export default function ActivityLogsPage() {
  const { data: session } = useSession();
  const role = (session?.user as any)?.role as string | undefined;
  const isActivityViewer = role === 'activity_viewer';
  const lockedDistrictName = String((session?.user as any)?.districtName || '');
  const lockedSubDistrictName = String((session?.user as any)?.subDistrictName || '');

  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState<'excel' | 'csv' | null>(null);
  const [pagination, setPagination] = useState<PaginationInfo>({
    total: 0,
    page: 1,
    limit: 20,
    totalPages: 0,
    hasNextPage: false,
    hasPreviousPage: false,
  });

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [userName, setUserName] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [selectedDistrictId, setSelectedDistrictId] = useState('');
  const [selectedSubDistrictId, setSelectedSubDistrictId] = useState('');
  const [selectedAction, setSelectedAction] = useState('');
  const [selectedModel, setSelectedModel] = useState('');
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const {
    districts,
    subDistricts,
    loading: villageLoading,
    pagination: villagePagination,
    fetchDistricts,
    fetchSubDistricts,
    clearSubDistricts,
  } = useVillageData();

  const [districtSearchTerm, setDistrictSearchTerm] = useState('');
  const [subDistrictSearchTerm, setSubDistrictSearchTerm] = useState('');

  const fetchLogs = useCallback(
    async (page: number = 1) => {
      setLoading(true);
      try {
        const params = new URLSearchParams();
        params.set('page', page.toString());
        params.set('limit', '20');
        params.set('sortBy', sortBy);
        params.set('sortOrder', sortOrder);

        if (startDate) params.set('startDate', startDate);
        if (endDate) params.set('endDate', endDate);
        if (userName) params.set('userName', userName);
        if (userEmail) params.set('userEmail', userEmail);
        if (selectedAction) params.set('action', selectedAction);
        if (selectedModel) params.set('model', selectedModel);

        if (!isActivityViewer) {
          const selectedDistrictName = districts.find((d) => d.id === selectedDistrictId)?.name;
          const selectedSubDistrictName = subDistricts.find(
            (sd) => sd.id === selectedSubDistrictId
          )?.name;

          if (selectedDistrictName) params.set('districtName', selectedDistrictName);
          if (selectedSubDistrictName) params.set('subDistrictName', selectedSubDistrictName);
        }

        const response = await fetch(`/api/super-admin/activity-logs?${params.toString()}`);
        if (!response.ok) {
          throw new Error('Failed to fetch activity logs');
        }

        const data = await response.json();
        setLogs(data.logs);
        setPagination(data.pagination);
      } catch (error) {
        console.error('Error fetching logs:', error);
        toast.error('Failed to fetch activity logs');
      } finally {
        setLoading(false);
      }
    },
    [
      startDate,
      endDate,
      userName,
      userEmail,
      selectedDistrictId,
      selectedSubDistrictId,
      selectedAction,
      selectedModel,
      sortBy,
      sortOrder,
      districts,
      subDistricts,
      isActivityViewer,
    ]
  );

  useEffect(() => {
    fetchLogs(1);
  }, [fetchLogs]);

  const handleExport = async (format: 'excel' | 'csv') => {
    setDownloading(format);
    try {
      const params = new URLSearchParams();
      params.set('format', format);

      if (startDate) params.set('startDate', startDate);
      if (endDate) params.set('endDate', endDate);
      if (userName) params.set('userName', userName);
      if (userEmail) params.set('userEmail', userEmail);
      if (selectedAction) params.set('action', selectedAction);
      if (selectedModel) params.set('model', selectedModel);

      if (!isActivityViewer) {
        const selectedDistrictName = districts.find((d) => d.id === selectedDistrictId)?.name;
        const selectedSubDistrictName = subDistricts.find(
          (sd) => sd.id === selectedSubDistrictId
        )?.name;

        if (selectedDistrictName) params.set('districtName', selectedDistrictName);
        if (selectedSubDistrictName) params.set('subDistrictName', selectedSubDistrictName);
      }

      const response = await fetch(`/api/super-admin/activity-logs/export?${params.toString()}`);
      if (!response.ok) {
        throw new Error('Failed to export logs');
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const extension = format === 'csv' ? 'csv' : 'xlsx';
      a.download = `activity-logs-${new Date().toISOString().split('T')[0]}.${extension}`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success(
        format === 'csv' ? 'CSV file downloaded successfully' : 'Excel file downloaded successfully'
      );
    } catch (error) {
      console.error('Error exporting logs:', error);
      toast.error('Failed to export activity logs');
    } finally {
      setDownloading(null);
    }
  };

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(column);
      setSortOrder('desc');
    }
  };

  const resetFilters = () => {
    setStartDate('');
    setEndDate('');
    setUserName('');
    setUserEmail('');
    setSelectedDistrictId('');
    setSelectedSubDistrictId('');
    setSelectedAction('');
    setSelectedModel('');
    clearSubDistricts();
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'CREATE':
        return 'bg-emerald-500 text-white';
      case 'UPDATE':
        return 'bg-sky-500 text-white';
      case 'DELETE':
        return 'bg-red-500 text-white';
      default:
        return 'bg-slate-500 text-white';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="w-full space-y-4">
      <SAPageHeader
        title="Activity Logs"
        description={
          isActivityViewer && lockedDistrictName
            ? `Showing ${logs.length} of ${pagination.total} logs · ${lockedDistrictName} / ${lockedSubDistrictName}`
            : `Showing ${logs.length} of ${pagination.total} logs`
        }
        actions={
          <>
            <Button onClick={() => handleExport('excel')} disabled={downloading !== null}>
              <Download className="mr-2 h-4 w-4" />
              {downloading === 'excel' ? 'Exporting...' : 'Export to Excel'}
            </Button>
            <Button
              variant="outline"
              onClick={() => handleExport('csv')}
              disabled={downloading !== null}
            >
              <Download className="mr-2 h-4 w-4" />
              {downloading === 'csv' ? 'Exporting...' : 'Export to CSV'}
            </Button>
          </>
        }
      />

      <SAFilters>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-500">Start Date</label>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-500">End Date</label>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-500">User Name</label>
            <Input
              placeholder="Search by name..."
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-500">User Email</label>
            <Input
              placeholder="Search by email..."
              value={userEmail}
              onChange={(e) => setUserEmail(e.target.value)}
            />
          </div>
          {isActivityViewer ? (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-500">District</label>
                <Input value={lockedDistrictName} disabled />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-500">Sub-District</label>
                <Input value={lockedSubDistrictName} disabled />
              </div>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-500">District</label>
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
                    clearSubDistricts();
                    if (value) fetchSubDistricts(value);
                  }}
                  placeholder="Select District"
                  loading={villageLoading.districts}
                  hasMore={villagePagination.districts?.hasMore || false}
                  onLoadMore={() => {
                    const nextPage = (villagePagination.districts?.page || 1) + 1;
                    if (villagePagination.districts?.hasMore) {
                      fetchDistricts(nextPage, true, districtSearchTerm);
                    }
                  }}
                  searchTerm={districtSearchTerm}
                  onSearchChange={(term) => {
                    setDistrictSearchTerm(term);
                    fetchDistricts(1, false, term);
                  }}
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-500">Sub-District</label>
                <InfiniteSelect
                  options={subDistricts.map((sd) => ({
                    id: sd.id,
                    name: sd.name,
                    nameMarathi: sd.nameMarathi,
                  }))}
                  value={selectedSubDistrictId}
                  onChange={(value) => setSelectedSubDistrictId(value)}
                  placeholder="Select Sub-District"
                  loading={villageLoading.subDistricts}
                  hasMore={villagePagination.subDistricts?.hasMore || false}
                  onLoadMore={() => {
                    if (!selectedDistrictId) return;
                    const nextPage = (villagePagination.subDistricts?.page || 1) + 1;
                    if (villagePagination.subDistricts?.hasMore) {
                      fetchSubDistricts(selectedDistrictId, nextPage, true);
                    }
                  }}
                  searchTerm={subDistrictSearchTerm}
                  onSearchChange={(term) => setSubDistrictSearchTerm(term)}
                  disabled={!selectedDistrictId}
                />
              </div>
            </>
          )}
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-500">Action</label>
            <select
              value={selectedAction}
              onChange={(e) => setSelectedAction(e.target.value)}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">All Actions</option>
              {ACTION_TYPES.map((action) => (
                <option key={action} value={action}>
                  {action}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-500">Model</label>
            <select
              value={selectedModel}
              onChange={(e) => setSelectedModel(e.target.value)}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="">All Models</option>
              {MODEL_TYPES.map((model) => (
                <option key={model} value={model}>
                  {model}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-3 flex justify-end">
          <Button variant="outline" size="sm" onClick={resetFilters}>
            <X className="mr-2 h-4 w-4" />
            Reset Filters
          </Button>
        </div>
      </SAFilters>

      {loading ? (
        <div className="flex h-40 items-center justify-center text-slate-500">Loading logs...</div>
      ) : (
        <>
          <SATableWrap>
            <SATable>
              <SAThead>
                <tr>
                  <SATh>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 uppercase"
                      onClick={() => handleSort('createdAt')}
                    >
                      Date/Time
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </SATh>
                  <SATh>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 uppercase"
                      onClick={() => handleSort('action')}
                    >
                      Action
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </SATh>
                  <SATh>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1 uppercase"
                      onClick={() => handleSort('model')}
                    >
                      Model
                      <ArrowUpDown className="h-3.5 w-3.5" />
                    </button>
                  </SATh>
                  <SATh>Description</SATh>
                  <SATh>User</SATh>
                  <SATh>Village</SATh>
                  <SATh>Location</SATh>
                </tr>
              </SAThead>
              <tbody>
                {logs.map((log) => (
                  <SATr key={log.id}>
                    <SATd className="whitespace-nowrap text-slate-500">
                      {formatDate(log.createdAt)}
                    </SATd>
                    <SATd>
                      <Badge className={getActionColor(log.action)}>{log.action}</Badge>
                    </SATd>
                    <SATd className="font-medium text-slate-800">{log.model}</SATd>
                    <SATd>{log.description}</SATd>
                    <SATd>
                      <p className="font-medium text-slate-900">{log.userName}</p>
                      <p className="text-xs text-slate-500">{log.userEmail}</p>
                    </SATd>
                    <SATd>{log.villageName || '—'}</SATd>
                    <SATd>
                      {log.districtName ? <div>{log.districtName}</div> : null}
                      {log.subDistrictName ? (
                        <div className="text-xs text-slate-500">{log.subDistrictName}</div>
                      ) : null}
                      {!log.districtName && !log.subDistrictName ? '—' : null}
                    </SATd>
                  </SATr>
                ))}
                {logs.length === 0 ? (
                  <SAEmptyRow
                    colSpan={7}
                    message="No activity logs found matching your criteria."
                  />
                ) : null}
              </tbody>
            </SATable>
          </SATableWrap>

          <SuperAdminPagination
            page={pagination.page}
            pageSize={pagination.limit}
            total={pagination.total}
            onPageChange={(page) => fetchLogs(page)}
          />
        </>
      )}
    </div>
  );
}
