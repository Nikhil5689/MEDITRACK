import { useEffect, useState, useCallback } from 'react';
import { Plus, Trash2, MessageCircle, CheckCircle, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Doctor, Medicine, Page } from '../lib/types';

interface OrderRow {
  id: string;
  medicine_id: string;
  price: string;
  quantity: string;
  total: number;
}

interface AddOrderProps {
  onNavigate: (page: Page) => void;
  prefillDoctorId?: string;
  userId: string;
}

function genId() {
  return Math.random().toString(36).slice(2);
}

function emptyRow(): OrderRow {
  return { id: genId(), medicine_id: '', price: '', quantity: '1', total: 0 };
}

export default function AddOrder({ onNavigate, prefillDoctorId, userId }: AddOrderProps) {
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [medicines, setMedicines] = useState<Medicine[]>([]);
  const [doctorId, setDoctorId] = useState(prefillDoctorId ?? '');
  const [orderDate, setOrderDate] = useState(new Date().toISOString().split('T')[0]);
  const [rows, setRows] = useState<OrderRow[]>([emptyRow()]);
  const [paymentStatus, setPaymentStatus] = useState<'paid' | 'pending'>('pending');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [whatsappMsg, setWhatsappMsg] = useState('');
  const [showWhatsapp, setShowWhatsapp] = useState(false);

  useEffect(() => {
    Promise.all([
      supabase.from('doctors').select('*').eq('is_active', true).order('name'),
      supabase.from('medicines').select('*').eq('is_active', true).order('name'),
    ]).then(([{ data: docs }, { data: meds }]) => {
      if (docs) setDoctors(docs);
      if (meds) setMedicines(meds);
    });
  }, []);

  const totalAmount = rows.reduce((s, r) => s + r.total, 0);

  const updateRow = useCallback((id: string, field: keyof OrderRow, value: string) => {
    setRows(prev => prev.map(r => {
      if (r.id !== id) return r;
      const updated = { ...r, [field]: value };
      if (field === 'medicine_id') {
        const med = medicines.find(m => m.id === value);
        if (med) updated.price = String(med.default_price);
      }
      const qty = parseFloat(field === 'quantity' ? value : updated.quantity) || 0;
      const price = parseFloat(field === 'price' ? value : updated.price) || 0;
      updated.total = qty * price;
      return updated;
    }));
  }, [medicines]);

  function addRow() {
    setRows(prev => [...prev, emptyRow()]);
  }

  function removeRow(id: string) {
    setRows(prev => prev.filter(r => r.id !== id));
  }

  async function handleSave() {
    setError('');
    if (!doctorId) { setError('Please select a doctor'); return; }
    const validRows = rows.filter(r => r.medicine_id && parseFloat(r.quantity) > 0);
    if (validRows.length === 0) { setError('Add at least one medicine with quantity > 0'); return; }

    setSaving(true);
    const inv = paymentStatus === 'paid'
      ? (invoiceNumber.trim() || `INV-${orderDate.replace(/-/g, '')}-${Date.now().toString().slice(-4)}`)
      : '';

    const { data: orderData, error: orderErr } = await supabase
      .from('orders')
      .insert({
        doctor_id: doctorId,
        order_date: orderDate,
        total_amount: totalAmount,
        payment_status: paymentStatus,
        invoice_number: inv,
        notes: notes.trim(),
        user_id: userId,
      })
      .select()
      .single();

    if (orderErr || !orderData) {
      setError(orderErr?.message ?? 'Failed to create order');
      setSaving(false);
      return;
    }

    const items = validRows.map(r => ({
      order_id: orderData.id,
      medicine_id: r.medicine_id,
      quantity: parseInt(r.quantity),
      price: parseFloat(r.price),
      total: r.total,
      user_id: userId,
    }));

    const { error: itemsErr } = await supabase.from('order_items').insert(items);
    if (itemsErr) {
      await supabase.from('orders').delete().eq('id', orderData.id);
      setError(itemsErr.message);
      setSaving(false);
      return;
    }

    const doctor = doctors.find(d => d.id === doctorId);
    const lines = validRows.map(r => {
      const med = medicines.find(m => m.id === r.medicine_id);
      return `${med?.name ?? 'Medicine'} x${r.quantity} = ₹${r.total.toFixed(2)}`;
    }).join('\n');
    const msg = `*MediTrack MR - Order Summary*\nDoctor: ${doctor?.name}\nDate: ${orderDate}\n\n${lines}\n\n*Total: ₹${totalAmount.toFixed(2)}*\nStatus: ${paymentStatus.toUpperCase()}${inv ? `\nInvoice: ${inv}` : ''}`;
    setWhatsappMsg(msg);
    setShowWhatsapp(true);
    setSuccessMsg('Order saved successfully!');
    setSaving(false);
    setRows([emptyRow()]);
    setDoctorId(prefillDoctorId ?? '');
    setPaymentStatus('pending');
    setInvoiceNumber('');
    setNotes('');
  }

  async function copyWhatsapp() {
    await navigator.clipboard.writeText(whatsappMsg);
    alert('Message copied! Open WhatsApp and paste it.');
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-800">New Order</h1>
        <p className="text-sm text-gray-500">Select doctor and add medicines</p>
      </div>

      {error && (
        <div className="flex items-center gap-2 bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-xl text-sm">
          <AlertCircle size={16} />
          {error}
        </div>
      )}

      {successMsg && (
        <div className="flex items-center gap-2 bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-xl text-sm">
          <CheckCircle size={16} />
          {successMsg}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Doctor *</label>
            <select
              value={doctorId}
              onChange={e => setDoctorId(e.target.value)}
              className="mt-1 w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="">Select Doctor</option>
              {doctors.map(d => (
                <option key={d.id} value={d.id}>{d.name} — {d.clinic}</option>
              ))}
            </select>
          </div>
          <div className="col-span-2">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Order Date *</label>
            <input
              type="date"
              value={orderDate}
              onChange={e => setOrderDate(e.target.value)}
              className="mt-1 w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        <div className="px-4 py-3 bg-gray-50 border-b border-gray-100 flex items-center justify-between">
          <span className="text-sm font-semibold text-gray-700">Order Items</span>
          <button
            onClick={addRow}
            className="flex items-center gap-1.5 text-blue-600 text-sm font-medium hover:text-blue-700 transition-colors"
          >
            <Plus size={14} /> Add Row
          </button>
        </div>

        <div className="divide-y divide-gray-50">
          {rows.map((row, idx) => (
            <div key={row.id} className="p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-400 font-medium">Item {idx + 1}</span>
                {rows.length > 1 && (
                  <button onClick={() => removeRow(row.id)} className="text-red-400 hover:text-red-600 transition-colors">
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
              <select
                value={row.medicine_id}
                onChange={e => updateRow(row.id, 'medicine_id', e.target.value)}
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
              >
                <option value="">Select Medicine</option>
                {medicines.map(m => (
                  <option key={m.id} value={m.id}>{m.name} (₹{m.default_price})</option>
                ))}
              </select>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="text-xs text-gray-400">Price (₹)</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={row.price}
                    onChange={e => updateRow(row.id, 'price', e.target.value)}
                    placeholder="0.00"
                    className="mt-0.5 w-full px-2 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-400">Qty</label>
                  <input
                    type="number"
                    min="1"
                    value={row.quantity}
                    onChange={e => updateRow(row.id, 'quantity', e.target.value)}
                    className="mt-0.5 w-full px-2 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="text-xs text-gray-400">Total</label>
                  <div className="mt-0.5 w-full px-2 py-2 bg-gray-50 rounded-lg text-sm font-semibold text-gray-700 border border-gray-200">
                    ₹{row.total.toFixed(2)}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="px-4 py-3 bg-blue-50 border-t border-blue-100 flex justify-between items-center">
          <span className="text-sm font-semibold text-blue-700">Total Amount</span>
          <span className="text-lg font-bold text-blue-700">₹{totalAmount.toFixed(2)}</span>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-4">
        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Payment Status</label>
          <div className="mt-2 grid grid-cols-2 gap-2">
            <button
              onClick={() => setPaymentStatus('pending')}
              className={`py-2.5 rounded-xl text-sm font-semibold border-2 transition-colors ${
                paymentStatus === 'pending'
                  ? 'border-red-400 bg-red-50 text-red-600'
                  : 'border-gray-200 text-gray-500 hover:border-gray-300'
              }`}
            >
              Pending
            </button>
            <button
              onClick={() => setPaymentStatus('paid')}
              className={`py-2.5 rounded-xl text-sm font-semibold border-2 transition-colors ${
                paymentStatus === 'paid'
                  ? 'border-green-400 bg-green-50 text-green-600'
                  : 'border-gray-200 text-gray-500 hover:border-gray-300'
              }`}
            >
              Paid
            </button>
          </div>
        </div>

        {paymentStatus === 'paid' && (
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Invoice Number</label>
            <input
              value={invoiceNumber}
              onChange={e => setInvoiceNumber(e.target.value)}
              placeholder="Auto-generated if empty"
              className="mt-1 w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        )}

        <div>
          <label className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Notes (Optional)</label>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            placeholder="Any additional notes..."
            rows={2}
            className="mt-1 w-full px-3 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
        </div>
      </div>

      <button
        onClick={handleSave}
        disabled={saving}
        className="w-full py-3.5 bg-blue-600 text-white rounded-2xl font-bold text-sm hover:bg-blue-700 disabled:opacity-60 transition-colors shadow-md"
      >
        {saving ? 'Saving Order...' : 'Save Order'}
      </button>

      {showWhatsapp && (
        <div className="bg-green-50 rounded-2xl border border-green-200 p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-green-700 font-semibold text-sm">
              <MessageCircle size={16} />
              WhatsApp Summary Ready
            </div>
            <button onClick={() => setShowWhatsapp(false)} className="text-xs text-gray-400 hover:text-gray-600">dismiss</button>
          </div>
          <pre className="text-xs text-gray-700 bg-white rounded-xl p-3 border border-green-100 whitespace-pre-wrap font-sans leading-relaxed">
            {whatsappMsg}
          </pre>
          <button
            onClick={copyWhatsapp}
            className="w-full py-2.5 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 transition-colors"
          >
            Copy to WhatsApp
          </button>
        </div>
      )}

      <div className="flex gap-3">
        <button onClick={() => onNavigate('dashboard')} className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors">
          Dashboard
        </button>
        <button onClick={() => onNavigate('daily-entry')} className="flex-1 py-2.5 border border-blue-200 rounded-xl text-sm font-medium text-blue-600 hover:bg-blue-50 transition-colors">
          Daily Entry
        </button>
      </div>
    </div>
  );
}
