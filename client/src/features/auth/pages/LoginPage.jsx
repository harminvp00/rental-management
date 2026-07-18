import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, Link } from 'react-router-dom';
import { loginUser, clearAuthError } from '../store/authSlice';
import { Input } from '../../../components/ui/Input';
import { Button } from '../../../components/ui/Button';
import { Building, Mail, Lock, LogIn, AlertCircle } from 'lucide-react';

const loginSchema = z.object({
  email: z.string().trim().email('Invalid email address'),
  password: z.string().min(1, 'Password is required')
});

export function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoading, error } = useSelector((state) => state.auth);

  const {
    register,
    handleSubmit,
    formState: { errors }
  } = useForm({
    resolver: zodResolver(loginSchema)
  });

  const onSubmit = async (data) => {
    dispatch(clearAuthError());
    const result = await dispatch(loginUser(data));
    if (loginUser.fulfilled.match(result)) {
      const userRole = result.payload?.user?.role;
      if (userRole === 'ADMIN' || userRole === 'EMPLOYEE') {
        navigate('/admin/dashboard');
      } else {
        navigate('/products');
      }
    }
  };

  return (
    <div className="min-h-screen bg-neutral-50 flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-6">
        
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <Link to="/" className="inline-flex items-center gap-2">
            <div className="w-10 h-10 rounded-xl bg-neutral-900 text-white flex items-center justify-center font-bold shadow-xs">
              <Building size={20} />
            </div>
            <span className="text-xl font-extrabold text-neutral-900 tracking-tight">RentPe ERP</span>
          </Link>
          <h2 className="text-lg font-bold text-neutral-900">Sign in to your account</h2>
          <p className="text-xs text-neutral-500">Enter your credentials to access the platform</p>
        </div>

        {/* Form Card */}
        <div className="card p-6 border-neutral-200">
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 flex items-center gap-2.5 text-xs">
              <AlertCircle size={16} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="Email Address"
              type="email"
              icon={Mail}
              placeholder="admin@rentalhub.com"
              error={errors.email?.message}
              {...register('email')}
            />

            <Input
              label="Password"
              type="password"
              icon={Lock}
              placeholder="••••••••"
              error={errors.password?.message}
              {...register('password')}
            />

            <div className="flex items-center justify-between text-xs pt-1">
              <label className="flex items-center gap-1.5 text-neutral-600 cursor-pointer">
                <input type="checkbox" className="rounded border-neutral-300 text-neutral-900 focus:ring-neutral-900" />
                Remember me
              </label>
              <a href="#forgot" onClick={(e) => { e.preventDefault(); alert('Password reset link sent'); }} className="text-neutral-900 hover:underline font-semibold">
                Forgot password?
              </a>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full mt-2"
              isLoading={isLoading}
              icon={LogIn}
            >
              Sign In
            </Button>
          </form>

          {/* Quick Demo Login Credentials Box */}
          <div className="mt-4 p-3 rounded-lg bg-neutral-100 border border-neutral-200 text-[11px] text-neutral-600 space-y-1">
            <p className="font-bold text-neutral-900">🔑 Quick Demo Login Credentials:</p>
            <p>Admin: <code className="bg-white px-1 py-0.5 rounded border border-neutral-300 font-mono text-neutral-900">admin@rentalhub.com</code> / <code className="bg-white px-1 py-0.5 rounded border border-neutral-300 font-mono text-neutral-900">Admin@123</code></p>
            <p>Customer: <code className="bg-white px-1 py-0.5 rounded border border-neutral-300 font-mono text-neutral-900">customer@rentalhub.com</code> / <code className="bg-white px-1 py-0.5 rounded border border-neutral-300 font-mono text-neutral-900">Customer@123</code></p>
          </div>

          <div className="mt-6 text-center pt-4 border-t border-neutral-100">
            <p className="text-xs text-neutral-500">
              Don't have an account?{' '}
              <Link to="/register" className="text-neutral-900 hover:underline font-bold">
                Register
              </Link>
            </p>
          </div>
        </div>

      </div>
    </div>
  );
}
