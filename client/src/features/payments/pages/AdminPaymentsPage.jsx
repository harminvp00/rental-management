import React, { useState, useEffect } from 'react';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { ShieldCheck, RefreshCw } from 'lucide-react';
import { axiosClient } from '../../../services/api/axiosClient';
import toast from 'react-hot-toast';

export function AdminPaymentsPage() {
  const [deposits, setDeposits] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDeposits = async () => {
    try {
      setLoading(true);
      const response = await axiosClient.get('/payments/security-deposits');
      if (response.success) {
        setDeposits(response.data);
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to load security deposits');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeposits();
  }, []);

  return (
    <div className="space-y-6 bg-neutral-50 min-h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <ShieldCheck size={20} className="text-blue-600" /> Security Deposits & Payment Ledger
          </h1>
          <p className="text-xs text-neutral-500">Immutable audit ledger tracking held deposits, penalties, and customer refunds</p>
        </div>
        <Button variant="secondary" size="sm" icon={RefreshCw} onClick={fetchDeposits} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="text-center py-8 text-neutral-500 text-xs font-bold">Loading security deposits...</div>
          ) : deposits.length === 0 ? (
            <div className="text-center py-8 text-neutral-500 text-xs font-bold">No security deposits found.</div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 text-neutral-500 uppercase font-bold bg-neutral-50">
                  <th className="py-3 px-3">Deposit Ref</th>
                  <th className="py-3 px-3">Order Ref</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Deposit Held Amount</th>
                  <th className="py-3 px-3">Date Locked</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Reason / Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 font-medium text-neutral-800">
                {deposits.map((d) => (
                  <tr key={d.id} className="hover:bg-neutral-50">
                    <td className="py-3 px-3 font-bold text-neutral-900">{d.id.substring(0, 8).toUpperCase()}</td>
                    <td className="py-3 px-3 font-semibold">{d.rentalOrder?.orderNumber}</td>
                    <td className="py-3 px-3">{d.rentalOrder?.customer?.fullName || 'Walk-in'}</td>
                    <td className="py-3 px-3 font-extrabold text-blue-700">₹{Number(d.amount).toLocaleString('en-IN')}</td>
                    <td className="py-3 px-3 text-neutral-500">{new Date(d.heldAt).toLocaleDateString()}</td>
                    <td className="py-3 px-3">
                      <Badge variant={d.status === 'HELD' ? 'info' : d.status === 'REFUNDED' ? 'success' : d.status === 'FORFEITED' ? 'danger' : 'warning'}>
                        {d.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-3 text-right text-neutral-500 text-[10px]">
                      {d.refunds && d.refunds.length > 0 ? d.refunds[0].reason : 'N/A'}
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
