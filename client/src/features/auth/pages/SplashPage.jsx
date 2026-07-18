import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building,
  ArrowRight,
  ShieldCheck,
  Zap,
  Repeat,
  CheckCircle2,
  Package,
  Armchair,
  Tv,
  Laptop,
  Flame,
  Star,
  Users
} from 'lucide-react';
import { Button } from '../../../components/ui/Button';

export function SplashPage() {
  const navigate = useNavigate();

  const categories = [
    { name: 'Luxury Furniture', count: '450+ Items', icon: Armchair, image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=500&auto=format&fit=crop' },
    { name: 'Home Appliances & TVs', count: '320+ Items', icon: Tv, image: 'https://images.unsplash.com/photo-1593784991095-87710daf0733?w=500&auto=format&fit=crop' },
    { name: 'Laptops & Workstations', count: '680+ Items', icon: Laptop, image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=500&auto=format&fit=crop' },
    { name: 'Gaming Consoles', count: '150+ Items', icon: Flame, image: 'https://images.unsplash.com/photo-1606813907291-d86efa9b94db?w=500&auto=format&fit=crop' }
  ];

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 flex flex-col justify-between selection:bg-neutral-900 selection:text-white">
      
      {/* Top Header */}
      <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-neutral-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-neutral-900 text-white flex items-center justify-center font-bold shadow-sm">
              <Building size={20} />
            </div>
            <span className="text-lg font-extrabold tracking-tight text-neutral-900">
              RentPe <span className="text-neutral-500 font-normal text-xs">Enterprise</span>
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-6 text-xs font-semibold text-neutral-600">
            <a href="#features" className="hover:text-neutral-900">Platform Features</a>
            <a href="#categories" className="hover:text-neutral-900">Categories</a>
            <a href="#trust" className="hover:text-neutral-900">Enterprise Security</a>
          </nav>

          <div className="flex items-center gap-3">
            <Button variant="secondary" size="sm" onClick={() => navigate('/login')}>
              Sign In
            </Button>
            <Button variant="primary" size="sm" onClick={() => navigate('/register')}>
              Get Started
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="flex-1">
        <section className="py-16 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center space-y-6 max-w-3xl mx-auto">
            
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-neutral-100 border border-neutral-200 text-neutral-800 text-xs font-semibold">
              <Zap size={14} className="text-neutral-900" />
              <span>Next-Gen Enterprise Rental ERP Platform</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-neutral-900 leading-tight">
              Centralized Control for Your Complete Rental Operations
            </h1>

            <p className="text-base sm:text-lg text-neutral-600 leading-relaxed max-w-2xl mx-auto">
              Monitor active rentals, track equipment pickups and returns, automate late return penalties, and protect security deposits — all from one single interface.
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <Button size="lg" variant="primary" icon={ArrowRight} onClick={() => navigate('/products')} className="w-full sm:w-auto px-8">
                Explore Rental Catalog
              </Button>
              <Button size="lg" variant="secondary" onClick={() => navigate('/admin/dashboard')} className="w-full sm:w-auto px-8">
                Employee Management Portal
              </Button>
            </div>

            {/* Metrics Bar */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-12 text-left">
              <div className="card p-5 border-neutral-200">
                <p className="text-2xl font-black text-neutral-900">10,000+</p>
                <p className="text-xs text-neutral-500 font-medium">Active Rentals Managed</p>
              </div>
              <div className="card p-5 border-neutral-200">
                <p className="text-2xl font-black text-neutral-900">99.8%</p>
                <p className="text-xs text-neutral-500 font-medium">On-Time Return Rate</p>
              </div>
              <div className="card p-5 border-neutral-200">
                <p className="text-2xl font-black text-neutral-900">100%</p>
                <p className="text-xs text-neutral-500 font-medium">Deposit Reconciliation</p>
              </div>
              <div className="card p-5 border-neutral-200">
                <p className="text-2xl font-black text-neutral-900">24/7</p>
                <p className="text-xs text-neutral-500 font-medium">Real-Time Asset Tracking</p>
              </div>
            </div>

          </div>
        </section>

        {/* Featured Categories Grid */}
        <section id="categories" className="py-16 bg-white border-y border-neutral-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider">Browse Collections</span>
                <h2 className="text-2xl font-extrabold text-neutral-900">Rent Everything You Need</h2>
              </div>
              <Button variant="secondary" size="sm" icon={ArrowRight} onClick={() => navigate('/products')}>
                View All Categories
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {categories.map((cat, idx) => {
                const Icon = cat.icon;
                return (
                  <div
                    key={idx}
                    onClick={() => navigate('/products')}
                    className="card group cursor-pointer overflow-hidden border-neutral-200 hover:border-neutral-900 transition-all"
                  >
                    <div className="aspect-video bg-neutral-100 overflow-hidden relative">
                      <img src={cat.image} alt={cat.name} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                      <div className="absolute top-3 left-3 p-2 rounded-xl bg-white/90 backdrop-blur-md text-neutral-900 shadow-sm">
                        <Icon size={18} />
                      </div>
                    </div>
                    <div className="p-4 space-y-1">
                      <h3 className="text-sm font-bold text-neutral-900 group-hover:text-neutral-700">{cat.name}</h3>
                      <p className="text-xs text-neutral-500">{cat.count}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Feature Highlights Section */}
        <section id="features" className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="text-center space-y-2 max-w-xl mx-auto">
            <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider">Why RentPe Enterprise</span>
            <h2 className="text-2xl font-extrabold text-neutral-900">Engineered for Operational Efficiency</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="card p-6 border-neutral-200 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-neutral-100 text-neutral-900 flex items-center justify-center font-bold">
                <Repeat size={20} />
              </div>
              <h3 className="text-base font-bold text-neutral-900">Automated Overdue Penalties</h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Calculates hourly, daily, and weekly late return fees automatically upon product check-in, eliminating manual billing mistakes.
              </p>
            </div>

            <div className="card p-6 border-neutral-200 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-neutral-100 text-neutral-900 flex items-center justify-center font-bold">
                <ShieldCheck size={20} />
              </div>
              <h3 className="text-base font-bold text-neutral-900">Security Deposit Reconciliation</h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Seamlessly hold, deduct damage charges, or issue instant full refunds directly within the rental checkout workflow.
              </p>
            </div>

            <div className="card p-6 border-neutral-200 space-y-3">
              <div className="w-10 h-10 rounded-xl bg-neutral-100 text-neutral-900 flex items-center justify-center font-bold">
                <Package size={20} />
              </div>
              <h3 className="text-base font-bold text-neutral-900">Barcode Asset Management</h3>
              <p className="text-xs text-neutral-600 leading-relaxed">
                Track individual rental items with unique barcode serial numbers, condition logs, and automated maintenance schedules.
              </p>
            </div>
          </div>
        </section>

      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-neutral-200 py-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-neutral-900 text-white flex items-center justify-center font-bold text-xs">
              R
            </div>
            <span className="font-bold text-neutral-900">RentPe Platform</span>
            <span>© 2026 Enterprise ERP. All rights reserved.</span>
          </div>

          <div className="flex items-center gap-6">
            <a href="#privacy" className="hover:text-neutral-900">Privacy Policy</a>
            <a href="#terms" className="hover:text-neutral-900">Terms of Service</a>
            <a href="#contact" className="hover:text-neutral-900">Contact Support</a>
          </div>
        </div>
      </footer>

    </div>
  );
}
