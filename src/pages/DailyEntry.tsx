import { useEffect, useState } from 'react';
import { ChevronRight, PlusCircle, Calendar, CheckCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Doctor, Order, Page } from '../lib/types';

interface DailyEntryProps {
  onNavigate: (page: Page, params?: { doctorId?: string }) => void;
  userId: string;
}

interface DoctorWithStatus extends Doctor {
  todayOrder?: Order;
}

export default function DailyEntry({ onNavigate, userId }: DailyEntryProps) {
  const [doctors, setDoctors] = useState<DoctorWithStatus[]>([]);
  const [loading, setLoading] = useState(true);
  const [today] = useState(new Date().toISOString().split('T')[0]);

  useEffect(() => { fetchData(); }, [today]);

  async function fetchData() {
    setLoading(true);
    const [{ data: docs }, { data: todayOrders }] = await Promise.all([
      supabase.from('doctors').select('*').eq('is_active', true).eq('user_id', userId).order('name'),
      supabase.from('orders').select('*').eq('order_date', today).eq('user_id', userId),
    ]);

    if (docs) {
      const enriched = docs.map(d => ({
        ...d,
        todayOrder: todayOrders?.find(o => o.doctor_id === d.id),
      }));
      setDoctors(enriched);
    }
    setLoading(false);
  }

  const fmt = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 0 })}`;
  const done = doctors.filter(d => d.todayOrder).length;
  const total = doctors.length;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-gray-800">Daily Entry</h1>
        <p className="text-sm text-gray-500 flex items-center gap-1 mt-0.5">
          <Calendar size={13} />
          {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
      </div>

      <div className="bg-blue-50 rounded-2xl p-4 border border-blue-100">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-blue-600 font-medium uppercase tracking-wide">Today's Progress</p>
            <p className="text-2xl font-bold text-blue-700 mt-1">{done} / {total}</p>
            <p className="text-xs text-blue-500 mt-0.5">Doctors with orders today</p>
          </div>
          <div className="w-16 h-16 relative flex items-center justify-center">
            <svg className="w-16 h-16 -rotate-90" viewBox="0 0 64 64">
              <circle cx="32" cy="32" r="26" fill="none" stroke="#bfdbfe" strokeWidth="6" />
              <circle
                cx="32" cy="32" r="26"
                fill="none"
                stroke="#2563eb"
                strokeWidth="6"
                strokeDasharray={`${total > 0 ? (done / total) * 163 : 0} 163`}
                strokeLinecap="round"
              />
            </svg>
            <span className="absolute text-sm font-bold text-blue-700">
              {total > 0 ? Math.round((done / total) * 100) : 0}%
            </span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-12">
          <div className="w-7 h-7 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : doctors.length === 0 ? (
        <div className="bg-white rounded-2xl p-8 text-center text-gray-400 text-sm border border-gray-100">
          No doctors found. Add doctors first.
        </div>
      ) : (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-1">All Doctors</p>
          {doctors.map(d => (
            <div
              key={d.id}
              className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden"
            >
              <div className="flex items-center justify-between p-4">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                    d.todayOrder ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-500'
                  }`}>
                    {d.todayOrder ? <CheckCircle size={18} /> : d.name.charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-gray-800 text-sm truncate">{d.name}</p>
                    <p className="text-xs text-gray-500 truncate">{d.clinic}{d.area ? ` · ${d.area}` : ''}</p>
                    {d.todayOrder && (
                      <p className="text-xs text-green-600 font-medium mt-0.5">
                        {fmt(d.todayOrder.total_amount)} ·{' '}
                        <span className={d.todayOrder.payment_status === 'paid' ? 'text-green-600' : 'text-red-500'}>
                          {d.todayOrder.payment_status}
                        </span>
                      </p>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => onNavigate('add-order', { doctorId: d.id })}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-colors flex-shrink-0 ml-2 ${
                    d.todayOrder
                      ? 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      : 'bg-blue-600 text-white hover:bg-blue-700 shadow-sm'
                  }`}
                >
                  <PlusCircle size={13} />
                  {d.todayOrder ? 'Add More' : 'Add Order'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
        <p className="text-xs text-gray-500 text-center">
          Tap "Add Order" to quickly log an order for any doctor.
          All orders save directly to the database.
        </p>
        <button
          onClick={() => onNavigate('add-order')}
          className="mt-3 w-full flex items-center justify-center gap-2 py-2.5 bg-blue-50 text-blue-600 rounded-xl text-sm font-semibold hover:bg-blue-100 transition-colors"
        >
          <PlusCircle size={16} />
          New Order (Any Doctor)
          <ChevronRight size={14} />
        </button>
      </div>
    </div>
  );
}
