import { useEffect, useState } from 'react';
import { Download, Filter, TrendingUp, Clock, CheckCircle, ShoppingBag, ChevronRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { exportOrdersReport } from '../lib/excel';
import type { Doctor, Order, Page } from '../lib/types';

interface ReportOrder extends Order {
  doctors?: Doctor;
}

interface ReportsProps {
  onNavigate: (page: Page, params?: { doctorId?: string }) => void;
  userId: string;
}

export default function Reports({ onNavigate, userId }: ReportsProps) {
  const [orders, setOrders] = useState<ReportOrder[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);

  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');

  const [dateFrom, setDateFrom] = useState(`${y}-${m}-01`);
  const [dateTo, setDateTo] = useState(now.toISOString().split('T')[0]);
  const [filterDoctor, setFilterDoctor] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  useEffect(() => {
    supabase.from('doctors').select('*').eq('is_active', true).eq('user_id', userId).order('name').then(({ data }) => {
      if (data) setDoctors(data);
    });
  }, [userId]);

  useEffect(() => { fetchOrders(); }, [dateFrom, dateTo, filterDoctor, filterStatus, userId]);

  async function fetchOrders() {
    setLoading(true);
    let query = supabase
      .from('orders')
      .select('*, doctors(*)')
      .eq('user_id', userId)
      .gte('order_date', dateFrom)
      .lte('order_date', dateTo)
      .order('order_date', { ascending: false });

    if (filterDoctor) query = query.eq('doctor_id', filterDoctor);
    if (filterStatus) query = query.eq('payment_status', filterStatus);

    const { data } = await query;
    if (data) setOrders(data as ReportOrder[]);
    setLoading(false);
  }

  const totalSales = orders.reduce((s, o) => s + Number(o.total_amount), 0);
  const paidAmt = orders.filter(o => o.payment_status === 'paid').reduce((s, o) => s + Number(o.total_amount), 0);
  const pendingAmt = orders.filter(o => o.payment_status === 'pending').reduce((s, o) => s + Number(o.total_amount), 0);
  const fmt = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 0 })}`;

  function handleExport() {
    exportOrdersReport(
      orders.map(o => ({
        date: o.order_date,
        doctor: o.doctors?.name ?? '',
        clinic: o.doctors?.clinic ?? '',
        area: o.doctors?.area ?? '',
        total: Number(o.total_amount),
        status: o.payment_status,
        invoice: o.invoice_number,
      })),
      `MediTrack-Report-${dateFrom}-to-${dateTo}`
    );
  }

  function setMonthFilter(monthOffset: number) {
    const d = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
    const y2 = d.getFullYear();
    const m2 = String(d.getMonth() + 1).padStart(2, '0');
    const lastDay = new Date(y2, d.getMonth() + 1, 0).getDate();
    setDateFrom(`${y2}-${m2}-01`);
    setDateTo(`${y2}-${m2}-${String(lastDay).padStart(2, '0')}`);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Reports</h1>
          <p className="text-sm text-gray-500">{orders.length} orders</p>
        </div>
        <button
          onClick={handleExport}
          disabled={orders.length === 0}
          className="flex items-center gap-1.5 bg-green-600 text-white px-3 py-2 rounded-xl text-sm font-semibold shadow hover:bg-green-700 disabled:opacity-50 transition-colors"
        >
          <Download size={14} /> Excel
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-600">
          <Filter size={14} /> Filters
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {[
            { label: 'This Month', offset: 0 },
            { label: 'Last Month', offset: -1 },
            { label: '2 Months Ago', offset: -2 },
          ].map(({ label, offset }) => (
            <button
              key={offset}
              onClick={() => setMonthFilter(offset)}
              className="flex-shrink-0 px-3 py-1.5 rounded-lg bg-blue-50 text-blue-600 text-xs font-medium hover:bg-blue-100 transition-colors"
            >
              {label}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-gray-500 font-medium">From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={e => setDateFrom(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="text-xs text-gray-500 font-medium">To</label>
            <input
              type="date"
              value={dateTo}
              onChange={e => setDateTo(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="text-xs text-gray-500 font-medium">Doctor</label>
            <select
              value={filterDoctor}
              onChange={e => setFilterDoctor(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="">All Doctors</option>
              {doctors.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-gray-500 font-medium">Status</label>
            <select
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              className="mt-1 w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
            >
              <option value="">All</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="bg-blue-50 rounded-2xl p-3 border border-blue-100">
          <div className="flex items-center gap-1.5 text-blue-600 text-xs font-medium">
            <TrendingUp size={13} /> Total Sales
          </div>
          <p className="text-lg font-bold text-blue-700 mt-1">{fmt(totalSales)}</p>
        </div>
        <div className="bg-gray-50 rounded-2xl p-3 border border-gray-100">
          <div className="flex items-center gap-1.5 text-gray-600 text-xs font-medium">
            <ShoppingBag size={13} /> Orders
          </div>
          <p className="text-lg font-bold text-gray-700 mt-1">{orders.length}</p>
        </div>
        <div className="bg-green-50 rounded-2xl p-3 border border-green-100">
          <div className="flex items-center gap-1.5 text-green-600 text-xs font-medium">
            <CheckCircle size={13} /> Received
          </div>
          <p className="text-lg font-bold text-green-700 mt-1">{fmt(paidAmt)}</p>
        </div>
        <div className="bg-red-50 rounded-2xl p-3 border border-red-100">
          <div className="flex items-center gap-1.5 text-red-500 text-xs font-medium">
            <Clock size={13} /> Pending
          </div>
          <p className="text-lg font-bold text-red-600 mt-1">{fmt(pendingAmt)}</p>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-8">
          <div className="w-7 h-7 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center text-gray-400 text-sm border border-gray-100">
          No orders found for the selected filters.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="px-4 py-2 bg-gray-50 border-b border-gray-100">
            <span className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Order History</span>
          </div>
          <div className="divide-y divide-gray-50">
            {orders.map(o => (
              <div
                key={o.id}
                onClick={() => onNavigate('doctor-details', { doctorId: o.doctor_id })}
                className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 cursor-pointer transition-colors"
              >
                <div>
                  <p className="text-sm font-semibold text-gray-800">{o.doctors?.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {new Date(o.order_date).toLocaleDateString('en-IN')}
                    {o.invoice_number && ` · ${o.invoice_number}`}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <p className="text-sm font-bold text-gray-800">{fmt(Number(o.total_amount))}</p>
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      o.payment_status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
                    }`}>
                      {o.payment_status}
                    </span>
                  </div>
                  <ChevronRight size={14} className="text-gray-400" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
