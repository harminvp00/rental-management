import React, { useState, useEffect } from 'react';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { ShoppingBag, RefreshCw, Printer, Trash2 } from 'lucide-react';
import { axiosClient } from '../../../services/api/axiosClient';
import toast from 'react-hot-toast';

export function AdminRentalOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const response = await axiosClient.get('/rentals');
      if (response.success) {
        setOrders(response.data);
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to load rental orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const updateStatus = async (id, nextStatus) => {
    try {
      const response = await axiosClient.put(`/rentals/${id}/status`, { status: nextStatus });
      if (response.success) {
        toast.success(`Order state updated to ${nextStatus}!`);
        fetchOrders();
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to update order status');
    }
  };

  const handleCancelOrder = async (id) => {
    if (!window.confirm('Are you sure you want to cancel this order? This will release reserved stock assets.')) {
      return;
    }
    try {
      const response = await axiosClient.post(`/rentals/${id}/cancel`);
      if (response.success) {
        toast.success('Rental order cancelled successfully!');
        fetchOrders();
      }
    } catch (error) {
      console.error(error);
      toast.error('Failed to cancel rental order');
    }
  };

  const renderStatusAction = (order) => {
    const status = order.status;
    if (status === 'COMPLETED') {
      return <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Completed</span>;
    }
    if (status === 'CANCELLED') {
      return <span className="text-[10px] text-red-500 font-bold uppercase tracking-wider">Cancelled</span>;
    }

    return (
      <div className="flex gap-1.5 justify-end items-center flex-wrap">
        {status === 'PENDING_PAYMENT' && (
          <Button size="xs" variant="primary" onClick={() => updateStatus(order.id, 'CONFIRMED')}>
            Collect Payment
          </Button>
        )}
        {status === 'CONFIRMED' && (
          <Button size="xs" variant="primary" onClick={() => updateStatus(order.id, 'PICKED_UP')}>
            Dispatch Pickup
          </Button>
        )}
        {status === 'PICKED_UP' && (
          <Button size="xs" variant="primary" onClick={() => updateStatus(order.id, 'ACTIVE')}>
            Activate Possession
          </Button>
        )}
        {status === 'ACTIVE' && (
          <Button size="xs" variant="primary" onClick={() => updateStatus(order.id, 'RETURNED')}>
            Check-in Return
          </Button>
        )}
        {status === 'RETURNED' && (
          <Button size="xs" variant="primary" onClick={() => updateStatus(order.id, 'COMPLETED')}>
            Complete Rental
          </Button>
        )}
        {(status === 'PENDING_PAYMENT' || status === 'CONFIRMED') && (
          <Button size="xs" variant="ghost" className="text-red-500 hover:bg-red-50" icon={Trash2} onClick={() => handleCancelOrder(order.id)}>
            Cancel
          </Button>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6 bg-neutral-50 min-h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <ShoppingBag size={20} /> Rental Orders Lifecycle
          </h1>
          <p className="text-xs text-neutral-500">Manage order states: PENDING_PAYMENT ➔ CONFIRMED ➔ PICKED_UP ➔ ACTIVE ➔ RETURNED ➔ COMPLETED</p>
        </div>
        <Button variant="secondary" size="sm" icon={RefreshCw} onClick={fetchOrders} disabled={loading}>
          {loading ? 'Refreshing...' : 'Refresh'}
        </Button>
      </div>

      <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs">
        <div className="overflow-x-auto">
          {loading ? (
            <div className="text-center py-8 text-neutral-500 text-xs font-bold">Loading rental orders...</div>
          ) : orders.length === 0 ? (
            <div className="text-center py-8 text-neutral-500 text-xs font-bold">No rental orders found.</div>
          ) : (
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 text-neutral-500 uppercase font-bold bg-neutral-50">
                  <th className="py-3 px-3">Order Ref</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Rental Dates</th>
                  <th className="py-3 px-3">Order Total</th>
                  <th className="py-3 px-3">Order Date</th>
                  <th className="py-3 px-3">State Machine Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 font-medium text-neutral-800">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-neutral-50">
                    <td className="py-3 px-3 font-bold text-neutral-900">{o.orderNumber}</td>
                    <td className="py-3 px-3 font-semibold">{o.customer?.fullName || 'Walk-in'}</td>
                    <td className="py-3 px-3 text-neutral-600">
                      {new Date(o.startDate).toLocaleDateString()} - {new Date(o.endDate).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-3 font-extrabold text-neutral-900">₹{Number(o.totalAmount).toLocaleString('en-IN')}</td>
                    <td className="py-3 px-3 text-neutral-500">{new Date(o.createdAt).toLocaleDateString()}</td>
                    <td className="py-3 px-3">
                      <Badge variant={o.status === 'COMPLETED' ? 'success' : o.status === 'ACTIVE' ? 'info' : o.status === 'CANCELLED' ? 'danger' : 'warning'}>
                        {o.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-3 text-right space-x-2 flex justify-end items-center">
                      <Button size="xs" variant="secondary" icon={Printer} onClick={() => setSelectedInvoice(o)}>
                        Invoice
                      </Button>
                      {renderStatusAction(o)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Invoice Printable Preview Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/40 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white w-full max-w-2xl p-6 rounded-xl border border-neutral-200 space-y-6 shadow-xl my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-neutral-200 pb-3 print:hidden">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">Invoice Download Console</span>
              <div className="flex gap-2">
                <Button size="sm" variant="primary" onClick={() => window.print()}>Print / Download PDF</Button>
                <Button size="sm" variant="secondary" onClick={() => setSelectedInvoice(null)}>Close</Button>
              </div>
            </div>

            <div className="p-4 space-y-6">
              {/* Header Invoice Brand */}
              <div className="flex justify-between items-start border-b-2 border-neutral-900 pb-4">
                <div>
                  <h1 className="text-2xl font-black tracking-tight text-neutral-900">RentPe ERP</h1>
                  <span className="text-[10px] text-neutral-500 font-mono">ESTD. 2026 | INVOICE SHEET</span>
                </div>
                <div className="text-right">
                  <h2 className="text-lg font-black text-neutral-900 uppercase">Invoice</h2>
                  <span className="text-xs font-bold text-neutral-600 block">{selectedInvoice.orderNumber}</span>
                  <span className="text-[10px] text-neutral-500 block">Date: {new Date(selectedInvoice.createdAt).toLocaleDateString()}</span>
                </div>
              </div>

              {/* Bill To & Ship To */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div>
                  <span className="text-[9px] font-black uppercase tracking-wider text-neutral-400 block mb-1">Billed To Customer</span>
                  <span className="font-bold text-neutral-800">{selectedInvoice.customer?.fullName || 'Walk-in Customer'}</span>
                  <span className="block text-neutral-500">{selectedInvoice.customer?.email || 'Walk-in'}</span>
                </div>
                <div className="text-right">
                  <span className="text-[9px] font-black uppercase tracking-wider text-neutral-400 block mb-1">Company Details</span>
                  <span className="font-bold text-neutral-800">RentPe Operations Ltd.</span>
                  <span className="block text-neutral-500">GSTIN: 27AAACR1234F1ZP</span>
                </div>
              </div>

              {/* Items List */}
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b-2 border-neutral-900 text-neutral-600 font-bold bg-neutral-50">
                    <th className="py-2 px-1">Rented Spec SKU</th>
                    <th className="py-2 px-1 text-center">Qty</th>
                    <th className="py-2 px-1 text-right">Price Rate</th>
                    <th className="py-2 px-1 text-right">Term Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 font-medium">
                  {selectedInvoice.items?.map((item) => (
                    <tr key={item.id} className="text-neutral-800">
                      <td className="py-2 px-1 font-bold text-neutral-900">
                        {item.productVariant?.sku || 'Equipment Item'}
                      </td>
                      <td className="py-2 px-1 text-center font-bold">{item.quantity || 1}</td>
                      <td className="py-2 px-1 text-right">₹{Number(item.unitPrice || 100).toLocaleString('en-IN')}</td>
                      <td className="py-2 px-1 text-right font-black text-neutral-900">
                        ₹{(Number(item.unitPrice || 100) * Number(item.quantity || 1)).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  )) || (
                    <tr className="text-neutral-800">
                      <td className="py-2 px-1 font-bold text-neutral-900">Equipment Rental Services</td>
                      <td className="py-2 px-1 text-center font-bold">1</td>
                      <td className="py-2 px-1 text-right">₹{Number(selectedInvoice.subtotalAmount).toLocaleString('en-IN')}</td>
                      <td className="py-2 px-1 text-right font-black text-neutral-900">
                        ₹{Number(selectedInvoice.subtotalAmount).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>

              {/* Price Calculations */}
              <div className="border-t border-neutral-200 pt-4 flex justify-end">
                <div className="w-64 space-y-1.5 text-xs">
                  <div className="flex justify-between text-neutral-500 font-bold">
                    <span>Subtotal:</span>
                    <span>₹{Number(selectedInvoice.subtotalAmount).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-blue-600 font-bold">
                    <span>Security Deposit (Refundable):</span>
                    <span>₹{Number(selectedInvoice.depositAmount).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="flex justify-between text-neutral-900 font-black text-sm border-t border-neutral-900 pt-1.5">
                    <span>Grand Total:</span>
                    <span>₹{Number(selectedInvoice.totalAmount).toLocaleString('en-IN')}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
