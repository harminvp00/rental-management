import React, { useState, useEffect } from 'react';
import { Button } from '../../../components/ui/Button';
import { BarChart3, Download, TrendingUp } from 'lucide-react';
import { axiosClient } from '../../../services/api/axiosClient';
import toast from 'react-hot-toast';

export function AdminReportsPage() {
  const [metrics, setMetrics] = useState({
    activeRentals: 0,
    rentalRevenue: 0,
    lateFeesCollected: 0
  });
  const [loading, setLoading] = useState(true);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const response = await axiosClient.get('/dashboard');
      if (response.success) {
        setMetrics(response.data);
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to load business reports metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, []);

  const exportCSV = async () => {
    try {
      toast.loading('Preparing report export...');
      const response = await axiosClient.get('/rentals');
      if (response.success && response.data) {
        const orders = response.data;
        const csvHeaders = 'Order ID,Customer,Start Date,End Date,Subtotal,Deposit,Total,Status\n';
        const csvRows = orders.map(o => 
          `"${o.orderNumber}","${o.customer?.fullName || 'Walk-in'}","${new Date(o.startDate).toLocaleDateString()}","${new Date(o.endDate).toLocaleDateString()}",${o.subtotalAmount},${o.depositAmount},${o.totalAmount},"${o.status}"`
        ).join('\n');
        
        const blob = new Blob([csvHeaders + csvRows], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.setAttribute('download', `Rental_Business_Report_${new Date().toISOString().slice(0,10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.dismiss();
        toast.success('Business report CSV downloaded successfully!');
      } else {
        toast.dismiss();
        toast.error('No rental data found to export');
      }
    } catch (error) {
      toast.dismiss();
      console.error(error);
      toast.error('Failed to export reports');
    }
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
        <Button variant="secondary" size="sm" icon={Download} onClick={exportCSV} disabled={loading}>
          Export Report
        </Button>
      </div>

      {loading ? (
        <div className="text-xs text-neutral-500 font-bold text-center py-10">Loading reports metrics...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="card p-5 bg-white border border-neutral-200 rounded-xl space-y-2 shadow-xs">
            <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Gross Rental Revenue</p>
            <p className="text-2xl font-black text-neutral-900">₹{metrics.rentalRevenue.toLocaleString('en-IN')}</p>
            <p className="text-xs text-emerald-600 font-bold flex items-center gap-1">
              <TrendingUp size={14} /> Active Revenue Ledger
            </p>
          </div>
          <div className="card p-5 bg-white border border-neutral-200 rounded-xl space-y-2 shadow-xs">
            <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Active Rentals Count</p>
            <p className="text-2xl font-black text-neutral-900">{metrics.activeRentals} Units</p>
            <p className="text-xs text-neutral-500">Currently in customer possession</p>
          </div>
          <div className="card p-5 bg-white border border-neutral-200 rounded-xl space-y-2 shadow-xs">
            <p className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Total Late Penalties Collected</p>
            <p className="text-2xl font-black text-neutral-900">₹{metrics.lateFeesCollected.toLocaleString('en-IN')}</p>
            <p className="text-xs text-purple-700 font-bold">100% Auto-reconciled</p>
          </div>
        </div>
      )}
    </div>
  );
}
