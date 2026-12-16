'use client';

import { useState, useEffect } from 'react';
import { useSession } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  X,
  Eye,
  Edit,
  Save,
  UserPlus,
  AlertTriangle,
} from 'lucide-react';
import ConfirmationModal from './confirmation-modal';
import { useVillageData } from '@/hooks/useVillageData';
import { InfiniteSelect } from '@/components/ui/infinite-select';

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

interface UserManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  mode: 'view' | 'edit' | 'add';
  user?: AdminUser | null;
  onUserUpdated: () => void;
  subdomains: Array<{ id: string; subdomain: string; villageName: string; status: string }>;
}

const PLATFORM_CREATE_ROLES = [
  { value: 'super_admin', label: 'Super Admin' },
  { value: 'super_admin_viewer', label: 'Super Admin Viewer' },
  { value: 'activity_viewer', label: 'Activity Viewer' },
];

export default function UserManagementModal({
  isOpen,
  onClose,
  mode,
  user,
  onUserUpdated,
  subdomains,
}: UserManagementModalProps) {
  const { data: session } = useSession();
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    role: 'activity_viewer',
    isActive: true,
    subdomainId: '',
    districtId: '',
    districtName: '',
    subDistrictId: '',
    subDistrictName: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showDeleteConfirmation, setShowDeleteConfirmation] = useState(false);
  const [districtSearchTerm, setDistrictSearchTerm] = useState('');
  const [subDistrictSearchTerm, setSubDistrictSearchTerm] = useState('');

  const {
    districts,
    subDistricts,
    loading: villageLoading,
    pagination: villagePagination,
    fetchDistricts,
    fetchSubDistricts,
    clearSubDistricts,
  } = useVillageData();

  const currentUserRole = (session?.user as any)?.role;
  const canDeleteUser = currentUserRole === 'super_admin';
  const isRestrictedUser =
    user?.role === 'super_admin' || user?.role === 'super_admin_viewer';
  const isActivityViewerRole = formData.role === 'activity_viewer';
  const isVillageRole = formData.role === 'admin' || formData.role === 'editor';

  useEffect(() => {
    if (mode === 'edit' && user) {
      setFormData({
        username: user.username,
        email: user.email,
        password: '',
        role: user.role,
        isActive: user.isActive,
        subdomainId: user.subdomainId || '',
        districtId: user.districtId || '',
        districtName: user.districtName || '',
        subDistrictId: user.subDistrictId || '',
        subDistrictName: user.subDistrictName || '',
      });
      if (user.role === 'activity_viewer' && user.districtId) {
        fetchSubDistricts(user.districtId);
      }
    } else if (mode === 'add') {
      setFormData({
        username: '',
        email: '',
        password: '',
        role: 'activity_viewer',
        isActive: true,
        subdomainId: '',
        districtId: '',
        districtName: '',
        subDistrictId: '',
        subDistrictName: '',
      });
      clearSubDistricts();
    }
  }, [mode, user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (formData.role === 'activity_viewer') {
        if (
          !formData.districtId ||
          !formData.districtName ||
          !formData.subDistrictId ||
          !formData.subDistrictName
        ) {
          throw new Error('Please select district and sub-district for Activity Viewer');
        }
      }

      const url =
        mode === 'add' ? '/api/super-admin/users' : `/api/super-admin/users/${user?.id}`;
      const method = mode === 'add' ? 'POST' : 'PUT';

      const payload = {
        ...formData,
        subdomainId:
          formData.role === 'activity_viewer' ? '' : formData.subdomainId,
      };

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to save user');
      }

      onUserUpdated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = () => {
    if (!user) return;
    setShowDeleteConfirmation(true);
  };

  const confirmDelete = async () => {
    if (!user) return;

    setLoading(true);
    setError('');

    try {
      const response = await fetch(`/api/super-admin/users/${user.id}`, {
        method: 'DELETE',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to delete user');
      }

      onUserUpdated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
      setShowDeleteConfirmation(false);
    }
  };

  if (!isOpen) return null;

  const roleBadgeClass =
    user?.role === 'super_admin'
      ? 'bg-purple-500'
      : user?.role === 'super_admin_viewer'
        ? 'bg-purple-400'
        : user?.role === 'activity_viewer'
          ? 'bg-amber-500'
          : user?.role === 'admin'
            ? 'bg-blue-500'
            : 'bg-green-500';

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
          <div>
            <CardTitle className="flex items-center">
              {mode === 'view' && <Eye className="h-5 w-5 mr-2" />}
              {mode === 'edit' && <Edit className="h-5 w-5 mr-2" />}
              {mode === 'add' && <UserPlus className="h-5 w-5 mr-2" />}
              {mode === 'view' && 'View User'}
              {mode === 'edit' && 'Edit User'}
              {mode === 'add' && 'Add New User'}
            </CardTitle>
            <CardDescription>
              {mode === 'view' && 'View user details and information'}
              {mode === 'edit' && 'Update user information and permissions'}
              {mode === 'add' &&
                'Create a platform user (not a village admin). Activity Viewer sees only Activity Logs for one sub-district.'}
            </CardDescription>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        </CardHeader>

        <CardContent>
          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-md flex items-center">
              <AlertTriangle className="h-4 w-4 text-red-500 mr-2" />
              <span className="text-red-700 text-sm">{error}</span>
            </div>
          )}

          {mode === 'view' && user ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium text-gray-500">Username</Label>
                  <p className="text-lg font-semibold">{user.username}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">Email</Label>
                  <p className="text-lg">{user.email}</p>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">Role</Label>
                  <Badge className={`mt-1 ${roleBadgeClass}`}>
                    {user.role.replace(/_/g, ' ')}
                  </Badge>
                </div>
                <div>
                  <Label className="text-sm font-medium text-gray-500">Status</Label>
                  <Badge className={`mt-1 ${user.isActive ? 'bg-green-500' : 'bg-red-500'}`}>
                    {user.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                {user.role === 'activity_viewer' ? (
                  <>
                    <div>
                      <Label className="text-sm font-medium text-gray-500">District</Label>
                      <p className="text-lg">{user.districtName || '—'}</p>
                    </div>
                    <div>
                      <Label className="text-sm font-medium text-gray-500">Sub-District</Label>
                      <p className="text-lg">{user.subDistrictName || '—'}</p>
                    </div>
                  </>
                ) : (
                  <div>
                    <Label className="text-sm font-medium text-gray-500">Subdomain</Label>
                    <p className="text-lg">
                      {user.subdomain ? (
                        <span className="text-blue-600">
                          {user.subdomain.subdomain}.mahagp.in
                        </span>
                      ) : (
                        <span className="text-gray-400">No subdomain assigned</span>
                      )}
                    </p>
                  </div>
                )}
                <div>
                  <Label className="text-sm font-medium text-gray-500">Created</Label>
                  <p className="text-lg">{new Date(user.createdAt).toLocaleDateString()}</p>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="username">Username</Label>
                  <Input
                    id="username"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    required
                    disabled={loading}
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    required
                    disabled={loading}
                  />
                </div>
                <div>
                  <Label htmlFor="password">
                    Password {mode === 'edit' && '(leave blank to keep current)'}
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    required={mode === 'add'}
                    disabled={loading}
                  />
                </div>
                <div>
                  <Label htmlFor="role">Role</Label>
                  <select
                    id="role"
                    value={formData.role}
                    onChange={(e) => {
                      const nextRole = e.target.value;
                      setFormData({
                        ...formData,
                        role: nextRole,
                        subdomainId: nextRole === 'activity_viewer' ? '' : formData.subdomainId,
                        districtId: nextRole === 'activity_viewer' ? formData.districtId : '',
                        districtName: nextRole === 'activity_viewer' ? formData.districtName : '',
                        subDistrictId: nextRole === 'activity_viewer' ? formData.subDistrictId : '',
                        subDistrictName:
                          nextRole === 'activity_viewer' ? formData.subDistrictName : '',
                      });
                      if (nextRole !== 'activity_viewer') clearSubDistricts();
                    }}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    disabled={loading}
                  >
                    {mode === 'add'
                      ? PLATFORM_CREATE_ROLES.map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.label}
                          </option>
                        ))
                      : (
                          <>
                            {PLATFORM_CREATE_ROLES.map((r) => (
                              <option key={r.value} value={r.value}>
                                {r.label}
                              </option>
                            ))}
                            {isVillageRole && (
                              <>
                                <option value="admin">Admin (village)</option>
                                <option value="editor">Editor (village)</option>
                              </>
                            )}
                          </>
                        )}
                  </select>
                </div>

                {isActivityViewerRole ? (
                  <>
                    <div>
                      <Label>District</Label>
                      <InfiniteSelect
                        options={districts.map((d) => ({
                          id: d.id,
                          name: d.name,
                          nameMarathi: d.nameMarathi,
                        }))}
                        value={formData.districtId}
                        onChange={(value) => {
                          const selected = districts.find((d) => d.id === value);
                          setFormData({
                            ...formData,
                            districtId: value,
                            districtName: selected?.name || '',
                            subDistrictId: '',
                            subDistrictName: '',
                          });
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
                    <div>
                      <Label>Sub-District</Label>
                      <InfiniteSelect
                        options={subDistricts.map((sd) => ({
                          id: sd.id,
                          name: sd.name,
                          nameMarathi: sd.nameMarathi,
                        }))}
                        value={formData.subDistrictId}
                        onChange={(value) => {
                          const selected = subDistricts.find((sd) => sd.id === value);
                          setFormData({
                            ...formData,
                            subDistrictId: value,
                            subDistrictName: selected?.name || '',
                          });
                        }}
                        placeholder="Select Sub-District"
                        loading={villageLoading.subDistricts}
                        hasMore={villagePagination.subDistricts?.hasMore || false}
                        onLoadMore={() => {
                          if (!formData.districtId) return;
                          const nextPage = (villagePagination.subDistricts?.page || 1) + 1;
                          if (villagePagination.subDistricts?.hasMore) {
                            fetchSubDistricts(formData.districtId, nextPage, true);
                          }
                        }}
                        searchTerm={subDistrictSearchTerm}
                        onSearchChange={(term) => setSubDistrictSearchTerm(term)}
                        disabled={!formData.districtId || loading}
                      />
                    </div>
                  </>
                ) : (
                  <div>
                    <Label htmlFor="subdomainId">Subdomain</Label>
                    <select
                      id="subdomainId"
                      value={formData.subdomainId}
                      onChange={(e) =>
                        setFormData({ ...formData, subdomainId: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      disabled={loading}
                    >
                      <option value="">No subdomain</option>
                      {subdomains.map((subdomain) => (
                        <option key={subdomain.id} value={subdomain.id}>
                          {subdomain.subdomain}.mahagp.in - {subdomain.villageName}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="isActive"
                    checked={formData.isActive}
                    onChange={(e) =>
                      setFormData({ ...formData, isActive: e.target.checked })
                    }
                    disabled={loading}
                    className="rounded"
                  />
                  <Label htmlFor="isActive">Active</Label>
                </div>
              </div>

              <div className="flex justify-end space-x-2 pt-4">
                {mode === 'edit' && user && canDeleteUser && !isRestrictedUser && (
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={handleDelete}
                    disabled={loading}
                  >
                    Delete User
                  </Button>
                )}
                <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
                  Cancel
                </Button>
                <Button type="submit" disabled={loading}>
                  {loading ? (
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  ) : (
                    <Save className="h-4 w-4 mr-2" />
                  )}
                  {mode === 'add' ? 'Create User' : 'Save Changes'}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      <ConfirmationModal
        isOpen={showDeleteConfirmation}
        onClose={() => setShowDeleteConfirmation(false)}
        onConfirm={confirmDelete}
        type="user"
        title="Delete User"
        description="This will permanently delete the user and all associated data."
        itemName={user ? `${user.username} (${user.email})` : ''}
        loading={loading}
      />
    </div>
  );
}
