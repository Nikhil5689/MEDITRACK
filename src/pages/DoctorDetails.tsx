import { useEffect, useState } from 'react';
import { ArrowLeft, Phone, MapPin, Building2, TrendingUp, Clock, CheckCircle, PlusCircle, ChevronDown, ChevronUp, Pill } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Doctor, Order, OrderItem, Medicine, Page } from '../lib/types';

interface DoctorDetailsProps {
  doctorId: string;
  onNavigate: (page: Page, params?: { doctorId?: string }) => void;
  userId: string;
}

interface OrderWithItems extends Order {
  order_items: (OrderItem & { medicines?: Medicine })[];
}

export default function DoctorDetails({ doctorId, onNavigate, userId }: DoctorDetailsProps) {
  const [doctor, setDoctor] = useState<Doctor | null>(null);
  const [orders, setOrders] = useState<OrderWithItems[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedOrder, setExpandedOrder] = useState<string | null>(null);

  useEffect(() => {
    if (doctorId) fetchData();
  }, [doctorId]);

  async function fetchData() {
    setLoading(true);
    const [{ data: doc }, { data: ords }] = await Promise.all([
      supabase.from('doctors').select('*').eq('id', doctorId).maybeSingle(),
      supabase
        .from('orders')
        .select('*, order_items(*, medicines(*))')
        .eq('doctor_id', doctorId)
        .order('order_date', { ascending: false }),
    ]);
    if (doc) setDoctor(doc);
    if (ords) setOrders(ords as OrderWithItems[]);
    setLoading(false);
  }

  async function markAsPaid(orderId: string) {
    const inv = `INV-${Date.now().toString().slice(-6)}`;
    await supabase.from('orders').update({ payment_status: 'paid', invoice_number: inv }).eq('id', orderId);
    fetchData();
  }

  const fmt = (n: number) => `₹${Number(n).toLocaleString('en-IN', { minimumFractionDigits: 0 })}`;
  const totalBusiness = orders.reduce((s, o) => s + Number(o.total_amount), 0);
  const totalPaid = orders.filter(o => o.payment_status === 'paid').reduce((s, o) => s + Number(o.total_amount), 0);
  const totalPending = orders.filter(o => o.payment_status === 'pending').reduce((s, o) => s + Number(o.total_amount), 0);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <div className="w-7 h-7 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!doctor) {
    return (
      <div className="text-center py-16 text-gray-400">
        Doctor not found.
        <button onClick={() => onNavigate('doctors')} className="block mx-auto mt-4 text-blue-600 text-sm">Back to Doctors</button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <button
          onClick={() => onNavigate('doctors')}
          className="p-2 rounded-xl bg-gray-100 text-gray-600 hover:bg-gray-200 transition-colors"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-xl font-bold text-gray-800">{doctor.name}</h1>
          <p className="text-sm text-gray-500">{doctor.clinic}</p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4">
        <div className="grid grid-cols-2 gap-3 text-sm">
          {doctor.clinic && (
            <div className="flex items-start gap-2 text-gray-600">
              <Building2 size={14} className="mt-0.5 text-blue-500 flex-shrink-0" />
              <span>{doctor.clinic}</span>
            </div>
          )}
          {doctor.area && (
            <div className="flex items-start gap-2 text-gray-600">
              <MapPin size={14} className="mt-0.5 text-blue-500 flex-shrink-0" />
              <span>{doctor.area}</span>
            </div>
          )}
          {doctor.phone && (
            <div className="flex items-start gap-2 text-gray-600">
              <Phone size={14} className="mt-0.5 text-blue-500 flex-shrink-0" />
              <a href={`tel:${doctor.phone}`} className="text-blue-600 hover:underline">{doctor.phone}</a>
            </div>
          )}
        </div>
        <button
          onClick={() => onNavigate('add-order', { doctorId: doctor.id })}
          className="mt-4 w-full flex items-center justify-center gap-2 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-semibold hover:bg-blue-700 transition-colors"
        >
          <PlusCircle size={15} /> Add New Order
        </button>
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div className="bg-blue-50 rounded-xl p-3 border border-blue-100 text-center">
          <div className="flex items-center justify-center text-blue-500 mb-1">
            <TrendingUp size={14} />
          </div>
          <p className="text-xs text-blue-600 font-medium">Total</p>
          <p className="text-sm font-bold text-blue-700">{fmt(totalBusiness)}</p>
        </div>
        <div className="bg-green-50 rounded-xl p-3 border border-green-100 text-center">
          <div className="flex items-center justify-center text-green-500 mb-1">
            <CheckCircle size={14} />
          </div>
          <p className="text-xs text-green-600 font-medium">Paid</p>
          <p className="text-sm font-bold text-green-700">{fmt(totalPaid)}</p>
        </div>
        <div className="bg-red-50 rounded-xl p-3 border border-red-100 text-center">
          <div className="flex items-center justify-center text-red-400 mb-1">
            <Clock size={14} />
          </div>
          <p className="text-xs text-red-500 font-medium">Pending</p>
          <p className="text-sm font-bold text-red-600">{fmt(totalPending)}</p>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide px-1">
          Order History ({orders.length})
        </p>
        {orders.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 text-center text-gray-400 text-sm border border-gray-100">
            No orders placed yet.
          </div>
        ) : (
          orders.map(order => (
            <div key={order.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              <div
                className="flex items-center justify-between p-4 cursor-pointer"
                onClick={() => setExpandedOrder(expandedOrder === order.id ? null : order.id)}
              >
                <div>
                  <p className="text-sm font-semibold text-gray-800">
                    {new Date(order.order_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      order.payment_status === 'paid' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
                    }`}>
                      {order.payment_status}
                    </span>
                    {order.invoice_number && (
                      <span className="text-xs text-gray-400">{order.invoice_number}</span>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-bold text-gray-800">{fmt(Number(order.total_amount))}</span>
                  {expandedOrder === order.id ? <ChevronUp size={14} className="text-gray-400" /> : <ChevronDown size={14} className="text-gray-400" />}
                </div>
              </div>

              {expandedOrder === order.id && (
                <div className="border-t border-gray-100">
                  <div className="px-4 py-2 bg-gray-50">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide flex items-center gap-1">
                      <Pill size={11} /> Medicines
                    </p>
                  </div>
                  {order.order_items.map(item => (
                    <div key={item.id} className="flex items-center justify-between px-4 py-2.5 border-b border-gray-50 last:border-b-0">
                      <div>
                        <p className="text-sm text-gray-700 font-medium">{item.medicines?.name}</p>
                        <p className="text-xs text-gray-400 mt-0.5">₹{item.price} × {item.quantity}</p>
                      </div>
                      <span className="text-sm font-bold text-gray-800">{fmt(item.total)}</span>
                    </div>
                  ))}
                  <div className="px-4 py-2.5 bg-blue-50 flex justify-between items-center">
                    <span className="text-xs font-semibold text-blue-700">Order Total</span>
                    <span className="text-sm font-bold text-blue-700">{fmt(Number(order.total_amount))}</span>
                  </div>
                  {order.payment_status === 'pending' && (
                    <div className="px-4 py-3 border-t border-gray-100">
                      <button
                        onClick={() => markAsPaid(order.id)}
                        className="w-full py-2 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 transition-colors"
                      >
                        Mark as Paid
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
