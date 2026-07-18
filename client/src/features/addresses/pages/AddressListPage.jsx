import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Navbar } from '../../../components/navigation/Navbar';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Badge } from '../../../components/ui/Badge';
import { Spinner } from '../../../components/ui/Spinner';
import { axiosClient } from '../../../services/api/axiosClient';
import toast from 'react-hot-toast';
import { MapPin, Plus, Trash2, Edit2, CheckCircle2, Building, Globe } from 'lucide-react';

const addressSchema = z.object({
  addressType: z.enum(['BILLING', 'SHIPPING', 'BOTH']),
  line1: z.string().trim().min(3, 'Address line 1 is required'),
  line2: z.string().trim().optional(),
  city: z.string().trim().min(2, 'City is required'),
  state: z.string().trim().min(2, 'State is required'),
  country: z.string().trim().min(2, 'Country is required'),
  postalCode: z.string().trim().min(3, 'Postal code is required'),
  isDefault: z.boolean().default(false)
});

export function AddressListPage() {
  const [addresses, setAddresses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(addressSchema),
    defaultValues: {
      addressType: 'SHIPPING',
      isDefault: false
    }
  });

  const loadAddresses = async () => {
    try {
      setIsLoading(true);
      const res = await axiosClient.get('/addresses');
      setAddresses(res.data || []);
    } catch (err) {
      // Handled globally
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadAddresses();
  }, []);

  const openAddModal = () => {
    setEditingAddress(null);
    reset({
      addressType: 'SHIPPING',
      line1: '',
      line2: '',
      city: '',
      state: '',
      country: '',
      postalCode: '',
      isDefault: false
    });
    setIsModalOpen(true);
  };

  const openEditModal = (addr) => {
    setEditingAddress(addr);
    setValue('addressType', addr.addressType);
    setValue('line1', addr.line1);
    setValue('line2', addr.line2 || '');
    setValue('city', addr.city);
    setValue('state', addr.state);
    setValue('country', addr.country);
    setValue('postalCode', addr.postalCode);
    setValue('isDefault', addr.isDefault);
    setIsModalOpen(true);
  };

  const onSubmit = async (data) => {
    try {
      setIsSubmitting(true);
      if (editingAddress) {
        await axiosClient.put(`/addresses/${editingAddress.id}`, data);
        toast.success('Address updated successfully');
      } else {
        await axiosClient.post('/addresses', data);
        toast.success('Address created successfully');
      }
      setIsModalOpen(false);
      loadAddresses();
    } catch (err) {
      // Handled globally
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this address?')) return;
    try {
      await axiosClient.delete(`/addresses/${id}`);
      toast.success('Address deleted successfully');
      loadAddresses();
    } catch (err) {
      // Handled globally
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 card p-6 border-neutral-200">
          <div>
            <h1 className="text-xl font-bold text-neutral-900 flex items-center gap-2">
              <MapPin size={20} className="text-neutral-900" /> Saved Delivery & Billing Addresses
            </h1>
            <p className="text-xs text-neutral-500 mt-0.5">Manage shipping destinations and store collection addresses</p>
          </div>
          <Button variant="primary" size="sm" icon={Plus} onClick={openAddModal}>
            Add New Address
          </Button>
        </div>

        {/* Addresses Grid */}
        {isLoading ? (
          <Spinner size="lg" />
        ) : addresses.length === 0 ? (
          <div className="card p-12 text-center border-neutral-200 space-y-3">
            <MapPin size={36} className="text-neutral-400 mx-auto" />
            <h3 className="text-sm font-bold text-neutral-900">No Saved Addresses</h3>
            <p className="text-xs text-neutral-500 max-w-sm mx-auto">You have not added any delivery addresses yet. Add an address to speed up rental checkout.</p>
            <Button variant="secondary" size="sm" icon={Plus} onClick={openAddModal}>Add Address</Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {addresses.map((addr) => (
              <div key={addr.id} className={`card p-5 border-neutral-200 flex flex-col justify-between space-y-3 ${addr.isDefault ? 'ring-2 ring-neutral-900' : ''}`}>
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <Badge variant={addr.addressType === 'BOTH' ? 'success' : 'info'}>
                      {addr.addressType}
                    </Badge>
                    {addr.isDefault && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-neutral-900 bg-neutral-100 px-2.5 py-0.5 rounded-full border border-neutral-300">
                        <CheckCircle2 size={12} /> Default
                      </span>
                    )}
                  </div>

                  <p className="text-sm font-bold text-neutral-900 leading-snug">{addr.line1}</p>
                  {addr.line2 && <p className="text-xs text-neutral-600">{addr.line2}</p>}
                  <p className="text-xs text-neutral-500 flex items-center gap-1">
                    <Building size={14} className="text-neutral-400" /> {addr.city}, {addr.state} - {addr.postalCode}
                  </p>
                  <p className="text-xs text-neutral-500 flex items-center gap-1">
                    <Globe size={14} className="text-neutral-400" /> {addr.country}
                  </p>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-100">
                  <button onClick={() => openEditModal(addr)} className="p-1.5 rounded-md text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100">
                    <Edit2 size={16} />
                  </button>
                  <button onClick={() => handleDelete(addr.id)} className="p-1.5 rounded-md text-red-600 hover:bg-red-50">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Address Modal */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/40 backdrop-blur-xs">
            <div className="bg-white w-full max-w-md p-6 rounded-xl border border-neutral-200 space-y-5 shadow-xl">
              <h2 className="text-base font-bold text-neutral-900 flex items-center gap-2">
                <MapPin size={18} /> {editingAddress ? 'Edit Address' : 'Add New Address'}
              </h2>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1">Address Type</label>
                  <select {...register('addressType')} className="input py-2 text-xs">
                    <option value="SHIPPING">SHIPPING</option>
                    <option value="BILLING">BILLING</option>
                    <option value="BOTH">BOTH (SHIPPING & BILLING)</option>
                  </select>
                </div>

                <Input label="Address Line 1" placeholder="123 Main Street" error={errors.line1?.message} {...register('line1')} />
                <Input label="Address Line 2 (Optional)" placeholder="Apt / Suite / Floor" error={errors.line2?.message} {...register('line2')} />

                <div className="grid grid-cols-2 gap-3">
                  <Input label="City" placeholder="Metropolis" error={errors.city?.message} {...register('city')} />
                  <Input label="State" placeholder="CA" error={errors.state?.message} {...register('state')} />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <Input label="Country" placeholder="USA" error={errors.country?.message} {...register('country')} />
                  <Input label="Postal Code" placeholder="10001" error={errors.postalCode?.message} {...register('postalCode')} />
                </div>

                <label className="flex items-center gap-2 text-xs text-neutral-700 cursor-pointer pt-1">
                  <input type="checkbox" className="rounded border-neutral-300 text-neutral-900 focus:ring-neutral-900" {...register('isDefault')} />
                  Set as my default shipping address
                </label>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-neutral-200">
                  <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)}>Cancel</Button>
                  <Button type="submit" variant="primary" isLoading={isSubmitting}>
                    {editingAddress ? 'Save Changes' : 'Add Address'}
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
