import React, { useState } from 'react';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Input } from '../../../components/ui/Input';
import { Layers, Plus, Search, QrCode, Filter, AlertCircle, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';

export function AdminInventoryPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const [assets, setAssets] = useState([
    { id: '1', barcode: 'BC-SOFA-001', variantSku: 'SKU-SOFA-IKEA-MOD', name: 'Luxury 3-Seater Sofa (Blue)', condition: 'GOOD', status: 'AVAILABLE', serialNo: 'SN-998822' },
    { id: '2', barcode: 'BC-SOFA-002', variantSku: 'SKU-SOFA-IKEA-MOD', name: 'Luxury 3-Seater Sofa (Mustard)', condition: 'NEW', status: 'RENTED', serialNo: 'SN-998823' },
    { id: '3', barcode: 'BC-TV-55-01', variantSku: 'SKU-TV-SAM-55', name: '4K Smart LED TV 55"', condition: 'GOOD', status: 'RESERVED', serialNo: 'SN-TV-001' },
    { id: '4', barcode: 'BC-DRILL-01', variantSku: 'SKU-DW-20V-MAX', name: 'DeWalt Cordless Drill 20V', condition: 'DAMAGED', status: 'IN_REPAIR', serialNo: 'SN-DR-44' }
  ]);

  const handleAddAsset = (e) => {
    e.preventDefault();
    const form = e.target;
    const newAsset = {
      id: Date.now().toString(),
      barcode: form.barcode.value,
      variantSku: form.sku.value,
      name: form.name.value,
      condition: form.condition.value,
      status: 'AVAILABLE',
      serialNo: form.serialNo.value
    };
    setAssets([newAsset, ...assets]);
    toast.success('Inventory physical asset added!');
    setIsModalOpen(false);
  };

  const filtered = assets.filter(a => a.name.toLowerCase().includes(searchTerm.toLowerCase()) || a.barcode.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="space-y-6 bg-neutral-50 min-h-full">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <Layers size={20} /> Physical Asset Barcode Tracking
          </h1>
          <p className="text-xs text-neutral-500">Track unique barcode serial numbers, condition grades, and availability</p>
        </div>
        <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsModalOpen(true)}>
          Add Physical Asset
        </Button>
      </div>

      <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-4 shadow-xs">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-neutral-200">
          <div className="relative w-64">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-neutral-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search barcode or serial..."
              className="w-full pl-8 py-1.5 text-xs bg-neutral-50 border border-neutral-200 rounded-lg text-neutral-900 focus:outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-neutral-200 text-neutral-500 uppercase font-bold bg-neutral-50">
                <th className="py-3 px-3">Asset Barcode</th>
                <th className="py-3 px-3">Serial No</th>
                <th className="py-3 px-3">Product Spec</th>
                <th className="py-3 px-3">Condition Grade</th>
                <th className="py-3 px-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 font-medium text-neutral-800">
              {filtered.map((item) => (
                <tr key={item.id} className="hover:bg-neutral-50">
                  <td className="py-3 px-3 font-bold text-neutral-900 flex items-center gap-1.5">
                    <QrCode size={14} className="text-neutral-500" /> {item.barcode}
                  </td>
                  <td className="py-3 px-3 text-neutral-600">{item.serialNo}</td>
                  <td className="py-3 px-3 font-semibold text-neutral-900">{item.name}</td>
                  <td className="py-3 px-3">
                    <Badge variant={item.condition === 'NEW' ? 'success' : item.condition === 'DAMAGED' ? 'danger' : 'info'}>
                      {item.condition}
                    </Badge>
                  </td>
                  <td className="py-3 px-3">
                    <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                      item.status === 'AVAILABLE' ? 'bg-green-100 text-green-800' : item.status === 'RENTED' ? 'bg-blue-100 text-blue-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {item.status}
                    </span>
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
            <h2 className="text-base font-bold text-neutral-900">Add Inventory Asset</h2>
            <form onSubmit={handleAddAsset} className="space-y-3">
              <Input label="Asset Barcode" name="barcode" defaultValue={`BC-AST-${Math.floor(Math.random() * 1000)}`} required />
              <Input label="Serial Number" name="serialNo" placeholder="SN-882910" required />
              <Input label="Product Name" name="name" placeholder="e.g. Samsung Smart TV 55 Inch" required />
              <Input label="SKU" name="sku" defaultValue="SKU-TV-SAM-55" required />
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Condition Grade</label>
                <select name="condition" className="input py-2 text-xs">
                  <option value="NEW">NEW</option>
                  <option value="GOOD">GOOD</option>
                  <option value="FAIR">FAIR</option>
                  <option value="DAMAGED">DAMAGED</option>
                </select>
              </div>
              <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200">
                <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                <Button type="submit" variant="primary">Save Asset</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
