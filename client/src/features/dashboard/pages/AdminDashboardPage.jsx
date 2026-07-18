import React, { useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import {
  ShoppingBag,
  Clock,
  AlertTriangle,
  DollarSign,
  ShieldCheck,
  RotateCcw,
  Search,
  Plus,
  Filter,
  TrendingUp
} from 'lucide-react';

export function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('TODAY');

  const stats = [
    { label: 'Active Rentals', value: '42', change: '+12%', icon: ShoppingBag, color: 'text-neutral-900' },
    { label: 'Rentals Due Today', value: '8', change: 'Require Return', icon: Clock, color: 'text-amber-600' },
    { label: 'Overdue Rentals', value: '3', change: 'Action Needed', icon: AlertTriangle, color: 'text-red-600' },
    { label: 'Rental Revenue', value: '₹1,945', change: '+8.4%', icon: DollarSign, color: 'text-emerald-600' },
    { label: 'Deposits Held', value: '₹710', change: 'Locked', icon: ShieldCheck, color: 'text-blue-600' },
    { label: 'Late Fees Collected', value: '₹235', change: 'This Week', icon: RotateCcw, color: 'text-purple-600' }
  ];

  const orders = [
    { ref: 'SO0001', customer: 'Wood Corner', status: 'Reserved', pickup: 'Jul 6, 6:30pm', returnDate: 'Jul 10, 6:30pm', total: '₹1,520', invoiceStatus: 'Invoiced', badge: 'info' },
    { ref: 'SO0005', customer: 'Smith Enterprise', status: 'Picked Up', pickup: 'Jul 10, 6:30pm', returnDate: 'Jul 10, 8:30pm', total: '₹1,520', invoiceStatus: 'Confirmed', badge: 'success' },
    { ref: 'SO0010', customer: 'John Miller', status: 'Late Pickup', pickup: 'Jul 6, 6:30pm', returnDate: 'Jul 10, 6:30pm', total: '₹1,520', invoiceStatus: 'Invoiced', badge: 'danger' },
    { ref: 'SO0012', customer: 'Alex Rivera', status: 'Quotation', pickup: 'Jul 3, 9:00pm', returnDate: 'Jul 11, 9:00am', total: '₹1,520', invoiceStatus: 'Quotation Sent', badge: 'warning' },
    { ref: 'SO0020', customer: 'Sam Wilson', status: 'Cancelled', pickup: 'Jul 3, 9:00pm', returnDate: 'Jul 11, 9:00am', total: '₹1,520', invoiceStatus: 'Nothing to Invoice', badge: 'neutral' }
  ];

  return (
    <div className="space-y-6 bg-neutral-50 min-h-full">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 tracking-tight">Rental Operations Dashboard</h1>
          <p className="text-xs text-neutral-500">Real-time oversight of active rentals, returns, and deposit held status</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" icon={Filter}>Filter</Button>
          <Button variant="primary" size="sm" icon={Plus}>New Order</Button>
        </div>
      </div>

      {/* 1. KPI Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {stats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <div key={idx} className="bg-white border border-neutral-200 rounded-xl p-4 space-y-2 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">{stat.label}</span>
                <Icon size={16} className={stat.color} />
              </div>
              <div className="flex items-baseline justify-between pt-1">
                <span className="text-xl font-extrabold text-neutral-900">{stat.value}</span>
                <span className="text-[10px] font-semibold text-neutral-500 flex items-center gap-0.5">
                  <TrendingUp size={10} className="text-emerald-600" /> {stat.change}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* 2. Operational Orders Table */}
      <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-4 shadow-xs">
        
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-200">
          <div className="flex items-center gap-2">
            {[
              { id: 'TODAY', label: '2 Today' },
              { id: 'PICKUP', label: '3 Pickup' },
              { id: 'RETURN', label: '3 Return' },
              { id: 'LATE', label: '1 Late Overdue' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                  activeTab === tab.id
                    ? 'bg-neutral-900 text-white shadow-xs'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
              <input
                type="text"
                placeholder="Search order ref, customer..."
                className="w-48 pl-8 py-1.5 text-xs bg-neutral-50 border border-neutral-200 rounded-lg text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900"
              />
            </div>
          </div>
        </div>

        {/* Data Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 text-neutral-500 uppercase tracking-wider font-bold bg-neutral-50/50">
                <th className="py-3 px-3">Order Ref</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3">Pickup Date</th>
                <th className="py-3 px-3">Return Date</th>
                <th className="py-3 px-3">Total</th>
                <th className="py-3 px-3">Invoice Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 font-medium text-neutral-800">
              {orders.map((row, idx) => (
                <tr key={idx} className="hover:bg-neutral-50 transition-colors">
                  <td className="py-3.5 px-3 font-bold text-neutral-900">{row.ref}</td>
                  <td className="py-3.5 px-3 font-semibold text-neutral-800">{row.customer}</td>
                  <td className="py-3.5 px-3">
                    <Badge variant={row.badge}>{row.status}</Badge>
                  </td>
                  <td className="py-3.5 px-3 text-neutral-600">{row.pickup}</td>
                  <td className="py-3.5 px-3 text-neutral-600">{row.returnDate}</td>
                  <td className="py-3.5 px-3 font-extrabold text-neutral-900">{row.total}</td>
                  <td className="py-3.5 px-3">
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded bg-neutral-100 text-neutral-700 border border-neutral-200">
                      {row.invoiceStatus}
                    </span>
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
