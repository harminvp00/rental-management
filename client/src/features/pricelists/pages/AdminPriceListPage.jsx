import React, { useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Input } from '../../../components/ui/Input';
import { CreditCard, Plus, Clock, DollarSign, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';

export function AdminPriceListPage() {
  const [pricelists, setPricelists] = useState([
    { id: '1', name: 'Standard Retail Rental 2026', period: 'DAILY', validFrom: '2026-01-01', validTo: '2026-12-31', status: 'ACTIVE', rate: '₹499/day' },
    { id: '2', name: 'Corporate Long-Term Discount', period: 'MONTHLY', validFrom: '2026-01-01', validTo: '2026-12-31', status: 'ACTIVE', rate: '₹7999/month' },
    { id: '3', name: 'Event Weekend Special Rate', period: 'HOURLY', validFrom: '2026-06-01', validTo: '2026-09-01', status: 'ACTIVE', rate: '₹99/hour' }
  ]);

  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleAddPrice = (e) => {
    e.preventDefault();
    const form = e.target;
    const newItem = {
      id: Date.now().toString(),
      name: form.name.value,
      period: form.period.value,
      validFrom: form.validFrom.value,
      validTo: form.validTo.value,
      status: 'ACTIVE',
      rate: `₹${form.rate.value}/${form.period.value.toLowerCase()}`
    };
    setPricelists([newItem, ...pricelists]);
    toast.success('Dynamic Price List Created!');
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6 bg-neutral-50 min-h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <CreditCard size={20} /> Master Rental Periods & Price Lists
          </h1>
          <p className="text-xs text-neutral-500">Configure time-bound rental rates across Hourly, Daily, Weekly, and Monthly durations</p>
        </div>
        <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsModalOpen(true)}>
          Create Price List
        </Button>
      </div>

      <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 text-neutral-500 uppercase font-bold bg-neutral-50">
                <th className="py-3 px-3">Price List Name</th>
                <th className="py-3 px-3">Rental Duration Unit</th>
                <th className="py-3 px-3">Base Rate</th>
                <th className="py-3 px-3">Validity Period</th>
                <th className="py-3 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 font-medium text-neutral-800">
              {pricelists.map((item) => (
                <tr key={item.id} className="hover:bg-neutral-50">
                  <td className="py-3 px-3 font-bold text-neutral-900">{item.name}</td>
                  <td className="py-3 px-3 font-semibold text-neutral-700">{item.period}</td>
                  <td className="py-3 px-3 font-extrabold text-neutral-900">{item.rate}</td>
                  <td className="py-3 px-3 text-neutral-500">{item.validFrom} to {item.validTo}</td>
                  <td className="py-3 px-3">
                    <Badge variant="success">{item.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/40 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md p-6 rounded-xl border border-neutral-200 space-y-4 shadow-xl">
            <h2 className="text-base font-bold text-neutral-900">Create Price List Schedule</h2>
            <form onSubmit={handleAddPrice} className="space-y-3">
              <Input label="Price List Name" name="name" placeholder="e.g. Festival Season Rates" required />
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Rental Period</label>
                <select name="period" className="input py-2 text-xs">
                  <option value="HOURLY">HOURLY</option>
                  <option value="DAILY">DAILY</option>
                  <option value="WEEKLY">WEEKLY</option>
                  <option value="MONTHLY">MONTHLY</option>
                </select>
              </div>
              <Input label="Rate Amount (₹)" name="rate" type="number" placeholder="499" min="1" required />
              <div className="grid grid-cols-2 gap-3">
                <Input label="Valid From" name="validFrom" type="date" defaultValue="2026-07-01" required />
                <Input label="Valid To" name="validTo" type="date" defaultValue="2026-12-31" required />
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200">
                <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                <Button type="submit" variant="primary">Create Schedule</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
