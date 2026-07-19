import React, { useState, useEffect } from 'react';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Truck, CheckCircle2, RefreshCw } from 'lucide-react';
import { axiosClient } from '../../../services/api/axiosClient';
import toast from 'react-hot-toast';

export function AdminPickupsPage() {
  const [pickups, setPickups] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchPickups = async () => {
    try {
      setLoading(true);
      const response = await axiosClient.get('/pickups');
      if (response.success) {
        setPickups(response.data);
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to load pickup tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPickups();
  }, []);

  const markComplete = async (id) => {
    try {
      const response = await axiosClient.put(`/pickups/${id}/complete`, { notes: 'Pickup verified by store staff' });
      if (response.success) {
        toast.success('Pickup task verified and completed!');
        fetchPickups();
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to complete pickup task');
    }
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
        <Button variant="secondary" size="sm" icon={RefreshCw} onClick={fetchPickups} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="text-center py-8 text-neutral-500 text-xs font-bold">Loading pickup tasks...</div>
          ) : pickups.length === 0 ? (
            <div className="text-center py-8 text-neutral-500 text-xs font-bold">No pickup tasks found.</div>
          ) : (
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
                    <td className="py-3 px-3 font-bold text-neutral-900">{p.id.substring(0, 8).toUpperCase()}</td>
                    <td className="py-3 px-3 font-semibold">{p.rentalOrder?.orderNumber}</td>
                    <td className="py-3 px-3">{p.rentalOrder?.customer?.fullName || 'Walk-in'}</td>
                    <td className="py-3 px-3 text-neutral-600">{p.assignedEmployee?.fullName || 'Not Assigned'}</td>
                    <td className="py-3 px-3 font-semibold text-neutral-900">{new Date(p.scheduledAt).toLocaleString()}</td>
                    <td className="py-3 px-3">
                      <Badge variant={p.status === 'COMPLETED' ? 'success' : 'warning'}>{p.status}</Badge>
                    </td>
                    <td className="py-3 px-3 text-right">
                      {p.status !== 'COMPLETED' && (
                        <Button size="sm" variant="secondary" icon={CheckCircle2} onClick={() => markComplete(p.id)}>
                          Verify Pickup
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
