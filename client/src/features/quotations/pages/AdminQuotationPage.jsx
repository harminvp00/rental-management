import React, { useState, useEffect } from 'react';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Input } from '../../../components/ui/Input';
import { Spinner } from '../../../components/ui/Spinner';
import { axiosClient } from '../../../services/api/axiosClient';
import { FileText, Plus, Search, Printer, CheckCircle2, Trash2, ShoppingCart } from 'lucide-react';
import toast from 'react-hot-toast';

export function AdminQuotationPage() {
  const [quotes, setQuotes] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [periods, setPeriods] = useState([]);
  
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // New quotation form state
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [items, setItems] = useState([
    { productVariantId: '', rentalPeriodId: '', quantity: 1, unitPrice: 100, startDate: '', endDate: '' }
  ]);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [quotesRes, customersRes, productsRes, periodsRes] = await Promise.all([
        axiosClient.get('/quotations'),
        axiosClient.get('/users/customers'),
        axiosClient.get('/products'),
        axiosClient.get('/rental-periods')
      ]);

      setQuotes(quotesRes.data || quotesRes || []);
      setCustomers(customersRes.data || customersRes || []);
      
      const prodList = productsRes.data || productsRes || [];
      // Flat map variants to make selection simple
      const flatVariants = prodList.flatMap(p => 
        (p.variants || []).map(v => ({
          id: v.id,
          sku: v.sku,
          brand: v.brand,
          name: `${p.name} (${v.color || 'Standard'} / ${v.size || 'Standard'})`
        }))
      );
      setProducts(flatVariants);
      setPeriods(periodsRes.data || periodsRes || []);
      
      if (customersRes.data?.length > 0) {
        setSelectedCustomerId(customersRes.data[0].id);
      }
    } catch (err) {
      toast.error('Failed to load quotation datasets');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddItem = () => {
    setItems([...items, { productVariantId: '', rentalPeriodId: '', quantity: 1, unitPrice: 100, startDate: '', endDate: '' }]);
  };

  const handleRemoveItem = (index) => {
    setItems(items.filter((_, idx) => idx !== index));
  };

  const handleItemChange = (index, field, value) => {
    const newItems = [...items];
    newItems[index] = {
      ...newItems[index],
      [field]: field === 'quantity' || field === 'unitPrice' ? Number(value) : value
    };
    setItems(newItems);
  };

  const handleCreateQuote = async (e) => {
    e.preventDefault();

    // Validations
    if (!selectedCustomerId) {
      toast.error('Please select a customer');
      return;
    }

    const invalidItem = items.some(item => !item.productVariantId || !item.rentalPeriodId);
    if (invalidItem) {
      toast.error('Please select variant and period for all quotation items');
      return;
    }

    try {
      const payload = {
        customerId: selectedCustomerId,
        validUntil: validUntil || null,
        items: items.map(item => ({
          ...item,
          startDate: item.startDate || null,
          endDate: item.endDate || null
        }))
      };

      await axiosClient.post('/quotations', payload);
      toast.success('In-Store Quotation draft generated!');
      setIsModalOpen(false);
      
      // Reset form items
      setItems([{ productVariantId: '', rentalPeriodId: '', quantity: 1, unitPrice: 100, startDate: '', endDate: '' }]);
      setValidUntil('');
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create quotation');
    }
  };

  const convertToOrder = async (id) => {
    try {
      await axiosClient.post(`/quotations/${id}/convert`);
      toast.success(`Quote successfully converted to Confirmed Rental Order!`);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to convert quotation to order');
    }
  };

  const deleteQuote = async (id) => {
    try {
      await axiosClient.delete(`/quotations/${id}`);
      toast.success('Quotation draft deleted');
      fetchData();
    } catch (err) {
      toast.error('Failed to delete quotation');
    }
  };

  const filteredQuotes = quotes.filter(q => 
    q.quotationNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    q.customerName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    q.customerEmail?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-64">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6 bg-neutral-50 min-h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <FileText size={20} /> In-Store Quotation Builder & POS Quotes
          </h1>
          <p className="text-xs text-neutral-500">Create walk-in customer quotes, negotiate custom rates, and convert accepted quotes to orders</p>
        </div>
        <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsModalOpen(true)}>
          New Quotation
        </Button>
      </div>

      {/* Search Filter bar */}
      <div className="relative">
        <span className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-neutral-400">
          <Search size={16} />
        </span>
        <input
          type="text"
          placeholder="Filter quotations by quote reference, customer name or email..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-9 pr-4 py-2 text-xs border border-neutral-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-neutral-900 font-medium"
        />
      </div>

      <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-neutral-200 text-neutral-500 uppercase font-bold bg-neutral-50">
                <th className="py-3 px-3">Quote Ref</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Valid Until</th>
                <th className="py-3 px-3">Subtotal</th>
                <th className="py-3 px-3">Total Amount</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 font-medium text-neutral-800">
              {filteredQuotes.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-8 text-center text-neutral-400 font-semibold">
                    No quotations found
                  </td>
                </tr>
              ) : (
                filteredQuotes.map((q) => (
                  <tr key={q.id} className="hover:bg-neutral-50">
                    <td className="py-3 px-3 font-bold text-neutral-900">{q.quotationNumber}</td>
                    <td className="py-3 px-3">
                      <div>
                        <p className="font-bold text-neutral-900">{q.customerName}</p>
                        <p className="text-[10px] text-neutral-500">{q.customerEmail}</p>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-neutral-500">
                      {q.validUntil ? new Date(q.validUntil).toLocaleDateString() : 'No Limit'}
                    </td>
                    <td className="py-3 px-3 font-extrabold text-neutral-900">₹{q.subtotalAmount}</td>
                    <td className="py-3 px-3 font-extrabold text-neutral-900">₹{q.totalAmount}</td>
                    <td className="py-3 px-3">
                      <Badge variant={q.status === 'ACCEPTED' ? 'success' : q.status === 'DRAFT' ? 'warning' : 'neutral'}>
                        {q.status}
                      </Badge>
                    </td>
                    <td className="py-3 px-3 text-right space-x-2">
                      <button onClick={() => toast.success(`Generating print sheet for ${q.quotationNumber}`)} className="p-1 text-neutral-500 hover:text-neutral-900">
                        <Printer size={16} />
                      </button>
                      {q.status !== 'ACCEPTED' && q.status !== 'EXPIRED' && (
                        <>
                          <Button size="sm" variant="primary" onClick={() => convertToOrder(q.id)}>
                            Convert to Order
                          </Button>
                          <button onClick={() => deleteQuote(q.id)} className="p-1 text-red-500 hover:text-red-700">
                            <Trash2 size={16} />
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Quote Modal Dialog */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/40 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white w-full max-w-2xl p-6 rounded-xl border border-neutral-200 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-neutral-100 pb-3">
              <h2 className="text-sm font-bold text-neutral-900">Build In-Store Quotation</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-neutral-400 hover:text-neutral-600 font-bold">×</button>
            </div>

            <form onSubmit={handleCreateQuote} className="space-y-4">
              
              <div className="grid grid-cols-2 gap-4">
                {/* Select Customer */}
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-neutral-700">Walk-In Customer</label>
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-lg bg-neutral-50 text-neutral-900 font-bold"
                  >
                    {customers.map(c => (
                      <option key={c.id} value={c.id}>{c.fullName} ({c.email})</option>
                    ))}
                  </select>
                </div>

                {/* Valid Until */}
                <div className="space-y-1">
                  <label className="block text-xs font-bold text-neutral-700">Offer Validity Limit</label>
                  <input
                    type="date"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-neutral-200 rounded-lg bg-neutral-50 text-neutral-900 font-bold"
                  />
                </div>
              </div>

              {/* Items Table */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-neutral-100 pb-1">
                  <span className="text-xs font-bold text-neutral-900">Quote Line Items</span>
                  <Button type="button" size="sm" variant="secondary" onClick={handleAddItem}>
                    + Add Product Line
                  </Button>
                </div>

                <div className="space-y-4 max-h-[40vh] overflow-y-auto pr-1">
                  {items.map((item, index) => (
                    <div key={index} className="p-3 border border-neutral-200 rounded-lg space-y-3 relative bg-neutral-50/50">
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(index)}
                          className="absolute top-2 right-2 text-red-500 hover:text-red-700"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}

                      <div className="grid grid-cols-2 gap-3">
                        {/* Select Product Variant */}
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-neutral-600">Product Variant SKU</label>
                          <select
                            value={item.productVariantId}
                            onChange={(e) => handleItemChange(index, 'productVariantId', e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs border border-neutral-200 rounded-lg bg-white text-neutral-900"
                          >
                            <option value="">-- Choose Variant --</option>
                            {products.map(p => (
                              <option key={p.id} value={p.id}>{p.name} ({p.sku})</option>
                            ))}
                          </select>
                        </div>

                        {/* Select Period */}
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-neutral-600">Pricing Period Scale</label>
                          <select
                            value={item.rentalPeriodId}
                            onChange={(e) => handleItemChange(index, 'rentalPeriodId', e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs border border-neutral-200 rounded-lg bg-white text-neutral-900"
                          >
                            <option value="">-- Choose Period --</option>
                            {periods.map(p => (
                              <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {/* Quantity */}
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-neutral-600">Qty</label>
                          <input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs border border-neutral-200 rounded-lg bg-white text-neutral-900"
                          />
                        </div>

                        {/* Negotiated unitPrice */}
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-neutral-600">Negotiated Rate (₹)</label>
                          <input
                            type="number"
                            min="1"
                            value={item.unitPrice}
                            onChange={(e) => handleItemChange(index, 'unitPrice', e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs border border-neutral-200 rounded-lg bg-white text-neutral-900"
                          />
                        </div>

                        {/* Start Date */}
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-neutral-600">Start Date</label>
                          <input
                            type="datetime-local"
                            value={item.startDate}
                            onChange={(e) => handleItemChange(index, 'startDate', e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs border border-neutral-200 rounded-lg bg-white text-neutral-900"
                          />
                        </div>

                        {/* End Date */}
                        <div className="space-y-1">
                          <label className="block text-[10px] font-bold text-neutral-600">End Date</label>
                          <input
                            type="datetime-local"
                            value={item.endDate}
                            onChange={(e) => handleItemChange(index, 'endDate', e.target.value)}
                            className="w-full px-2.5 py-1.5 text-xs border border-neutral-200 rounded-lg bg-white text-neutral-900"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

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
