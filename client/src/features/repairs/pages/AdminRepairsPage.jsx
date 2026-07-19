import React, { useState, useEffect } from 'react';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Wrench, CheckCircle2, RefreshCw } from 'lucide-react';
import { axiosClient } from '../../../services/api/axiosClient';
import toast from 'react-hot-toast';

export function AdminRepairsPage() {
  const [repairs, setRepairs] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchRepairs = async () => {
    try {
      setLoading(true);
      const response = await axiosClient.get('/repair-orders');
      if (response.success) {
        setRepairs(response.data);
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to load repair orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRepairs();
  }, []);

  const markRestored = async (id) => {
    try {
      const response = await axiosClient.put(`/repair-orders/${id}/status`, { status: 'COMPLETED' });
      if (response.success) {
        toast.success(`Asset repaired and restored back to AVAILABLE inventory!`);
        fetchRepairs();
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to complete repair order');
    }
  };

  return (
    <div className="space-y-6 bg-neutral-50 min-h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <Wrench size={20} /> Workstation Repair Orders & Damage Inspection
          </h1>
          <p className="text-xs text-neutral-500">Schedule asset maintenance, log damage inspection reports, and restore inventory stock</p>
        </div>
        <Button variant="secondary" size="sm" icon={RefreshCw} onClick={fetchRepairs} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="text-center py-8 text-neutral-500 text-xs font-bold">Loading repair orders...</div>
          ) : repairs.length === 0 ? (
            <div className="text-center py-8 text-neutral-500 text-xs font-bold">No active repair orders found.</div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 text-neutral-500 uppercase font-bold bg-neutral-50">
                  <th className="py-3 px-3">Work Order ID</th>
                  <th className="py-3 px-3">Item Description</th>
                  <th className="py-3 px-3">Reported Damage / Issue</th>
                  <th className="py-3 px-3">Estimated Cost</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 font-medium text-neutral-800">
                {repairs.map((r) => (
                  <tr key={r.id} className="hover:bg-neutral-50">
                    <td className="py-3 px-3 font-bold text-neutral-900">{r.id.substring(0, 8).toUpperCase()}</td>
                    <td className="py-3 px-3">
                      {r.damageReport?.rentalOrderItem?.productVariant?.product?.name || 'Rentable Asset'}
                    </td>
                    <td className="py-3 px-3 text-neutral-600">{r.damageReport?.description || r.notes}</td>
                    <td className="py-3 px-3 font-extrabold text-neutral-900">
                      ₹{r.cost ? Number(r.cost).toLocaleString('en-IN') : '0'}
                    </td>
                    <td className="py-3 px-3">
                      <Badge variant={r.status === 'COMPLETED' ? 'success' : 'warning'}>{r.status}</Badge>
                    </td>
                    <td className="py-3 px-3 text-right">
                      {r.status !== 'COMPLETED' && (
                        <Button size="sm" variant="secondary" icon={CheckCircle2} onClick={() => markRestored(r.id)}>
                          Restore Stock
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
