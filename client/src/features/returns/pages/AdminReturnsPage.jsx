import React, { useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { RotateCcw, AlertTriangle, CheckCircle2, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast';

export function AdminReturnsPage() {
  const [returns, setReturns] = useState([
    { id: 'RET-001', orderRef: 'SO0010', customer: 'John Miller', dueDate: 'Jul 10, 6:30pm', actualDate: 'Jul 18, 5:00pm', overdueHours: 190, penaltyCalculated: '₹450', status: 'OVERDUE_PENALTY_APPLIED' },
    { id: 'RET-002', orderRef: 'SO0012', customer: 'Alex Rivera', dueDate: 'Jul 11, 9:00am', actualDate: 'Jul 11, 8:45am', overdueHours: 0, penaltyCalculated: '₹0', status: 'ON_TIME_RETURNED' }
  ]);

  const processReturnCheckin = (id) => {
    toast.success(`Asset return check-in verified for ${id}! Deposit updated.`);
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
      </div>

      <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 text-neutral-500 uppercase font-bold bg-neutral-50">
                <th className="py-3 px-3">Return Task ID</th>
                <th className="py-3 px-3">Order Ref</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Scheduled Return Due</th>
                <th className="py-3 px-3">Actual Check-in</th>
                <th className="py-3 px-3">Overdue Delay</th>
                <th className="py-3 px-3">Late Fee Penalty</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 font-medium text-neutral-800">
              {returns.map((r) => (
                <tr key={r.id} className="hover:bg-neutral-50">
                  <td className="py-3 px-3 font-bold text-neutral-900">{r.id}</td>
                  <td className="py-3 px-3 font-semibold">{r.orderRef}</td>
                  <td className="py-3 px-3">{r.customer}</td>
                  <td className="py-3 px-3 text-neutral-600">{r.dueDate}</td>
                  <td className="py-3 px-3 text-neutral-600">{r.actualDate}</td>
                  <td className="py-3 px-3 font-bold text-neutral-900">{r.overdueHours} Hours</td>
                  <td className="py-3 px-3 font-extrabold text-red-600">{r.penaltyCalculated}</td>
                  <td className="py-3 px-3">
                    <Badge variant={r.status === 'ON_TIME_RETURNED' ? 'success' : 'danger'}>{r.status}</Badge>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <Button size="sm" variant="secondary" icon={CheckCircle2} onClick={() => processReturnCheckin(r.id)}>
                      Verify Check-in
                    </Button>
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
