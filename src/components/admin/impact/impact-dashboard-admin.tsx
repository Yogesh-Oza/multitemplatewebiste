'use client';

import { useEffect, useState } from 'react';
import {
  Plus,
  Edit,
  Trash2,
  Target,
  BarChart3,
  Users,
  DollarSign,
  CheckCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';
import { getDemoImpactMetrics } from '@/lib/projects-demo-data';

interface ImpactDashboardMetric {
  id: string;
  title: string;
  titleEn: string;
  value: number;
  target: number;
  unit: string;
  unitEn: string;
  color: string;
  icon: string;
  order: number;
  isActive: boolean;
}

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  Target,
  BarChart3,
  Users,
  DollarSign,
  CheckCircle,
};

export function ImpactDashboardAdmin({
  hidePageHeader = false,
}: {
  hidePageHeader?: boolean;
} = {}) {
  const [metrics, setMetrics] = useState<ImpactDashboardMetric[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingMetric, setEditingMetric] = useState<ImpactDashboardMetric | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    titleEn: '',
    value: 0,
    target: 0,
    unit: '',
    unitEn: '',
    icon: 'Target',
    color: 'blue',
    isActive: true,
    order: 0,
  });

  const fetchMetrics = async () => {
    try {
      const response = await fetch('/api/impact-dashboard-metrics');
      if (response.ok) {
        const data = await response.json();
        setMetrics(Array.isArray(data) ? data : []);
      }
    } catch (error) {
      console.error('Error fetching metrics:', error);
      toast.error('मेट्रिक्स लोड करताना त्रुटी');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  const resetForm = () => {
    setFormData({
      title: '',
      titleEn: '',
      value: 0,
      target: 0,
      unit: '',
      unitEn: '',
      icon: 'Target',
      color: 'blue',
      isActive: true,
      order: 0,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const body = editingMetric ? { ...formData, id: editingMetric.id } : formData;
      const response = await fetch('/api/impact-dashboard-metrics', {
        method: editingMetric ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!response.ok) throw new Error('Failed to save');
      await fetchMetrics();
      setIsModalOpen(false);
      setEditingMetric(null);
      resetForm();
      toast.success(editingMetric ? 'मेट्रिक अपडेट केले' : 'मेट्रिक जोडले');
    } catch {
      toast.error('मेट्रिक सेव्ह करताना त्रुटी');
    }
  };

  const handleEdit = (metric: ImpactDashboardMetric) => {
    setEditingMetric(metric);
    setFormData({
      title: metric.title,
      titleEn: metric.titleEn,
      value: metric.value,
      target: metric.target,
      unit: metric.unit,
      unitEn: metric.unitEn,
      icon: metric.icon,
      color: metric.color,
      isActive: metric.isActive,
      order: metric.order,
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('तुम्हाला खात्री आहे की तुम्ही हा मेट्रिक हटवू इच्छिता?')) return;
    try {
      const response = await fetch(`/api/impact-dashboard-metrics?id=${id}`, {
        method: 'DELETE',
      });
      if (!response.ok) throw new Error('Failed');
      await fetchMetrics();
      toast.success('मेट्रिक हटवला');
    } catch {
      toast.error('मेट्रिक हटवताना त्रुटी');
    }
  };

  const handleToggleActive = async (metric: ImpactDashboardMetric) => {
    try {
      const response = await fetch('/api/impact-dashboard-metrics', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...metric, isActive: !metric.isActive }),
      });
      if (response.ok) {
        await fetchMetrics();
        toast.success(metric.isActive ? 'मेट्रिक निष्क्रिय केले' : 'मेट्रिक सक्रिय केले');
      }
    } catch {
      toast.error('त्रुटी');
    }
  };

  const isShowingDefaults = metrics.length === 0;
  const displayMetrics = isShowingDefaults
    ? (getDemoImpactMetrics() as ImpactDashboardMetric[])
    : metrics;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {!hidePageHeader && (
        <div>
          <h1 className="text-2xl font-bold text-gray-900">प्रभाव डॅशबोर्ड</h1>
          <p className="text-gray-600 text-sm mt-1">Impact metrics for village progress</p>
        </div>
      )}

      <div className="flex justify-end">
        <Button
          onClick={() => {
            setEditingMetric(null);
            resetForm();
            setIsModalOpen(true);
          }}
          className="flex items-center gap-2"
        >
          <Plus className="h-4 w-4" />
          नवीन मेट्रिक जोडा
        </Button>
      </div>

      {isShowingDefaults && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-sm text-blue-800">
            हे डिफॉल्ट मेट्रिक्स आहेत. स्वतःचे मेट्रिक्स जोडण्यासाठी वरचे बटण वापरा.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {displayMetrics.map((metric) => {
          const Icon = ICONS[metric.icon] || Target;
          const progress =
            metric.target === 0 ? 0 : Math.round((metric.value / metric.target) * 100);
          return (
            <Card key={metric.id} className="hover:shadow-lg transition-shadow">
              <CardHeader>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-lg">{metric.title}</CardTitle>
                    <p className="text-sm text-gray-600 mt-1">{metric.titleEn}</p>
                  </div>
                  <Badge variant={metric.isActive ? 'default' : 'secondary'}>
                    {metric.isActive ? 'सक्रिय' : 'निष्क्रिय'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="p-3 rounded-lg bg-blue-500 text-white">
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold">{metric.value.toLocaleString('en-IN')}</div>
                    <div className="text-sm text-gray-600">{metric.unit}</div>
                  </div>
                </div>
                <div>
                  <div className="flex justify-between text-sm text-gray-600 mb-1">
                    <span>प्रगती</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="h-2 rounded-full bg-blue-500"
                      style={{ width: `${Math.min(progress, 100)}%` }}
                    />
                  </div>
                </div>
                {!isShowingDefaults && (
                  <div className="flex items-center gap-2 pt-2 border-t">
                    <Button variant="outline" size="sm" onClick={() => handleEdit(metric)} className="flex-1">
                      <Edit className="h-4 w-4 mr-1" />
                      संपादित
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => handleToggleActive(metric)}>
                      {metric.isActive ? 'निष्क्रिय' : 'सक्रिय'}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDelete(metric.id)}
                      className="text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <h2 className="text-2xl font-bold mb-6">
              {editingMetric ? 'मेट्रिक संपादित करा' : 'नवीन मेट्रिक जोडा'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label>शीर्षक (मराठी) *</Label>
                  <Input
                    value={formData.title}
                    onChange={(e) => setFormData((p) => ({ ...p, title: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <Label>शीर्षक (इंग्रजी) *</Label>
                  <Input
                    value={formData.titleEn}
                    onChange={(e) => setFormData((p) => ({ ...p, titleEn: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <Label>वर्तमान मूल्य *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.value}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, value: parseFloat(e.target.value) || 0 }))
                    }
                    required
                  />
                </div>
                <div>
                  <Label>लक्ष्य *</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.target}
                    onChange={(e) =>
                      setFormData((p) => ({ ...p, target: parseFloat(e.target.value) || 0 }))
                    }
                    required
                  />
                </div>
                <div>
                  <Label>एकक (मराठी) *</Label>
                  <Input
                    value={formData.unit}
                    onChange={(e) => setFormData((p) => ({ ...p, unit: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <Label>एकक (इंग्रजी) *</Label>
                  <Input
                    value={formData.unitEn}
                    onChange={(e) => setFormData((p) => ({ ...p, unitEn: e.target.value }))}
                    required
                  />
                </div>
                <div>
                  <Label>आयकन</Label>
                  <Select
                    value={formData.icon}
                    onValueChange={(v) => setFormData((p) => ({ ...p, icon: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.keys(ICONS).map((k) => (
                        <SelectItem key={k} value={k}>
                          {k}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>रंग</Label>
                  <Select
                    value={formData.color}
                    onValueChange={(v) => setFormData((p) => ({ ...p, color: v }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="blue">Blue</SelectItem>
                      <SelectItem value="green">Green</SelectItem>
                      <SelectItem value="purple">Purple</SelectItem>
                      <SelectItem value="orange">Orange</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingMetric(null);
                    resetForm();
                  }}
                >
                  रद्द
                </Button>
                <Button type="submit">{editingMetric ? 'अपडेट' : 'जोडा'}</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
