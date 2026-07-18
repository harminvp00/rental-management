import React, { useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Input } from '../../../components/ui/Input';
import { Wrench, Plus, AlertTriangle, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

export function AdminRepairsPage() {
  const [repairs, setRepairs] = useState([
    { id: 'WO-001', barcode: 'BC-DRILL-01', item: 'DeWalt Cordless Drill', issue: 'Motor housing cracked', repairCost: '₹350', status: 'IN_PROGRESS' },
    { id: 'WO-002', barcode: 'BC-SOFA-001', item: 'Luxury Sofa Set', issue: 'Cushion stain cleaning', repairCost: '₹200', status: 'RESTORED' }
  ]);

  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleCreateRepair = (e) => {
    e.preventDefault();
    const form = e.target;
    const newRepair = {
      id: `WO-00${repairs.length + 1}`,
      barcode: form.barcode.value,
      item: form.item.value,
      issue: form.issue.value,
      repairCost: `₹${form.cost.value}`,
      status: 'IN_PROGRESS'
    };
    setRepairs([newRepair, ...repairs]);
    toast.success('Workstation Repair Order Scheduled!');
    setIsModalOpen(false);
  };

  const markRestored = (id) => {
    setRepairs(repairs.map(r => r.id === id ? { ...r, status: 'RESTORED' } : r));
    toast.success(`Asset ${id} repaired and restored back to AVAILABLE inventory!`);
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
        <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsModalOpen(true)}>
          New Repair Order
        </Button>
      </div>

      <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 text-neutral-500 uppercase font-bold bg-neutral-50">
                <th className="py-3 px-3">Work Order ID</th>
                <th className="py-3 px-3">Asset Barcode</th>
                <th className="py-3 px-3">Item Description</th>
                <th className="py-3 px-3">Reported Damage / Issue</th>
                <th className="py-3 px-3">Repair Charge</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 font-medium text-neutral-800">
              {repairs.map((r) => (
                <tr key={r.id} className="hover:bg-neutral-50">
                  <td className="py-3 px-3 font-bold text-neutral-900">{r.id}</td>
                  <td className="py-3 px-3 font-semibold">{r.barcode}</td>
                  <td className="py-3 px-3">{r.item}</td>
                  <td className="py-3 px-3 text-neutral-600">{r.issue}</td>
                  <td className="py-3 px-3 font-extrabold text-neutral-900">{r.repairCost}</td>
                  <td className="py-3 px-3">
                    <Badge variant={r.status === 'RESTORED' ? 'success' : 'warning'}>{r.status}</Badge>
                  </td>
                  <td className="py-3 px-3 text-right">
                    {r.status !== 'RESTORED' && (
                      <Button size="sm" variant="secondary" icon={CheckCircle2} onClick={() => markRestored(r.id)}>
                        Restore Stock
                      </Button>
                    )}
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
            <h2 className="text-base font-bold text-neutral-900">Create Work Order</h2>
            <form onSubmit={handleCreateRepair} className="space-y-3">
              <Input label="Asset Barcode" name="barcode" defaultValue="BC-DRILL-01" required />
              <Input label="Item Name" name="item" placeholder="DeWalt Cordless Drill" required />
              <Input label="Reported Damage Issue" name="issue" placeholder="Handle trigger repair" required />
              <Input label="Estimated Cost (₹)" name="cost" type="number" placeholder="250" required />
              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200">
                <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                <Button type="submit" variant="primary">Create Work Order</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
