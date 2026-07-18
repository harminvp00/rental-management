import React, { useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Truck, CheckCircle2, Calendar, UserCheck } from 'lucide-react';
import toast from 'react-hot-toast';

export function AdminPickupsPage() {
  const [pickups, setPickups] = useState([
    { id: 'PK-001', orderRef: 'SO0001', customer: 'Wood Corner', handler: 'John Handler', scheduledTime: 'Jul 18, 2026 6:30 PM', status: 'SCHEDULED' },
    { id: 'PK-002', orderRef: 'SO0005', customer: 'Smith Enterprise', handler: 'Sarah Tech', scheduledTime: 'Jul 18, 2026 8:00 PM', status: 'COMPLETED' }
  ]);

  const markComplete = (id) => {
    setPickups(pickups.map(p => p.id === id ? { ...p, status: 'COMPLETED' } : p));
    toast.success(`Pickup task ${id} verified and completed!`);
  };

  return (
    <div className="space-y-6 bg-neutral-50 min-h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <Truck size={20} /> Pickup Management & Store Collections
          </h1>
          <p className="text-xs text-neutral-500">Track daily customer store collection schedules and assigned delivery handlers</p>
        </div>
      </div>

      <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 text-neutral-500 uppercase font-bold bg-neutral-50">
                <th className="py-3 px-3">Pickup Task ID</th>
                <th className="py-3 px-3">Order Ref</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Assigned Handler</th>
                <th className="py-3 px-3">Scheduled Pickup Time</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 font-medium text-neutral-800">
              {pickups.map((p) => (
                <tr key={p.id} className="hover:bg-neutral-50">
                  <td className="py-3 px-3 font-bold text-neutral-900">{p.id}</td>
                  <td className="py-3 px-3 font-semibold">{p.orderRef}</td>
                  <td className="py-3 px-3">{p.customer}</td>
                  <td className="py-3 px-3 text-neutral-600">{p.handler}</td>
                  <td className="py-3 px-3 font-semibold text-neutral-900">{p.scheduledTime}</td>
                  <td className="py-3 px-3">
                    <Badge variant={p.status === 'COMPLETED' ? 'success' : 'warning'}>{p.status}</Badge>
                  </td>
                  <td className="py-3 px-3 text-right">
                    {p.status === 'SCHEDULED' && (
                      <Button size="sm" variant="secondary" icon={CheckCircle2} onClick={() => markComplete(p.id)}>
                        Verify Pickup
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
