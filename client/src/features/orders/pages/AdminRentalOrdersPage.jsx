import React, { useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { ShoppingBag, ArrowRight, Filter, Search, CheckCircle2, Truck, RotateCcw } from 'lucide-react';
import toast from 'react-hot-toast';

export function AdminRentalOrdersPage() {
  const [orders, setOrders] = useState([
    { id: 'SO0001', customer: 'Wood Corner', status: 'CONFIRMED', period: 'Daily', total: '₹1,520', date: '2026-07-18' },
    { id: 'SO0005', customer: 'Smith Enterprise', status: 'PICKED_UP', period: 'Monthly', total: '₹4,500', date: '2026-07-17' },
    { id: 'SO0010', customer: 'John Miller', status: 'ACTIVE', period: 'Daily', total: '₹2,100', date: '2026-07-16' },
    { id: 'SO0012', customer: 'Alex Rivera', status: 'RETURNED', period: 'Hourly', total: '₹490', date: '2026-07-15' }
  ]);

  const advanceStatus = (id, currentStatus) => {
    const statusFlow = {
      CONFIRMED: 'PICKED_UP',
      PICKED_UP: 'ACTIVE',
      ACTIVE: 'RETURNED',
      RETURNED: 'COMPLETED'
    };

    const nextStatus = statusFlow[currentStatus];
    if (nextStatus) {
      setOrders(orders.map(o => o.id === id ? { ...o, status: nextStatus } : o));
      toast.success(`Order ${id} advanced to ${nextStatus}!`);
    }
  };

  return (
    <div className="space-y-6 bg-neutral-50 min-h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <ShoppingBag size={20} /> Rental Orders Lifecycle
          </h1>
          <p className="text-xs text-neutral-500">Manage order states: PENDING_PAYMENT ➔ CONFIRMED ➔ PICKED_UP ➔ ACTIVE ➔ RETURNED ➔ COMPLETED</p>
        </div>
      </div>

      <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 text-neutral-500 uppercase font-bold bg-neutral-50">
                <th className="py-3 px-3">Order Ref</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Rental Plan</th>
                <th className="py-3 px-3">Order Total</th>
                <th className="py-3 px-3">Order Date</th>
                <th className="py-3 px-3">State Machine Status</th>
                <th className="py-3 px-3 text-right">Lifecycle Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 font-medium text-neutral-800">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-neutral-50">
                  <td className="py-3 px-3 font-bold text-neutral-900">{o.id}</td>
                  <td className="py-3 px-3 font-semibold">{o.customer}</td>
                  <td className="py-3 px-3 text-neutral-600">{o.period}</td>
                  <td className="py-3 px-3 font-extrabold text-neutral-900">{o.total}</td>
                  <td className="py-3 px-3 text-neutral-500">{o.date}</td>
                  <td className="py-3 px-3">
                    <Badge variant={o.status === 'COMPLETED' ? 'success' : o.status === 'ACTIVE' ? 'info' : 'warning'}>
                      {o.status}
                    </Badge>
                  </td>
                  <td className="py-3 px-3 text-right">
                    {o.status !== 'COMPLETED' && (
                      <Button size="sm" variant="secondary" icon={ArrowRight} onClick={() => advanceStatus(o.id, o.status)}>
                        Advance State
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
