import { useEffect, useState } from 'react';
import { TrendingUp, ShoppingCart, CheckCircle, Clock, AlertCircle, ChevronRight, Calendar, RefreshCw } from 'lucide-react';
import StatCard from '../components/StatCard';
import { supabase } from '../lib/supabase';
import type { Order, Page } from '../lib/types';

interface DashboardProps {
  onNavigate: (page: Page, params?: { doctorId?: string }) => void;
  userId: string;
}

interface PendingOrder extends Order {
  doctors?: { name: string; clinic: string; area: string };
}

export default function Dashboard({ onNavigate, userId }: DashboardProps) {
  const [loading, setLoading] = useState(true);
  const [totalSales, setTotalSales] = useState(0);
  const [totalOrders, setTotalOrders] = useState(0);
  const [paidAmount, setPaidAmount] = useState(0);
  const [pendingAmount, setPendingAmount] = useState(0);
  const [pendingOrders, setPendingOrders] = useState<PendingOrder[]>([]);
  const [recentOrders, setRecentOrders] = useState<PendingOrder[]>([]);

  useEffect(() => {
    fetchData();
  }, [userId]);

  async function fetchData() {
    setLoading(true);
    const now = new Date();
    const y = now.getFullYear();
    const m = now.getMonth();
    const monthStart = new Date(y, m, 1).toISOString().split('T')[0];
    const monthEnd = new Date(y, m + 1, 0).toISOString().split('T')[0];

    const [{ data: monthOrders }, { data: allPending }, { data: recent }] = await Promise.all([
      supabase
        .from('orders')
        .select('total_amount, payment_status')
        .eq('user_id', userId)
        .gte('order_date', monthStart)
        .lte('order_date', monthEnd),
      supabase
        .from('orders')
        .select('*, doctors(name, clinic, area)')
        .eq('user_id', userId)
        .eq('payment_status', 'pending')
        .order('order_date', { ascending: false }),
      supabase
        .from('orders')
        .select('*, doctors(name, clinic, area)')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(5),
    ]);

    if (monthOrders) {
      const sales = monthOrders.reduce((s, o) => s + Number(o.total_amount), 0);
      const paid = monthOrders.filter(o => o.payment_status === 'paid').reduce((s, o) => s + Number(o.total_amount), 0);
      const pending = monthOrders.filter(o => o.payment_status === 'pending').reduce((s, o) => s + Number(o.total_amount), 0);
      setTotalSales(sales);
      setTotalOrders(monthOrders.length);
      setPaidAmount(paid);
      setPendingAmount(pending);
    }

    if (allPending) setPendingOrders(allPending as PendingOrder[]);
    if (recent) setRecentOrders(recent as PendingOrder[]);
    setLoading(false);
  }

  const fmt = (n: number) => `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 0 })}`;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-800">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchData}
            className="p-2 rounded-xl bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
            title="Refresh"
          >
            <RefreshCw size={16} />
          </button>
          <button
            onClick={() => onNavigate('add-order')}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-xl text-sm font-semibold shadow hover:bg-blue-700 transition-colors"
          >
            + New Order
          </button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Total Sales" value={fmt(totalSales)} icon={TrendingUp} color="blue" />
        <StatCard label="Orders" value={totalOrders} icon={ShoppingCart} color="yellow" />
        <StatCard label="Received" value={fmt(paidAmount)} icon={CheckCircle} color="green" />
        <StatCard label="Pending" value={fmt(pendingAmount)} icon={Clock} color="red" />
      </div>

      {pendingOrders.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-red-100 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-red-50 border-b border-red-100">
            <div className="flex items-center gap-2 text-red-600 font-semibold text-sm">
              <AlertCircle size={16} />
              Pending Payments ({pendingOrders.length})
            </div>
          </div>
          <div className="divide-y divide-gray-50">
            {pendingOrders.slice(0, 5).map(order => (
              <div
                key={order.id}
                onClick={() => onNavigate('doctor-details', { doctorId: order.doctor_id })}
                className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 cursor-pointer transition-colors"
              >
                <div>
                  <p className="text-sm font-medium text-gray-800">{order.doctors?.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-1">
                    <Calendar size={11} />
                    {new Date(order.order_date).toLocaleDateString('en-IN')} · {order.doctors?.area}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-red-600">{fmt(order.total_amount)}</span>
                  <ChevronRight size={14} className="text-gray-400" />
                </div>
              </div>
            ))}
          </div>
          {pendingOrders.length > 5 && (
            <div className="px-4 py-2 text-center">
              <button onClick={() => onNavigate('reports')} className="text-xs text-blue-600 font-medium">
                View all {pendingOrders.length} pending payments →
              </button>
            </div>
          )}
        </div>
      )}

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
          <span className="text-sm font-semibold text-gray-700">Recent Orders</span>
          <button onClick={() => onNavigate('reports')} className="text-xs text-blue-600 font-medium">View all</button>
        </div>
        {recentOrders.length === 0 ? (
          <div className="px-4 py-8 text-center text-sm text-gray-400">No orders yet. Start by adding one!</div>
        ) : (
          <div className="divide-y divide-gray-50">
            {recentOrders.map(order => (
              <div
                key={order.id}
                onClick={() => onNavigate('doctor-details', { doctorId: order.doctor_id })}
                className="flex items-center justify-between px-4 py-3 hover:bg-gray-50 cursor-pointer transition-colors"
              >
                <div>
                  <p className="text-sm font-medium text-gray-800">{order.doctors?.name}</p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {new Date(order.order_date).toLocaleDateString('en-IN')} · {order.doctors?.clinic}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-gray-800">{fmt(order.total_amount)}</p>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                    order.payment_status === 'paid'
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-600'
                  }`}>
                    {order.payment_status === 'paid' ? 'Paid' : 'Pending'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          onClick={() => onNavigate('daily-entry')}
          className="bg-white border border-blue-200 text-blue-600 rounded-2xl p-4 font-semibold text-sm hover:bg-blue-50 transition-colors shadow-sm"
        >
          Quick Daily Entry
        </button>
        <button
          onClick={() => onNavigate('reports')}
          className="bg-white border border-gray-200 text-gray-700 rounded-2xl p-4 font-semibold text-sm hover:bg-gray-50 transition-colors shadow-sm"
        >
          View Reports
        </button>
      </div>
    </div>
  );
}
