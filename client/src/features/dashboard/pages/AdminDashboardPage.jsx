import React, { useState, useEffect } from 'react';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import {
  ShoppingBag,
  Clock,
  AlertTriangle,
  DollarSign,
  ShieldCheck,
  RotateCcw,
  RefreshCw
} from 'lucide-react';
import { axiosClient } from '../../../services/api/axiosClient';
import toast from 'react-hot-toast';

export function AdminDashboardPage() {
  const [metrics, setMetrics] = useState({
    activeRentals: 0,
    rentalsDueToday: 0,
    overdueRentals: 0,
    rentalRevenue: 0,
    depositsHeld: 0,
    lateFeesCollected: 0
  });

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const metricsResponse = await axiosClient.get('/dashboard');
      const ordersResponse = await axiosClient.get('/rentals');

      if (metricsResponse.success) {
        setMetrics(metricsResponse.data);
      }
      if (ordersResponse.success) {
        setOrders(ordersResponse.data.slice(0, 10)); // Top 10 recent orders
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to load dashboard metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const stats = [
    { label: 'Active Rentals', value: metrics.activeRentals, icon: ShoppingBag, color: 'text-neutral-900' },
    { label: 'Due Today', value: metrics.rentalsDueToday, icon: Clock, color: 'text-amber-600' },
    { label: 'Overdue Rentals', value: metrics.overdueRentals, icon: AlertTriangle, color: 'text-red-600' },
    { label: 'Rental Revenue', value: `₹${metrics.rentalRevenue.toLocaleString('en-IN')}`, icon: DollarSign, color: 'text-emerald-600' },
    { label: 'Deposits Held', value: `₹${metrics.depositsHeld.toLocaleString('en-IN')}`, icon: ShieldCheck, color: 'text-blue-600' },
    { label: 'Late Fees', value: `₹${metrics.lateFeesCollected.toLocaleString('en-IN')}`, icon: RotateCcw, color: 'text-purple-600' }
  ];

  return (
    <div className="space-y-6 bg-neutral-50 min-h-full">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 tracking-tight">Rental Operations Dashboard</h1>
          <p className="text-xs text-neutral-500">Real-time oversight of active rentals, returns, and deposit held status</p>
        </div>
        <Button variant="secondary" size="sm" icon={RefreshCw} onClick={fetchDashboardData} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh Stats'}
        </Button>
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
              </div>
            </div>
          );
        })}
      </div>

      {/* 2. Operational Orders Table */}
      <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-4 shadow-xs">
        <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-wider">Recent Orders Activity</h3>

        {/* Data Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="text-center py-6 text-neutral-500 text-xs">Loading orders...</div>
          ) : orders.length === 0 ? (
            <div className="text-center py-6 text-neutral-500 text-xs">No recent orders.</div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 text-neutral-500 uppercase tracking-wider font-bold bg-neutral-50/50">
                  <th className="py-3 px-3">Order Ref</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Start Date</th>
                  <th className="py-3 px-3">End Date</th>
                  <th className="py-3 px-3">Total Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 font-medium text-neutral-800">
                {orders.map((row) => (
                  <tr key={row.id} className="hover:bg-neutral-50 transition-colors">
                    <td className="py-3.5 px-3 font-bold text-neutral-900">{row.orderNumber}</td>
                    <td className="py-3.5 px-3 font-semibold text-neutral-800">{row.customer?.fullName || 'Walk-in'}</td>
                    <td className="py-3.5 px-3">
                      <Badge variant={row.status === 'COMPLETED' ? 'success' : row.status === 'ACTIVE' ? 'info' : row.status === 'CANCELLED' ? 'danger' : 'warning'}>
                        {row.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-3 text-neutral-600">{new Date(row.startDate).toLocaleDateString()}</td>
                    <td className="py-3.5 px-3 text-neutral-600">{new Date(row.endDate).toLocaleDateString()}</td>
                    <td className="py-3.5 px-3 font-extrabold text-neutral-900">₹{Number(row.totalAmount).toLocaleString('en-IN')}</td>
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
