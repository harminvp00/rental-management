import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Badge } from '../../../components/ui/Badge';
import { Spinner } from '../../../components/ui/Spinner';
import { axiosClient } from '../../../services/api/axiosClient';
import toast from 'react-hot-toast';
import { Package, Plus, Edit, Trash2, ShieldCheck } from 'lucide-react';

const productSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required'),
  description: z.string().trim().optional(),
  categoryId: z.string().uuid('Category is required')
});

export function AdminProductPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(productSchema)
  });

  const loadData = async () => {
    try {
      setIsLoading(true);
      const [prodRes, catRes] = await Promise.all([
        axiosClient.get('/products'),
        axiosClient.get('/categories').catch(() => ({ data: [] }))
      ]);
      setProducts(prodRes.data || []);
      setCategories(catRes.data || []);
    } catch (err) {
      // Handled globally
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const onSubmit = async (data) => {
    try {
      setIsSubmitting(true);
      await axiosClient.post('/products', data);
      toast.success('Product created successfully');
      setIsModalOpen(false);
      reset();
      loadData();
    } catch (err) {
      // Handled globally
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 bg-neutral-50 min-h-full">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <ShieldCheck size={20} className="text-emerald-600" /> Admin Catalog & Variant Management
          </h1>
          <p className="text-xs text-neutral-500">Create, edit, and organize equipment products & rentable variant SKUs</p>
        </div>
        <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsModalOpen(true)}>
          Add New Product
        </Button>
      </div>

      {/* Table Card */}
      {isLoading ? (
        <Spinner size="lg" />
      ) : (
        <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-neutral-500 uppercase tracking-wider font-bold">
                  <th className="py-3 px-4">Product Name</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Variants</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 font-medium text-neutral-800">
                {products.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-neutral-400">
                      No products created yet. Click "Add New Product" to populate the catalog.
                    </td>
                  </tr>
                ) : (
                  products.map((item) => (
                    <tr key={item.id} className="hover:bg-neutral-50 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-neutral-900">{item.name}</td>
                      <td className="py-3.5 px-4">
                        <Badge variant="info">{item.categoryName || 'General'}</Badge>
                      </td>
                      <td className="py-3.5 px-4 font-semibold">{item.variants?.length || 1} SKUs</td>
                      <td className="py-3.5 px-4">
                        <Badge variant="success">Active</Badge>
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-1">
                        <button className="p-1.5 rounded-md text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100">
                          <Edit size={16} />
                        </button>
                        <button className="p-1.5 rounded-md text-red-600 hover:bg-red-50">
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/40 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md p-6 rounded-xl border border-neutral-200 space-y-5 shadow-xl">
            <h2 className="text-base font-bold text-neutral-900 flex items-center gap-2">
              <Package size={18} /> Create New Product
            </h2>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <Input label="Product Name" placeholder="e.g. DeWalt Cordless Drill" error={errors.name?.message} {...register('name')} />
              
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Category</label>
                <select {...register('categoryId')} className="input py-2 text-xs">
                  <option value="">Select Category</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                {errors.categoryId && <p className="text-xs text-red-600 mt-1">{errors.categoryId.message}</p>}
              </div>

              <Input label="Description (Optional)" placeholder="Short product summary" error={errors.description?.message} {...register('description')} />

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-200">
                <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                <Button type="submit" variant="primary" isLoading={isSubmitting}>Create Product</Button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
