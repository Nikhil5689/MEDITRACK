import { useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, Search, IndianRupee } from 'lucide-react';
import Modal from '../components/Modal';
import { supabase } from '../lib/supabase';
import type { Medicine } from '../lib/types';

const emptyForm = { name: '', default_price: '' };

interface MedicinesProps {
  userId: string;
}

export default function Medicines({ userId }: MedicinesProps) {
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editMed, setEditMed] = useState<Medicine | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { fetchMedicines(); }, []);

  async function fetchMedicines() {
    setLoading(true);
    const { data } = await supabase.from('medicines').select('*').eq('is_active', true).order('name');
    if (data) setMedicines(data);
    setLoading(false);
  }

  function openAdd() {
    setEditMed(null);
    setForm(emptyForm);
    setError('');
    setShowModal(true);
  }

  function openEdit(m: Medicine) {
    setEditMed(m);
    setForm({ name: m.name, default_price: String(m.default_price) });
    setError('');
    setShowModal(true);
  }

  async function handleSave() {
    if (!form.name.trim()) { setError('Medicine name is required'); return; }
    const price = parseFloat(form.default_price);
    if (isNaN(price) || price < 0) { setError('Enter a valid price'); return; }
    setSaving(true);
    setError('');
    if (editMed) {
      const { error: err } = await supabase.from('medicines').update({
        name: form.name.trim(),
        default_price: price,
      }).eq('id', editMed.id);
      if (err) { setError(err.message); setSaving(false); return; }
    } else {
      const { error: err } = await supabase.from('medicines').insert({
        name: form.name.trim(),
        default_price: price,
        is_active: true,
        user_id: userId,
      });
      if (err) { setError(err.message); setSaving(false); return; }
    }
    setSaving(false);
    setShowModal(false);
    fetchMedicines();
  }

  async function handleDelete(id: string) {
    if (!confirm('Remove this medicine from the active list?')) return;
    await supabase.from('medicines').update({ is_active: false }).eq('id', id);
    fetchMedicines();
  }

  const filtered = medicines.filter(m =>
    m.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Medicines</h1>
          <p className="text-sm text-gray-500">{medicines.length} active medicines</p>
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
          placeholder="Search medicines..."
          className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-7 h-7 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center text-gray-400 text-sm border border-gray-100">
          {search ? 'No medicines match your search.' : 'No medicines added yet.'}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="grid grid-cols-12 px-4 py-2 bg-gray-50 border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wide">
            <span className="col-span-7">Medicine Name</span>
            <span className="col-span-3 text-right">Default Price</span>
            <span className="col-span-2 text-right">Actions</span>
          </div>
          <div className="divide-y divide-gray-50">
            {filtered.map(m => (
              <div key={m.id} className="grid grid-cols-12 px-4 py-3 items-center hover:bg-gray-50 transition-colors">
                <div className="col-span-7">
                  <p className="text-sm font-medium text-gray-800">{m.name}</p>
                </div>
                <div className="col-span-3 text-right">
                  <span className="text-sm font-bold text-green-700 flex items-center justify-end gap-0.5">
                    <IndianRupee size={12} />
                    {Number(m.default_price).toFixed(2)}
                  </span>
                </div>
                <div className="col-span-2 flex items-center justify-end gap-1.5">
                  <button onClick={() => openEdit(m)} className="p-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100 transition-colors">
                    <Pencil size={13} />
                  </button>
                  <button onClick={() => handleDelete(m.id)} className="p-1.5 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 transition-colors">
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showModal && (
        <Modal title={editMed ? 'Edit Medicine' : 'Add Medicine'} onClose={() => setShowModal(false)} size="sm">
          <div className="space-y-4">
            {error && <div className="bg-red-50 text-red-600 px-3 py-2 rounded-lg text-sm">{error}</div>}
            <div>
              <label className="text-xs font-medium text-gray-600 uppercase tracking-wide">Medicine Name *</label>
              <input
                value={form.name}
                onChange={e => setForm(p => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Paracetamol 500mg"
                className="mt-1 w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="text-xs font-medium text-gray-600 uppercase tracking-wide">Default Price (₹) *</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.default_price}
                onChange={e => setForm(p => ({ ...p, default_price: e.target.value }))}
                placeholder="0.00"
                className="mt-1 w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="flex gap-3 pt-2">
              <button onClick={() => setShowModal(false)} className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50">Cancel</button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex-1 px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-60 transition-colors"
              >
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
