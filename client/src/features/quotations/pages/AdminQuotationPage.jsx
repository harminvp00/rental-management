import React, { useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Input } from '../../../components/ui/Input';
import { FileText, Plus, Search, Printer, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

export function AdminQuotationPage() {
  const [quotes, setQuotes] = useState([
    { id: 'Q-001', customer: 'Acme Corp', total: '₹4,500', status: 'DRAFT', date: '2026-07-18', items: '2 Items' },
    { id: 'Q-002', customer: 'Global Events Ltd', total: '₹12,000', status: 'SENT', date: '2026-07-17', items: '5 Items' }
  ]);

  const [isModalOpen, setIsModalOpen] = useState(false);

  const handleCreateQuote = (e) => {
    e.preventDefault();
    const form = e.target;
    const newQuote = {
      id: `Q-00${quotes.length + 1}`,
      customer: form.customer.value,
      total: `₹${form.amount.value}`,
      status: 'DRAFT',
      date: new Date().toISOString().split('T')[0],
      items: `${form.items.value} Items`
    };
    setQuotes([newQuote, ...quotes]);
    toast.success('In-Store Quotation Created!');
    setIsModalOpen(false);
  };

  const convertToOrder = (id) => {
    setQuotes(quotes.map(q => q.id === id ? { ...q, status: 'CONVERTED' } : q));
    toast.success(`Quote ${id} converted to Confirmed Rental Order!`);
  };

  return (
    <div className="space-y-6 bg-neutral-50 min-h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <FileText size={20} /> In-Store Quotation Builder & POS Quotes
          </h1>
          <p className="text-xs text-neutral-500">Create walk-in customer quotes, calculate taxes, and convert accepted quotes to orders</p>
        </div>
        <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsModalOpen(true)}>
          New Quotation
        </Button>
      </div>

      <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 text-neutral-500 uppercase font-bold bg-neutral-50">
                <th className="py-3 px-3">Quote Ref</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Items</th>
                <th className="py-3 px-3">Total Quote Amount</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 font-medium text-neutral-800">
              {quotes.map((q) => (
                <tr key={q.id} className="hover:bg-neutral-50">
                  <td className="py-3 px-3 font-bold text-neutral-900">{q.id}</td>
                  <td className="py-3 px-3">{q.customer}</td>
                  <td className="py-3 px-3 text-neutral-600">{q.items}</td>
                  <td className="py-3 px-3 font-extrabold text-neutral-900">{q.total}</td>
                  <td className="py-3 px-3 text-neutral-500">{q.date}</td>
                  <td className="py-3 px-3">
                    <Badge variant={q.status === 'CONVERTED' ? 'success' : 'warning'}>{q.status}</Badge>
                  </td>
                  <td className="py-3 px-3 text-right space-x-2">
                    <button onClick={() => toast.success(`Opening printable PDF for ${q.id}`)} className="p-1 text-neutral-500 hover:text-neutral-900">
                      <Printer size={16} />
                    </button>
                    {q.status !== 'CONVERTED' && (
                      <Button size="sm" variant="secondary" onClick={() => convertToOrder(q.id)}>
                        Convert Order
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
            <h2 className="text-base font-bold text-neutral-900">Create Walk-In Quote</h2>
            <form onSubmit={handleCreateQuote} className="space-y-3">
              <Input label="Customer Name" name="customer" placeholder="John Miller" required />
              <Input label="Item Count" name="items" type="number" defaultValue="2" required />
              <Input label="Quotation Amount (₹)" name="amount" type="number" placeholder="4500" required />
              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200">
                <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                <Button type="submit" variant="primary">Create Quote</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
