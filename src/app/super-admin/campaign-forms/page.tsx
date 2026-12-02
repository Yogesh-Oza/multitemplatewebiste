'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Copy,
  FileText,
} from 'lucide-react';
import Link from 'next/link';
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

interface CampaignForm {
  id: string;
  name: string;
  nameEn: string;
  description?: string;
  formMetadata: {
    campaignName?: string;
    year?: string;
    formType?: string;
  };
  maxPossibleTotal: number;
  isActive: boolean;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
  sections: any[];
  submissions: any[];
  _count: {
    sections: number;
    submissions: number;
  };
}

export default function CampaignFormsPage() {
  const [forms, setForms] = useState<CampaignForm[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    pages: 0,
  });

  const fetchForms = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: pagination.page.toString(),
        limit: pagination.limit.toString(),
        ...(searchTerm && { search: searchTerm }),
        ...(statusFilter && { status: statusFilter }),
      });

      const response = await fetch(`/api/super-admin/campaign-forms?${params}`);
      const data = await response.json();

      if (response.ok) {
        setForms(data.forms);
        setPagination(data.pagination);
      } else {
        toast.error(data.error || 'Failed to fetch forms');
      }
    } catch (error) {
      console.error('Error fetching forms:', error);
      toast.error('Failed to fetch forms');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForms();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pagination.page, searchTerm, statusFilter]);

  const handleDelete = async (formId: string, formName: string) => {
    if (!confirm(`Are you sure you want to delete "${formName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      const response = await fetch(`/api/super-admin/campaign-forms/${formId}`, {
        method: 'DELETE',
      });

      if (response.ok) {
        toast.success('Form deleted successfully');
        fetchForms();
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to delete form');
      }
    } catch (error) {
      console.error('Error deleting form:', error);
      toast.error('Failed to delete form');
    }
  };

  const handleDuplicate = async (form: CampaignForm) => {
    try {
      const response = await fetch('/api/super-admin/campaign-forms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `${form.name} (Copy)`,
          nameEn: `${form.nameEn} (Copy)`,
          description: form.description,
          descriptionEn: form.description,
          formMetadata: form.formMetadata,
          maxPossibleTotal: form.maxPossibleTotal,
          isActive: false,
          isDefault: false,
        }),
      });

      if (response.ok) {
        toast.success('Form duplicated successfully');
        fetchForms();
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to duplicate form');
      }
    } catch (error) {
      console.error('Error duplicating form:', error);
      toast.error('Failed to duplicate form');
    }
  };

  const getStatusBadge = (form: CampaignForm) => {
    if (form.isDefault) {
      return <Badge className="bg-emerald-100 text-emerald-800">Default</Badge>;
    }
    if (form.isActive) {
      return <Badge className="bg-sky-100 text-sky-800">Active</Badge>;
    }
    return <Badge className="bg-slate-100 text-slate-700">Inactive</Badge>;
  };

  return (
    <div className="w-full space-y-4">
      <SAPageHeader
        title="Campaign Forms"
        description="Manage campaign forms for village evaluation"
        actions={
          <Link href="/super-admin/campaign-forms/builder/new">
            <Button className="bg-emerald-600 hover:bg-emerald-700">
              <Plus className="mr-2 h-4 w-4" />
              Create New Form
            </Button>
          </Link>
        }
      />

      <SAFilters>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <Input
              placeholder="Search forms..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setPagination((prev) => ({ ...prev, page: 1 }));
              }}
              className="pl-10"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPagination((prev) => ({ ...prev, page: 1 }));
            }}
            className="rounded-md border border-slate-200 bg-white px-3 py-2 text-sm"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </div>
      </SAFilters>

      {loading ? (
        <div className="flex h-40 items-center justify-center text-slate-500">Loading forms...</div>
      ) : (
        <>
          <SATableWrap>
            <SATable>
              <SAThead>
                <tr>
                  <SATh>Form</SATh>
                  <SATh>Campaign</SATh>
                  <SATh>Year</SATh>
                  <SATh>Sections</SATh>
                  <SATh>Submissions</SATh>
                  <SATh>Status</SATh>
                  <SATh>Actions</SATh>
                </tr>
              </SAThead>
              <tbody>
                {forms.map((form) => (
                  <SATr key={form.id}>
                    <SATd>
                      <p className="font-medium text-slate-900">{form.name}</p>
                      <p className="text-xs text-slate-500">{form.nameEn}</p>
                    </SATd>
                    <SATd>{form.formMetadata.campaignName || '—'}</SATd>
                    <SATd>{form.formMetadata.year || '—'}</SATd>
                    <SATd>{form._count.sections}</SATd>
                    <SATd>{form._count.submissions}</SATd>
                    <SATd>{getStatusBadge(form)}</SATd>
                    <SATd>
                      <div className="flex gap-2">
                        <Link href={`/super-admin/campaign-forms/builder/${form.id}`}>
                          <Button variant="outline" size="sm">
                            <Edit className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleDuplicate(form)}
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          className="text-red-600"
                          onClick={() => handleDelete(form.id, form.name)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </SATd>
                  </SATr>
                ))}
                {forms.length === 0 ? (
                  <SAEmptyRow
                    colSpan={7}
                    message="No campaign forms yet. Create your first form."
                  />
                ) : null}
              </tbody>
            </SATable>
          </SATableWrap>

          <SuperAdminPagination
            page={pagination.page}
            pageSize={pagination.limit}
            total={pagination.total}
            onPageChange={(page) => setPagination((prev) => ({ ...prev, page }))}
          />

          {forms.length === 0 ? (
            <div className="flex justify-center">
              <Link href="/super-admin/campaign-forms/builder/new">
                <Button variant="outline">
                  <FileText className="mr-2 h-4 w-4" />
                  Create First Form
                </Button>
              </Link>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
