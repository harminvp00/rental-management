import React, { useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { ShieldCheck, DollarSign, RotateCcw, Lock } from 'lucide-react';
import toast from 'react-hot-toast';

export function AdminPaymentsPage() {
  const [deposits, setDeposits] = useState([
    { id: 'DEP-001', orderRef: 'SO0001', customer: 'Wood Corner', amount: '₹1,000', status: 'HELD', date: '2026-07-18' },
    { id: 'DEP-002', orderRef: 'SO0005', customer: 'Smith Enterprise', amount: '₹2,500', status: 'HELD', date: '2026-07-17' },
    { id: 'DEP-003', orderRef: 'SO0012', customer: 'Alex Rivera', amount: '₹500', status: 'REFUNDED', date: '2026-07-15' }
  ]);

  const handleRefund = (id) => {
    setDeposits(deposits.map(d => d.id === id ? { ...d, status: 'REFUNDED' } : d));
    toast.success(`Security Deposit ${id} refunded to customer!`);
  };

  return (
    <div className="space-y-6 bg-neutral-50 min-h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <ShieldCheck size={20} className="text-blue-600" /> Security Deposits & Payment Ledger
          </h1>
          <p className="text-xs text-neutral-500">Immutable audit ledger tracking held deposits, penalties, and customer refunds</p>
        </div>
      </div>

      <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 text-neutral-500 uppercase font-bold bg-neutral-50">
                <th className="py-3 px-3">Deposit ID</th>
                <th className="py-3 px-3">Order Ref</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Deposit Held Amount</th>
                <th className="py-3 px-3">Date Locked</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 font-medium text-neutral-800">
              {deposits.map((d) => (
                <tr key={d.id} className="hover:bg-neutral-50">
                  <td className="py-3 px-3 font-bold text-neutral-900">{d.id}</td>
                  <td className="py-3 px-3 font-semibold">{d.orderRef}</td>
                  <td className="py-3 px-3">{d.customer}</td>
                  <td className="py-3 px-3 font-extrabold text-blue-700">{d.amount}</td>
                  <td className="py-3 px-3 text-neutral-500">{d.date}</td>
                  <td className="py-3 px-3">
                    <Badge variant={d.status === 'HELD' ? 'info' : 'success'}>{d.status}</Badge>
                  </td>
                  <td className="py-3 px-3 text-right">
                    {d.status === 'HELD' && (
                      <Button size="sm" variant="secondary" icon={RotateCcw} onClick={() => handleRefund(d.id)}>
                        Issue Refund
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
