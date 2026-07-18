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
import { Package, Plus, Edit, Trash2, ShieldCheck, FolderTree, Image } from 'lucide-react';

const productSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required'),
  description: z.string().trim().optional(),
  categoryId: z.string().uuid('Category is required'),
  sku: z.string().trim().min(3, 'SKU must be at least 3 characters'),
  brand: z.string().trim().optional(),
  manufacturer: z.string().trim().optional(),
  color: z.string().trim().optional(),
  size: z.string().trim().optional()
});

const editProductSchema = z.object({
  name: z.string().trim().min(2, 'Product name is required'),
  description: z.string().trim().optional(),
  categoryId: z.string().uuid('Category is required')
});

const categorySchema = z.object({
  name: z.string().trim().min(2, 'Category name is required'),
  description: z.string().trim().optional()
});

export function AdminProductPage() {
  const [activeTab, setActiveTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  
  // Product Creation States
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [isSubmittingProduct, setIsSubmittingProduct] = useState(false);
  const [selectedImageFile, setSelectedImageFile] = useState(null);

  // Product Editing States
  const [editingProduct, setEditingProduct] = useState(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isSubmittingEdit, setIsSubmittingEdit] = useState(false);

  // Category States
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isSubmittingCategory, setIsSubmittingCategory] = useState(false);
  const [categorySearch, setCategorySearch] = useState('');

  const {
    register: registerProduct,
    handleSubmit: handleSubmitProduct,
    reset: resetProductForm,
    formState: { errors: productErrors }
  } = useForm({
    resolver: zodResolver(productSchema)
  });

  const {
    register: registerEdit,
    handleSubmit: handleSubmitEdit,
    reset: resetEditForm,
    formState: { errors: editErrors }
  } = useForm({
    resolver: zodResolver(editProductSchema)
  });

  const {
    register: registerCategory,
    handleSubmit: handleSubmitCategory,
    reset: resetCategoryForm,
    formState: { errors: categoryErrors }
  } = useForm({
    resolver: zodResolver(categorySchema)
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

  const onProductSubmit = async (data) => {
    try {
      setIsSubmittingProduct(true);
      
      // 1. Create Product & Variant
      const payload = {
        name: data.name,
        description: data.description || '',
        categoryId: data.categoryId,
        variants: [
          {
            sku: data.sku,
            brand: data.brand || '',
            manufacturer: data.manufacturer || '',
            color: data.color || '',
            size: data.size || ''
          }
        ]
      };
      
      const res = await axiosClient.post('/products', payload);
      
      // 2. Handle image upload if selected
      const createdVariants = res?.data?.variants || res?.variants || [];
      if (selectedImageFile && createdVariants.length > 0) {
        const variantId = createdVariants[0].id;
        const formData = new FormData();
        formData.append('image', selectedImageFile);
        
        await axiosClient.post(`/variants/${variantId}/images`, formData, {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        });
      }
      
      toast.success('Product and default variant SKU created successfully!');
      setIsProductModalOpen(false);
      setSelectedImageFile(null);
      resetProductForm();
      loadData();
    } catch (err) {
      // Handled globally
    } finally {
      setIsSubmittingProduct(false);
    }
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    resetEditForm({
      name: product.name,
      description: product.description || '',
      categoryId: product.categoryId
    });
    setIsEditModalOpen(true);
  };

  const onEditSubmit = async (data) => {
    try {
      setIsSubmittingEdit(true);
      await axiosClient.put(`/products/${editingProduct.id}`, data);
      toast.success('Product details updated successfully');
      setIsEditModalOpen(false);
      loadData();
    } catch (err) {
      // Handled globally
    } finally {
      setIsSubmittingEdit(false);
    }
  };

  const onCategorySubmit = async (data) => {
    try {
      setIsSubmittingCategory(true);
      // Auto-generate clean URL slug from name
      const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
      await axiosClient.post('/categories', { ...data, slug });
      toast.success('Category created successfully');
      setIsCategoryModalOpen(false);
      resetCategoryForm();
      loadData();
    } catch (err) {
      // Handled globally
    } finally {
      setIsSubmittingCategory(false);
    }
  };

  const handleProductDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this product?')) return;
    try {
      await axiosClient.delete(`/products/${id}`);
      toast.success('Product soft-deleted successfully');
      loadData();
    } catch (err) {
      // Handled globally
    }
  };

  const handleCategoryDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this category?')) return;
    try {
      await axiosClient.delete(`/categories/${id}`);
      toast.success('Category deleted successfully');
      loadData();
    } catch (err) {
      // Handled globally
    }
  };

  return (
    <div className="space-y-6 bg-neutral-50 min-h-full">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <ShieldCheck size={20} className="text-emerald-600" /> Admin Catalog & Category Console
          </h1>
          <p className="text-xs text-neutral-500">Create, edit, and organize equipment categories, products & variants</p>
        </div>
        <div>
          {activeTab === 'products' ? (
            <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsProductModalOpen(true)}>
              Add New Product
            </Button>
          ) : (
            <Button variant="primary" size="sm" icon={Plus} onClick={() => setIsCategoryModalOpen(true)}>
              Add New Category
            </Button>
          )}
        </div>
      </div>

      {/* Tabs Selector */}
      <div className="flex items-center gap-2 border-b border-neutral-200">
        <button
          onClick={() => setActiveTab('products')}
          className={`pb-2.5 px-4 text-xs font-bold transition-all border-b-2 ${
            activeTab === 'products'
              ? 'border-neutral-900 text-neutral-900'
              : 'border-transparent text-neutral-500 hover:text-neutral-900'
          }`}
        >
          Products & SKUs
        </button>
        <button
          onClick={() => setActiveTab('categories')}
          className={`pb-2.5 px-4 text-xs font-bold transition-all border-b-2 ${
            activeTab === 'categories'
              ? 'border-neutral-900 text-neutral-900'
              : 'border-transparent text-neutral-500 hover:text-neutral-900'
          }`}
        >
          Product Categories
        </button>
      </div>

      {isLoading ? (
        <Spinner size="lg" />
      ) : activeTab === 'products' ? (
        /* Products Tab Content */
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
                        <Badge variant="info">{item.categoryName || item.category?.name || 'General'}</Badge>
                      </td>
                      <td className="py-3.5 px-4 font-semibold">{item.variants?.length || 1} SKUs</td>
                      <td className="py-3.5 px-4">
                        <Badge variant="success">Active</Badge>
                      </td>
                      <td className="py-3.5 px-4 text-right space-x-1">
                        <button onClick={() => openEditModal(item)} className="p-1.5 rounded-md text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100">
                          <Edit size={16} />
                        </button>
                        <button onClick={() => handleProductDelete(item.id)} className="p-1.5 rounded-md text-red-600 hover:bg-red-50">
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
      ) : (
        /* Categories Tab Content */
        <div className="bg-white border border-neutral-200 rounded-xl overflow-hidden shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-neutral-200 bg-neutral-50 text-neutral-500 uppercase tracking-wider font-bold">
                  <th className="py-3 px-4">Category Name</th>
                  <th className="py-3 px-4">URL Slug</th>
                  <th className="py-3 px-4">Description</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100 font-medium text-neutral-800">
                {categories.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-12 text-center text-neutral-400">
                      No categories found. Click "Add New Category" to create one.
                    </td>
                  </tr>
                ) : (
                  categories.map((cat) => (
                    <tr key={cat.id} className="hover:bg-neutral-50 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-neutral-900 flex items-center gap-1.5">
                        <FolderTree size={14} className="text-neutral-500" /> {cat.name}
                      </td>
                      <td className="py-3.5 px-4 text-neutral-600 font-mono">{cat.slug}</td>
                      <td className="py-3.5 px-4 text-neutral-500">{cat.description || '—'}</td>
                      <td className="py-3.5 px-4 text-right space-x-1">
                        <button onClick={() => handleCategoryDelete(cat.id)} className="p-1.5 rounded-md text-red-600 hover:bg-red-50">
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

      {/* Product Creation Modal */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/40 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white w-full max-w-lg p-6 rounded-xl border border-neutral-200 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto my-8">
            <h2 className="text-base font-bold text-neutral-900 flex items-center gap-2">
              <Package size={18} /> Create New Product & Variant
            </h2>

            <form onSubmit={handleSubmitProduct(onProductSubmit)} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <Input label="Product Name" placeholder="e.g. DeWalt Cordless Drill" error={productErrors.name?.message} {...registerProduct('name')} />
                
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Category</label>
                  <input
                    type="text"
                    placeholder="Filter categories..."
                    value={categorySearch}
                    onChange={(e) => setCategorySearch(e.target.value)}
                    className="w-full px-2.5 py-1 mb-1 text-[11px] bg-neutral-100 border border-neutral-200 rounded focus:outline-none"
                  />
                  <select {...registerProduct('categoryId')} className="input py-1.5 text-xs">
                    <option value="">Select Category</option>
                    {categories
                      .filter(c => c.name.toLowerCase().includes(categorySearch.toLowerCase()))
                      .map((c) => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                  </select>
                  {productErrors.categoryId && <p className="text-xs text-red-600 mt-1">{productErrors.categoryId.message}</p>}
                </div>
              </div>

              <Input label="Description (Optional)" placeholder="Short product summary" error={productErrors.description?.message} {...registerProduct('description')} />

              {/* Variant Section */}
              <div className="pt-3 border-t border-neutral-100 space-y-3">
                <h3 className="text-xs font-bold text-neutral-900">Default Variant Spec Details</h3>
                
                <div className="grid grid-cols-2 gap-3">
                  <Input label="SKU Code" placeholder="e.g. SKU-DW-20V-MAX" error={productErrors.sku?.message} {...registerProduct('sku')} />
                  <Input label="Brand" placeholder="e.g. DeWalt" error={productErrors.brand?.message} {...registerProduct('brand')} />
                </div>

                <div className="grid grid-cols-3 gap-3">
                  <Input label="Manufacturer" placeholder="DeWalt Inc" error={productErrors.manufacturer?.message} {...registerProduct('manufacturer')} />
                  <Input label="Color" placeholder="Yellow/Black" error={productErrors.color?.message} {...registerProduct('color')} />
                  <Input label="Size / Spec" placeholder="20V MAX" error={productErrors.size?.message} {...registerProduct('size')} />
                </div>

                {/* Variant Image File Upload */}
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1 flex items-center gap-1.5">
                    <Image size={14} className="text-neutral-500" /> Variant Image
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => setSelectedImageFile(e.target.files[0])}
                    className="w-full text-xs text-neutral-500 file:mr-4 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-neutral-900 file:text-white hover:file:bg-neutral-800 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-200">
                <Button type="button" variant="secondary" onClick={() => { setIsProductModalOpen(false); setSelectedImageFile(null); }}>Cancel</Button>
                <Button type="submit" variant="primary" isLoading={isSubmittingProduct}>Create Product</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Product Editing Modal */}
      {isEditModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/40 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md p-6 rounded-xl border border-neutral-200 space-y-4 shadow-xl">
            <h2 className="text-base font-bold text-neutral-900 flex items-center gap-2">
              <Edit size={18} /> Edit Product Details
            </h2>

            <form onSubmit={handleSubmitEdit(onEditSubmit)} className="space-y-4">
              <Input label="Product Name" placeholder="e.g. DeWalt Cordless Drill" error={editErrors.name?.message} {...registerEdit('name')} />
              
              <div>
                <label className="block text-xs font-semibold text-neutral-700 mb-1">Category</label>
                <select {...registerEdit('categoryId')} className="input py-2 text-xs">
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                {editErrors.categoryId && <p className="text-xs text-red-600 mt-1">{editErrors.categoryId.message}</p>}
              </div>

              <Input label="Description (Optional)" placeholder="Short product summary" error={editErrors.description?.message} {...registerEdit('description')} />

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-200">
                <Button type="button" variant="secondary" onClick={() => setIsEditModalOpen(false)}>Cancel</Button>
                <Button type="submit" variant="primary" isLoading={isSubmittingEdit}>Save Changes</Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Category Creation Modal */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/40 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md p-6 rounded-xl border border-neutral-200 space-y-5 shadow-xl">
            <h2 className="text-base font-bold text-neutral-900 flex items-center gap-2">
              <FolderTree size={18} /> Create New Category
            </h2>

            <form onSubmit={handleSubmitCategory(onCategorySubmit)} className="space-y-4">
              <Input label="Category Name" placeholder="e.g. Power Tools" error={categoryErrors.name?.message} {...registerCategory('name')} />
              <Input label="Description (Optional)" placeholder="e.g. Cordless drills, saws, heavy equipment" error={categoryErrors.description?.message} {...registerCategory('description')} />

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-200">
                <Button type="button" variant="secondary" onClick={() => setIsCategoryModalOpen(false)}>Cancel</Button>
                <Button type="submit" variant="primary" isLoading={isSubmittingCategory}>Create Category</Button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
