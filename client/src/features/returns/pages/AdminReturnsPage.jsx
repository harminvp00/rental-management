import React, { useState, useEffect } from 'react';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { RotateCcw, CheckCircle2, RefreshCw } from 'lucide-react';
import { axiosClient } from '../../../services/api/axiosClient';
import toast from 'react-hot-toast';

export function AdminReturnsPage() {
  const [returns, setReturns] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchReturns = async () => {
    try {
      setLoading(true);
      const response = await axiosClient.get('/returns');
      if (response.success) {
        setReturns(response.data);
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to load return tasks');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReturns();
  }, []);

  const processReturnCheckin = async (id) => {
    try {
      const response = await axiosClient.put(`/returns/${id}/complete`, { notes: 'Returned items verified by staff' });
      if (response.success) {
        toast.success(`Asset return check-in verified! Security deposit updated.`);
        fetchReturns();
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to complete return check-in');
    }
  };

  // Helper to compute late return stats dynamically
  const calculateLateStats = (scheduled, completed) => {
    const end = completed ? new Date(completed) : new Date();
    const start = new Date(scheduled);
    const diff = end.getTime() - start.getTime();
    const overdueHours = diff > 0 ? Math.ceil(diff / (1000 * 60 * 60)) : 0;
    return overdueHours;
  };

  return (
    <div className="space-y-6 bg-neutral-50 min-h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <RotateCcw size={20} /> Store Returns & Automated Late Fee Engine
          </h1>
          <p className="text-xs text-neutral-500">Auto-calculates hourly/daily overdue fees and records deposit deductions</p>
        </div>
        <Button variant="secondary" size="sm" icon={RefreshCw} onClick={fetchReturns} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="text-center py-8 text-neutral-500 text-xs font-bold">Loading return tasks...</div>
          ) : returns.length === 0 ? (
            <div className="text-center py-8 text-neutral-500 text-xs font-bold">No return tasks found.</div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 text-neutral-500 uppercase font-bold bg-neutral-50">
                  <th className="py-3 px-3">Return Task ID</th>
                  <th className="py-3 px-3">Order Ref</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Scheduled Return Due</th>
                  <th className="py-3 px-3">Actual Check-in</th>
                  <th className="py-3 px-3">Overdue Delay</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 font-medium text-neutral-800">
                {returns.map((r) => {
                  const delay = calculateLateStats(r.scheduledAt, r.completedAt);
                  return (
                    <tr key={r.id} className="hover:bg-neutral-50">
                      <td className="py-3 px-3 font-bold text-neutral-900">{r.id.substring(0, 8).toUpperCase()}</td>
                      <td className="py-3 px-3 font-semibold">{r.rentalOrder?.orderNumber}</td>
                      <td className="py-3 px-3">{r.rentalOrder?.customer?.fullName || 'Walk-in'}</td>
                      <td className="py-3 px-3 text-neutral-600">{new Date(r.scheduledAt).toLocaleString()}</td>
                      <td className="py-3 px-3 text-neutral-600">
                        {r.completedAt ? new Date(r.completedAt).toLocaleString() : 'Not Checked In'}
                      </td>
                      <td className="py-3 px-3 font-bold text-neutral-900">
                        {delay > 0 ? `${delay} Hours` : 'No Delay'}
                      </td>
                      <td className="py-3 px-3">
                        <Badge variant={r.status === 'COMPLETED' ? 'success' : 'warning'}>
                          {r.status}
                        </Badge>
                      </td>
                      <td className="py-3 px-3 text-right">
                        {r.status !== 'COMPLETED' && (
                          <Button size="sm" variant="secondary" icon={CheckCircle2} onClick={() => processReturnCheckin(r.id)}>
                            Verify Check-in
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
