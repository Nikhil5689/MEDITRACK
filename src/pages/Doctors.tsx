import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Search, Phone, MapPin, Building2, ChevronRight } from 'lucide-react';
import Modal from '../components/Modal';
import { supabase } from '../lib/supabase';
import type { Doctor, Page } from '../lib/types';

interface DoctorsProps {
  onNavigate: (page: Page, params?: { doctorId?: string }) => void;
  userId: string;
}

const emptyForm = { name: '', clinic: '', phone: '', area: '' };

export default function Doctors({ onNavigate, userId }: DoctorsProps) {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editDoctor, setEditDoctor] = useState<Doctor | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { fetchDoctors(); }, []);

  async function fetchDoctors() {
    setLoading(true);
    const { data } = await supabase.from('doctors').select('*').eq('is_active', true).order('name');
    if (data) setDoctors(data);
    setLoading(false);
  }

  function openAdd() {
    setEditDoctor(null);
    setForm(emptyForm);
    setError('');
    setShowModal(true);
  }

  function openEdit(d: Doctor) {
    setEditDoctor(d);
    setForm({ name: d.name, clinic: d.clinic, phone: d.phone, area: d.area });
    setError('');
    setShowModal(true);
  }

  async function handleSave() {
    if (!form.name.trim()) { setError('Doctor name is required'); return; }
    setSaving(true);
    setError('');
    if (editDoctor) {
      const { error: err } = await supabase.from('doctors').update({
        name: form.name.trim(),
        clinic: form.clinic.trim(),
        phone: form.phone.trim(),
        area: form.area.trim(),
      }).eq('id', editDoctor.id);
      if (err) { setError(err.message); setSaving(false); return; }
    } else {
      const { error: err } = await supabase.from('doctors').insert({
        name: form.name.trim(),
        clinic: form.clinic.trim(),
        phone: form.phone.trim(),
        area: form.area.trim(),
        is_active: true,
        user_id: userId,
      });
      if (err) { setError(err.message); setSaving(false); return; }
    }
    setSaving(false);
    setShowModal(false);
    fetchDoctors();
  }

  async function handleDelete(id: string) {
    if (!confirm('Soft delete this doctor? They won\'t appear in new orders.')) return;
    await supabase.from('doctors').update({ is_active: false }).eq('id', id);
    fetchDoctors();
  }

  const filtered = doctors.filter(d =>
    d.name.toLowerCase().includes(search.toLowerCase()) ||
    d.clinic.toLowerCase().includes(search.toLowerCase()) ||
    d.area.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Doctors</h1>
          <p className="text-sm text-gray-500">{doctors.length} active doctors</p>
        </div>
        <button
          onClick={openAdd}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-semibold shadow hover:bg-blue-700 transition-colors"
        >
          <Plus size={16} /> Add
        </button>
      </div>

      <div className="relative">
        <Search size={16} className="absolute left-3 top-3 text-gray-400" />
        <input
          value={search}
          onChange={e => setSearch(e.target.value)}
          placeholder="Search doctors..."
          className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-7 h-7 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center text-gray-400 text-sm border border-gray-100">
          {search ? 'No doctors match your search.' : 'No doctors added yet.'}
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map(d => (
            <div
              key={d.id}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"
            >
              <div className="flex items-start justify-between p-4">
                <div
                  className="flex-1 cursor-pointer"
                  onClick={() => onNavigate('doctor-details', { doctorId: d.id })}
                >
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-gray-800 text-sm">{d.name}</span>
                    <ChevronRight size={14} className="text-gray-400" />
                  </div>
                  <div className="mt-1.5 space-y-1">
                    {d.clinic && (
                      <div className="flex items-center gap-1.5 text-xs text-gray-500">
                        <Building2 size={12} /> {d.clinic}
                      </div>
                    )}
                    <div className="flex items-center gap-3">
                      {d.area && (
                        <span className="flex items-center gap-1 text-xs text-gray-500">
                          <MapPin size={12} /> {d.area}
                        </span>
                      )}
                      {d.phone && (
                        <span className="flex items-center gap-1 text-xs text-gray-500">
                          <Phone size={12} /> {d.phone}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 ml-2">
                  <button onClick={() => openEdit(d)} className="p-2 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors">
                    <Pencil size={14} />
                  </button>
                  <button onClick={() => handleDelete(d.id)} className="p-2 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 transition-colors">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {showModal && (
        <Modal title={editDoctor ? 'Edit Doctor' : 'Add Doctor'} onClose={() => setShowModal(false)}>
          <div className="space-y-4">
            {error && <div className="bg-red-50 text-red-600 px-3 py-2 rounded-lg text-sm">{error}</div>}
            <div>
              <label className="text-xs font-medium text-gray-600 uppercase tracking-wide">Doctor Name *</label>
              <input
                value={form.name}
                onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                placeholder="Dr. John Smith"
                className="mt-1 w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 uppercase tracking-wide">Clinic / Hospital</label>
              <input
                value={form.clinic}
                onChange={e => setForm(p => ({ ...p, clinic: e.target.value }))}
                placeholder="City Medical Center"
                className="mt-1 w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-medium text-gray-600 uppercase tracking-wide">Phone</label>
                <input
                  value={form.phone}
                  onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
                  placeholder="9876543210"
                  className="mt-1 w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="text-xs font-medium text-gray-600 uppercase tracking-wide">Area</label>
                <input
                  value={form.area}
                  onChange={e => setForm(p => ({ ...p, area: e.target.value }))}
                  placeholder="Andheri West"
                  className="mt-1 w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowModal(false)} className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50">Cancel</button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors"
              >
                {saving ? 'Saving...' : 'Save Doctor'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
