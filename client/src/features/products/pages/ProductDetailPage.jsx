import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Navbar } from '../../../components/navigation/Navbar';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import toast from 'react-hot-toast';
import {
  ShieldCheck,
  Truck,
  RotateCcw,
  Heart,
  ShoppingCart,
  Zap,
  ChevronRight
} from 'lucide-react';

export function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [selectedPeriod, setSelectedPeriod] = useState('DAILY');
  const [selectedColor, setSelectedColor] = useState('Blue');
  const [selectedSize, setSelectedSize] = useState('55 Inch');
  const [quantity, setQuantity] = useState(1);

  const product = {
    id: id || 'prod-001',
    name: 'Luxury Ergonomic Modular Sofa & Entertainment Set',
    category: 'Furniture',
    brand: 'IKEA Design',
    sku: 'SKU-SOFA-IKEA-MOD',
    description: 'Ultra-comfortable premium sofa built with stain-resistant fabric, heavy-duty wooden frames, and ergonomic cushion support. Ideal for corporate events, staging homes, or living room setups.',
    images: [
      'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?w=800&auto=format&fit=crop',
      'https://images.unsplash.com/photo-1593784991095-87710daf0733?w=800&auto=format&fit=crop'
    ],
    basePrice: 499,
    depositAmount: 1000,
    colors: ['Blue', 'Mustard', 'Grey', 'Black'],
    sizes: ['36 Inch', '42 Inch', '55 Inch']
  };

  const [selectedImage, setSelectedImage] = useState(product.images[0]);

  const periodRates = {
    HOURLY: { rate: 99, label: 'Hourly' },
    DAILY: { rate: 499, label: 'Daily (24 Hours)' },
    WEEKLY: { rate: 2499, label: 'Weekly (7 Days)' },
    MONTHLY: { rate: 7999, label: 'Monthly (30 Days)' }
  };

  const calculatedRate = periodRates[selectedPeriod].rate * quantity;

  const handleAddToCart = () => {
    toast.success(`${product.name} added to cart!`);
  };

  const handleRentNow = () => {
    toast.success('Proceeding to rental checkout...');
  };

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-neutral-500 font-medium">
          <span className="hover:text-neutral-900 cursor-pointer" onClick={() => navigate('/products')}>Products</span>
          <ChevronRight size={14} />
          <span className="hover:text-neutral-900 cursor-pointer" onClick={() => navigate('/products')}>{product.category}</span>
          <ChevronRight size={14} />
          <span className="text-neutral-900 font-bold">{product.name}</span>
        </div>

        {/* Product Detail Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Images */}
          <div className="lg:col-span-6 space-y-4">
            <div className="card p-2 aspect-square overflow-hidden relative border-neutral-200">
              <img
                src={selectedImage}
                alt={product.name}
                className="w-full h-full object-cover rounded-lg"
              />
              <button className="absolute top-4 right-4 p-2.5 rounded-xl bg-white/90 backdrop-blur-md text-neutral-600 hover:text-red-600 shadow-sm">
                <Heart size={18} />
              </button>
            </div>

            {/* Thumbnails */}
            <div className="flex items-center gap-3">
              {product.images.map((img, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedImage(img)}
                  className={`w-20 h-20 rounded-xl overflow-hidden border-2 transition-all ${
                    selectedImage === img ? 'border-neutral-900 scale-105 shadow-sm' : 'border-neutral-200 hover:border-neutral-400'
                  }`}
                >
                  <img src={img} alt="thumbnail" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          {/* Right Spec & Rental Panel */}
          <div className="lg:col-span-6 space-y-6">
            
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="info">{product.category}</Badge>
                <Badge variant="neutral">{product.brand}</Badge>
              </div>
              <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight leading-snug">
                {product.name}
              </h1>
              <p className="text-xs text-neutral-500 mt-1">SKU: {product.sku}</p>
            </div>

            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
              {product.description}
            </p>

            {/* Price Card */}
            <div className="card p-4 bg-white border-neutral-200 flex items-center justify-between">
              <div>
                <p className="text-[11px] text-neutral-500 font-semibold uppercase tracking-wider">Rental Rate</p>
                <div className="flex items-baseline gap-1 mt-0.5">
                  <span className="text-3xl font-black text-neutral-900">₹{calculatedRate}</span>
                  <span className="text-xs text-neutral-500"> / {periodRates[selectedPeriod].label}</span>
                </div>
              </div>
              <div className="text-right">
                <p className="text-[11px] text-neutral-500 font-semibold uppercase tracking-wider">Refundable Deposit</p>
                <p className="text-sm font-bold text-green-700">₹{product.depositAmount}</p>
              </div>
            </div>

            {/* Duration Plan Options */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-neutral-700">Select Rental Duration Plan</label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {Object.keys(periodRates).map((code) => (
                  <button
                    key={code}
                    onClick={() => setSelectedPeriod(code)}
                    className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all border ${
                      selectedPeriod === code
                        ? 'bg-neutral-900 text-white border-neutral-900 shadow-sm'
                        : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>

            {/* Color Swatch */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-neutral-700">Color Option</label>
              <div className="flex items-center gap-2">
                {product.colors.map((c) => (
                  <button
                    key={c}
                    onClick={() => setSelectedColor(c)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                      selectedColor === c
                        ? 'bg-neutral-900 text-white border-neutral-900'
                        : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>

            {/* Size Spec */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-neutral-700">Size / Variant Spec</label>
              <div className="flex items-center gap-2">
                {product.sizes.map((s) => (
                  <button
                    key={s}
                    onClick={() => setSelectedSize(s)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                      selectedSize === s
                        ? 'bg-neutral-900 text-white border-neutral-900'
                        : 'bg-white border-neutral-200 text-neutral-700 hover:bg-neutral-100'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            {/* Action CTAs */}
            <div className="flex items-center gap-3 pt-2">
              <Button size="lg" variant="primary" className="flex-1" icon={Zap} onClick={handleRentNow}>
                Rent Now
              </Button>
              <Button size="lg" variant="secondary" className="flex-1" icon={ShoppingCart} onClick={handleAddToCart}>
                Add to Cart
              </Button>
            </div>

            {/* Value Guarantees */}
            <div className="grid grid-cols-3 gap-3 pt-6 border-t border-neutral-200 text-center">
              <div className="space-y-0.5">
                <ShieldCheck size={18} className="text-green-600 mx-auto" />
                <p className="text-[11px] font-bold text-neutral-900">100% Deposit Return</p>
                <p className="text-[10px] text-neutral-500">Upon on-time return</p>
              </div>
              <div className="space-y-0.5">
                <Truck size={18} className="text-neutral-900 mx-auto" />
                <p className="text-[11px] font-bold text-neutral-900">Pickup or Delivery</p>
                <p className="text-[10px] text-neutral-500">Instant store pickup</p>
              </div>
              <div className="space-y-0.5">
                <RotateCcw size={18} className="text-neutral-900 mx-auto" />
                <p className="text-[11px] font-bold text-neutral-900">Flexible Extension</p>
                <p className="text-[10px] text-neutral-500">Extend online anytime</p>
              </div>
            </div>

          </div>

        </div>
      </main>
    </div>
  );
}
