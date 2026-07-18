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

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 py-8 space-y-6">
        
        {/* User Card */}
        <div className="card p-6 border-neutral-200 flex flex-col sm:flex-row items-center gap-6">
          <div className="relative">
            <div className="w-20 h-20 rounded-2xl bg-neutral-900 text-white font-black text-2xl flex items-center justify-center shadow-sm">
              {user?.fullName?.charAt(0) || 'U'}
            </div>
            <button className="absolute -bottom-1 -right-1 p-1.5 rounded-lg bg-white border border-neutral-300 text-neutral-700 hover:bg-neutral-100 shadow-sm">
              <Camera size={14} />
            </button>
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

        {/* Edit Forms Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Edit Profile */}
          <div className="card p-6 border-neutral-200 space-y-4">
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
          <div className="card p-6 border-neutral-200 space-y-4">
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
      </main>
    </div>
  );
}
