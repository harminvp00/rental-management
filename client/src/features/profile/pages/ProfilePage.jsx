import React, { useEffect, useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Navbar } from '../../../components/navigation/Navbar';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { axiosClient } from '../../../services/api/axiosClient';
import { fetchUserProfile } from '../../auth/store/authSlice';
import toast from 'react-hot-toast';
import { User, Mail, Phone, Lock, Save, Camera, Shield, Calendar } from 'lucide-react';

const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters'),
  phone: z.string().trim().optional()
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(8, 'New password must be at least 8 characters')
    .regex(/[A-Z]/, 'Must contain at least one uppercase letter')
    .regex(/[0-9]/, 'Must contain at least one digit')
});

export function ProfilePage() {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const [isUpdatingProfile, setIsUpdatingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const {
    register: regProfile,
    handleSubmit: handleProfileSubmit,
    setValue: setProfileValue,
    formState: { errors: profileErrors }
  } = useForm({
    resolver: zodResolver(profileSchema)
  });

  const {
    register: regPass,
    handleSubmit: handlePassSubmit,
    reset: resetPassForm,
    formState: { errors: passErrors }
  } = useForm({
    resolver: zodResolver(passwordSchema)
  });

  useEffect(() => {
    if (user) {
      setProfileValue('fullName', user.fullName);
      setProfileValue('phone', user.phone || '');
    }
  }, [user, setProfileValue]);

  const onUpdateProfile = async (data) => {
    try {
      setIsUpdatingProfile(true);
      await axiosClient.put('/users/profile', data);
      toast.success('Profile updated successfully');
      dispatch(fetchUserProfile());
    } catch (err) {
      // Handled globally
    } finally {
      setIsUpdatingProfile(false);
    }
  };

  const onChangePassword = async (data) => {
    try {
      setIsChangingPassword(true);
      await axiosClient.put('/users/change-password', data);
      toast.success('Password changed successfully');
      resetPassForm();
    } catch (err) {
      // Handled globally
    } finally {
      setIsChangingPassword(false);
    }
  };

  const [activeSubTab, setActiveSubTab] = useState('profile');
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  useEffect(() => {
    if (activeSubTab === 'orders') {
      const fetchOrders = async () => {
        try {
          setOrdersLoading(true);
          const res = await axiosClient.get('/rentals');
          if (res.success) {
            setOrders(res.data);
          }
        } catch (err) {
          toast.error('Failed to load your order history');
        } finally {
          setOrdersLoading(false);
        }
      };
      fetchOrders();
    }
  }, [activeSubTab]);

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        
        {/* User Card */}
        <div className="card p-6 border border-neutral-200 bg-white rounded-xl flex flex-col sm:flex-row items-center gap-6">
          <div className="relative">
            <div className="w-20 h-20 rounded-2xl bg-neutral-900 text-white font-black text-2xl flex items-center justify-center shadow-sm">
              {user?.fullName?.charAt(0) || 'U'}
            </div>
          </div>

          <div className="flex-1 text-center sm:text-left space-y-1">
            <div className="flex items-center justify-center sm:justify-start gap-2">
              <h1 className="text-xl font-bold text-neutral-900">{user?.fullName}</h1>
              <Badge variant="info">{user?.role}</Badge>
            </div>
            <p className="text-xs text-neutral-500 flex items-center justify-center sm:justify-start gap-1.5">
              <Mail size={14} /> {user?.email}
            </p>
            <div className="pt-1 flex items-center justify-center sm:justify-start gap-4 text-[11px] text-neutral-500">
              <span className="flex items-center gap-1"><Shield size={12} className="text-green-600" /> Account Active</span>
              <span className="flex items-center gap-1"><Calendar size={12} className="text-neutral-500" /> Member since {user?.createdAt ? new Date(user.createdAt).getFullYear() : '2026'}</span>
            </div>
          </div>
        </div>

        {/* Sub-Tab Selector */}
        <div className="flex gap-4 border-b border-neutral-250 pb-px">
          <button
            onClick={() => setActiveSubTab('profile')}
            className={`pb-3 text-xs font-bold border-b-2 transition-all ${
              activeSubTab === 'profile'
                ? 'border-neutral-900 text-neutral-900'
                : 'border-transparent text-neutral-500 hover:text-neutral-900'
            }`}
          >
            Profile & Security Settings
          </button>
          <button
            onClick={() => setActiveSubTab('orders')}
            className={`pb-3 text-xs font-bold border-b-2 transition-all ${
              activeSubTab === 'orders'
                ? 'border-neutral-900 text-neutral-900'
                : 'border-transparent text-neutral-500 hover:text-neutral-900'
            }`}
          >
            My Orders & Invoices
          </button>
        </div>

        {activeSubTab === 'profile' ? (
          /* Edit Forms Grid */
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Edit Profile */}
            <div className="card p-6 bg-white border border-neutral-200 rounded-xl space-y-4">
              <div className="flex items-center gap-2 border-b border-neutral-200 pb-3">
                <User size={18} className="text-neutral-900" />
                <h2 className="text-sm font-bold text-neutral-900">Edit Profile Information</h2>
              </div>

              <form onSubmit={handleProfileSubmit(onUpdateProfile)} className="space-y-4">
                <Input
                  label="Full Name"
                  icon={User}
                  error={profileErrors.fullName?.message}
                  {...regProfile('fullName')}
                />

                <Input
                  label="Phone Number"
                  icon={Phone}
                  placeholder="+1 (555) 000-0000"
                  error={profileErrors.phone?.message}
                  {...regProfile('phone')}
                />

                <Button type="submit" variant="primary" isLoading={isUpdatingProfile} icon={Save} className="w-full">
                  Save Profile
                </Button>
              </form>
            </div>

            {/* Change Password */}
            <div className="card p-6 bg-white border border-neutral-200 rounded-xl space-y-4">
              <div className="flex items-center gap-2 border-b border-neutral-200 pb-3">
                <Lock size={18} className="text-neutral-900" />
                <h2 className="text-sm font-bold text-neutral-900">Change Security Password</h2>
              </div>

              <form onSubmit={handlePassSubmit(onChangePassword)} className="space-y-4">
                <Input
                  label="Current Password"
                  type="password"
                  icon={Lock}
                  placeholder="••••••••"
                  error={passErrors.currentPassword?.message}
                  {...regPass('currentPassword')}
                />

                <Input
                  label="New Password"
                  type="password"
                  icon={Lock}
                  placeholder="••••••••"
                  error={passErrors.newPassword?.message}
                  {...regPass('newPassword')}
                />

                <Button type="submit" variant="secondary" isLoading={isChangingPassword} icon={Lock} className="w-full">
                  Update Password
                </Button>
              </form>
            </div>

          </div>
        ) : (
          /* My Orders tab */
          <div className="card p-6 bg-white border border-neutral-200 rounded-xl space-y-4">
            <h2 className="text-sm font-bold text-neutral-900">My Rental Orders History</h2>
            
            <div className="overflow-x-auto">
              {ordersLoading ? (
                <div className="text-center py-6 text-xs text-neutral-500 font-bold">Loading orders...</div>
              ) : orders.length === 0 ? (
                <div className="text-center py-6 text-xs text-neutral-500 font-bold">No rental orders placed yet.</div>
              ) : (
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-neutral-200 bg-neutral-50 text-neutral-500 uppercase tracking-wider font-bold">
                      <th className="py-3 px-4">Order Ref</th>
                      <th className="py-3 px-4">Dates</th>
                      <th className="py-3 px-4">Amount</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 font-medium text-neutral-800">
                    {orders.map((o) => (
                      <tr key={o.id} className="hover:bg-neutral-50 transition-colors">
                        <td className="py-3.5 px-4 font-bold text-neutral-900">{o.orderNumber}</td>
                        <td className="py-3.5 px-4 text-neutral-600">
                          {new Date(o.startDate).toLocaleDateString()} - {new Date(o.endDate).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 px-4 font-extrabold text-neutral-950">₹{Number(o.totalAmount).toLocaleString('en-IN')}</td>
                        <td className="py-3.5 px-4">
                          <Badge variant={o.status === 'COMPLETED' ? 'success' : o.status === 'ACTIVE' ? 'info' : o.status === 'CANCELLED' ? 'danger' : 'warning'}>
                            {o.status}
                          </Badge>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <Button size="sm" variant="secondary" onClick={() => setSelectedInvoice(o)}>
                            Download Invoice
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}
      </main>

      {/* Invoice Printable Preview Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-neutral-950/40 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white w-full max-w-2xl p-6 rounded-xl border border-neutral-200 space-y-6 shadow-xl my-8 max-h-[90vh] overflow-y-auto" id="printable-invoice-panel">
            <div className="flex justify-between items-center border-b border-neutral-200 pb-3 print:hidden">
              <span className="text-xs font-bold uppercase tracking-wider text-neutral-500">Invoice PDF Download Console</span>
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
                  <span className="font-bold text-neutral-800">{user?.fullName}</span>
                  <span className="block text-neutral-500">{user?.email}</span>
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
