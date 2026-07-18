import React from 'react';
import { Button } from '../../../components/ui/Button';
import { BarChart3, Download, TrendingUp, DollarSign, ShoppingBag, ShieldCheck } from 'lucide-react';
import toast from 'react-hot-toast';

export function AdminReportsPage() {
  const exportCSV = () => {
    toast.success('Exporting Rental Business Analytics CSV...');
  };

  return (
    <div className="space-y-6 bg-neutral-50 min-h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <BarChart3 size={20} /> Executive Business Analytics & Reports
          </h1>
          <p className="text-xs text-neutral-500">Comprehensive operational insight into rental revenue, asset utilization, and deposit holds</p>
        </div>
        <Button variant="secondary" size="sm" icon={Download} onClick={exportCSV}>
          Export Report
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="card p-5 border-neutral-200 space-y-2">
          <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Gross Rental Revenue</p>
          <p className="text-2xl font-black text-neutral-900">₹148,920</p>
          <p className="text-xs text-emerald-600 font-bold flex items-center gap-1">
            <TrendingUp size={14} /> +14.2% from last month
          </p>
        </div>
        <div className="card p-5 border-neutral-200 space-y-2">
          <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Asset Utilization Rate</p>
          <p className="text-2xl font-black text-neutral-900">88.4%</p>
          <p className="text-xs text-neutral-500">Highest demand: Electronics & Furniture</p>
        </div>
        <div className="card p-5 border-neutral-200 space-y-2">
          <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Total Late Penalties Collected</p>
          <p className="text-2xl font-black text-neutral-900">₹12,450</p>
          <p className="text-xs text-purple-700 font-bold">100% Auto-reconciled</p>
        </div>
      </div>
    </div>
  );
}
