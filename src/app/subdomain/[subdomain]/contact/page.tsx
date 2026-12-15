'use client';

import { useEffect, useState } from 'react';
import { ContactSection } from '@/components/sections/contact-section';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from 'sonner';

interface Department {
  id: string;
  name: string;
  nameEn: string;
  description: string;
  head?: string;
  phone?: string;
  email?: string;
  isActive: boolean;
}

export default function SubdomainContactPage() {
  const [partners, setPartners] = useState<Department[]>([]);
  const [volunteerForm, setVolunteerForm] = useState({
    name: '',
    nameEn: '',
    phone: '',
    email: '',
    message: '',
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetch('/api/departments');
        if (res.ok) {
          const data = await res.json();
          setPartners(
            (Array.isArray(data) ? data : []).filter((d: Department) => d.isActive !== false)
          );
        }
      } catch {
        // optional
      }
    };
    load();
  }, []);

  const submitVolunteer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!volunteerForm.name.trim() || !volunteerForm.phone.trim()) {
      toast.error('नाव आणि फोन आवश्यक आहे');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/volunteer-contacts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'volunteer',
          name: volunteerForm.name,
          nameEn: volunteerForm.nameEn || volunteerForm.name,
          phone: volunteerForm.phone,
          email: volunteerForm.email || null,
          designation: volunteerForm.message || 'स्वयंसेवक',
          designationEn: 'Volunteer',
        }),
      });
      if (!res.ok) throw new Error('failed');
      toast.success('स्वयंसेवक नोंदणी यशस्वी!');
      setVolunteerForm({ name: '', nameEn: '', phone: '', email: '', message: '' });
    } catch {
      toast.error('नोंदणी अयशस्वी');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen">
      <ContactSection />

      {/* Partners */}
      <section id="partners" className="container py-12 scroll-mt-24">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">
          भागीदार NGO, CSR आणि शासकीय विभाग
        </h2>
        {partners.length === 0 ? (
          <p className="text-sm text-gray-600">भागीदार माहिती लवकरच.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {partners.map((p) => (
              <div key={p.id} className="bg-white rounded-lg shadow-md p-6">
                <div className="text-lg font-semibold text-gray-900">{p.name}</div>
                <div className="text-sm text-gray-500 mb-2">{p.nameEn}</div>
                <p className="text-sm text-gray-600 line-clamp-3">{p.description}</p>
                {(p.phone || p.email) && (
                  <p className="mt-3 text-xs text-gray-500">
                    {p.phone || ''} {p.email ? `· ${p.email}` : ''}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Become volunteer */}
      <section id="volunteer" className="container pb-12 scroll-mt-24">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">स्वयंसेवक बना</h2>
        <form
          onSubmit={submitVolunteer}
          className="bg-white rounded-lg shadow-md p-6 max-w-2xl space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label>पूर्ण नाव *</Label>
              <Input
                value={volunteerForm.name}
                onChange={(e) => setVolunteerForm({ ...volunteerForm, name: e.target.value })}
                required
              />
            </div>
            <div>
              <Label>नाव (इंग्रजी)</Label>
              <Input
                value={volunteerForm.nameEn}
                onChange={(e) => setVolunteerForm({ ...volunteerForm, nameEn: e.target.value })}
              />
            </div>
            <div>
              <Label>फोन *</Label>
              <Input
                value={volunteerForm.phone}
                onChange={(e) => setVolunteerForm({ ...volunteerForm, phone: e.target.value })}
                required
              />
            </div>
            <div>
              <Label>ईमेल</Label>
              <Input
                type="email"
                value={volunteerForm.email}
                onChange={(e) => setVolunteerForm({ ...volunteerForm, email: e.target.value })}
              />
            </div>
          </div>
          <div>
            <Label>रुची / संदेश</Label>
            <Textarea
              rows={3}
              value={volunteerForm.message}
              onChange={(e) => setVolunteerForm({ ...volunteerForm, message: e.target.value })}
            />
          </div>
          <Button type="submit" disabled={submitting} className="bg-blue-600 hover:bg-blue-700">
            {submitting ? 'पाठवत आहे...' : 'नोंदणी करा'}
          </Button>
        </form>
      </section>
    </div>
  );
}
