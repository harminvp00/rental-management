import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { getImageUrl, handleImageError } from '../../../utils/imageUtils';
import {
  Package,
  ArrowRight,
  ShieldCheck,
  Truck,
  RotateCcw,
  Sparkles,
  Search,
  Building
} from 'lucide-react';

export function SplashPage() {
  const navigate = useNavigate();

  const featuredCollections = [
    {
      title: 'Emerald Luxury Velvet Sofa',
      category: 'Furniture Staging',
      image: '/uploads/sofa.png',
      rate: '₹1,499 / mo'
    },
    {
      title: 'Executive Ergonomic Mesh Chair',
      category: 'Office Workstation',
      image: '/uploads/chair.png',
      rate: '₹199 / day'
    },
    {
      title: 'Professional 4K DSLR Camera Kit',
      category: 'Production Gear',
      image: '/uploads/camera.png',
      rate: '₹899 / day'
    },
    {
      title: 'Event Loudspeaker Sound Towers',
      category: 'Audio & DJ Tech',
      image: '/uploads/speaker.png',
      rate: '₹1,200 / day'
    }
  ];

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 flex flex-col justify-between">
      
      {/* Header */}
      <header className="h-16 border-b border-neutral-200 bg-white sticky top-0 z-40">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-neutral-900 text-white flex items-center justify-center font-bold shadow-xs">
              <Building size={20} />
            </div>
            <span className="text-lg font-extrabold text-neutral-900 tracking-tight">RentPe ERP</span>
          </Link>

          <div className="flex items-center gap-3">
            <Link to="/products" className="text-xs font-semibold text-neutral-700 hover:text-neutral-900 hidden sm:inline">
              Catalog
            </Link>
            <Link to="/login">
              <Button size="sm" variant="secondary">Sign In</Button>
            </Link>
            <Link to="/register">
              <Button size="sm" variant="primary">Get Started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-16">
        
        <div className="text-center max-w-3xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-100 border border-neutral-200 text-neutral-700 text-xs font-bold">
            <Sparkles size={14} className="text-amber-500" /> Enterprise Equipment & Staging Rental Platform
          </div>

          <h1 className="text-4xl sm:text-5xl font-black text-neutral-900 tracking-tight leading-tight">
            Rent Anything for Events, Offices & Staging
          </h1>

          <p className="text-sm sm:text-base text-neutral-600 leading-relaxed max-w-2xl mx-auto font-medium">
            Flexible hourly, daily, and monthly rental terms. Transparent pricing, instant 15-minute hold reservations, and automated deposit returns.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Button size="lg" variant="primary" icon={ArrowRight} onClick={() => navigate('/products')}>
              Browse Product Catalog
            </Button>
            <Button size="lg" variant="secondary" icon={Search} onClick={() => navigate('/login')}>
              Enterprise Portal Login
            </Button>
          </div>
        </div>

        {/* Featured Rental Collections */}
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-neutral-200 pb-3">
            <div>
              <h2 className="text-lg font-bold text-neutral-900">Featured Staging & Equipment</h2>
              <p className="text-xs text-neutral-500">Popular items available for immediate delivery and pickup</p>
            </div>
            <Link to="/products" className="text-xs font-bold text-neutral-900 hover:underline flex items-center gap-1">
              View All <ArrowRight size={14} />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {featuredCollections.map((item, idx) => (
              <div
                key={idx}
                onClick={() => navigate('/products')}
                className="bg-white border border-neutral-200 rounded-xl overflow-hidden cursor-pointer group hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div className="aspect-video bg-neutral-100 overflow-hidden relative">
                  <img
                    src={getImageUrl(item.image)}
                    onError={handleImageError}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                </div>
                <div className="p-4 space-y-2">
                  <Badge variant="neutral">{item.category}</Badge>
                  <h3 className="text-xs font-bold text-neutral-900 line-clamp-1">{item.title}</h3>
                  <p className="text-xs font-extrabold text-neutral-900 pt-1 border-t border-neutral-100">{item.rate}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Enterprise Value Metrics */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 bg-white border border-neutral-200 rounded-2xl p-8 shadow-xs text-center">
          <div className="space-y-1">
            <ShieldCheck size={24} className="text-green-600 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-neutral-900">100% Deposit Refund Guarantee</h3>
            <p className="text-xs text-neutral-500">Security deposits held in escrow and returned on check-in</p>
          </div>
          <div className="space-y-1">
            <Truck size={24} className="text-neutral-900 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-neutral-900">Scheduled Store Pickups</h3>
            <p className="text-xs text-neutral-500">Barcode inventory verification for store collections</p>
          </div>
          <div className="space-y-1">
            <RotateCcw size={24} className="text-neutral-900 mx-auto mb-2" />
            <h3 className="text-sm font-bold text-neutral-900">Flexible Rental Extensions</h3>
            <p className="text-xs text-neutral-500">Extend your rental duration online at any time</p>
          </div>
        </div>

      </main>

      {/* Footer */}
      <footer className="border-t border-neutral-200 bg-white py-6 text-center text-xs text-neutral-500">
        <p>© 2026 RentPe ERP Platform. All rights reserved.</p>
      </footer>
    </div>
  );
}
