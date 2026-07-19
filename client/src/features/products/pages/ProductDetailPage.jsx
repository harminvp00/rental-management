import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Navbar } from '../../../components/navigation/Navbar';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { Spinner } from '../../../components/ui/Spinner';
import { getImageUrl, handleImageError } from '../../../utils/imageUtils';
import { axiosClient } from '../../../services/api/axiosClient';
import toast from 'react-hot-toast';
import {
  ShieldCheck,
  Truck,
  RotateCcw,
  Heart,
  ShoppingCart,
  Zap,
  ChevronRight,
  Calendar,
  Clock,
  Sparkles,
  Info,
  AlertTriangle,
  CheckCircle2
} from 'lucide-react';

export function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);

  const [product, setProduct] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  
  const getLocalISOString = (date) => {
    const tzOffset = date.getTimezoneOffset() * 60000;
    return new Date(date.getTime() - tzOffset).toISOString().slice(0, 16);
  };

  // Date and Time selection (default: starting now, ending in 24 hours)
  const nowStr = getLocalISOString(new Date());
  const tomorrowStr = getLocalISOString(new Date(Date.now() + 24 * 60 * 60 * 1000));

  const [startDate, setStartDate] = useState(nowStr);
  const [endDate, setEndDate] = useState(tomorrowStr);
  const [selectedColor, setSelectedColor] = useState('');
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedImage, setSelectedImage] = useState('');

  // Loaded rates from active pricelist with realistic fallbacks
  const [resolvedRates, setResolvedRates] = useState({
    hourlyRate: 99,
    dailyRate: 499,
    monthlyRate: 7999,
    depositAmount: 1000
  });

  useEffect(() => {
    const fetchProductDetails = async () => {
      try {
        setIsLoading(true);
        const res = await axiosClient.get(`/products/${id}`);
        const prod = res.data || res;
        setProduct(prod);
        
        if (prod.variants && prod.variants.length > 0) {
          const defaultVariant = prod.variants[0];
          setSelectedColor(defaultVariant.color || 'Standard');
          setSelectedSize(defaultVariant.size || 'Standard');
          
          if (defaultVariant.images && defaultVariant.images.length > 0) {
            setSelectedImage(defaultVariant.images[0].imageUrl);
          } else if (prod.primaryImageUrl) {
            setSelectedImage(prod.primaryImageUrl);
          }
          
          // Try to fetch pricing from database if configured
          try {
            const periodsRes = await axiosClient.get('/rental-periods').catch(() => ({ data: [] }));
            const periods = periodsRes.data || periodsRes || [];
            
            const hourlyPeriod = periods.find(p => p.code === 'HOURLY');
            const dailyPeriod = periods.find(p => p.code === 'DAILY');
            const monthlyPeriod = periods.find(p => p.code === 'MONTHLY');
            
            let fetchedRates = { ...resolvedRates };
            
            if (hourlyPeriod) {
              const hPrice = await axiosClient.get(`/products/${defaultVariant.id}/price?periodId=${hourlyPeriod.id}`, { skipToast: true }).catch(() => null);
              if (hPrice && hPrice.data) fetchedRates.hourlyRate = Number(hPrice.data.price);
            }
            if (dailyPeriod) {
              const dPrice = await axiosClient.get(`/products/${defaultVariant.id}/price?periodId=${dailyPeriod.id}`, { skipToast: true }).catch(() => null);
              if (dPrice && dPrice.data) fetchedRates.dailyRate = Number(dPrice.data.price);
            }
            if (monthlyPeriod) {
              const mPrice = await axiosClient.get(`/products/${defaultVariant.id}/price?periodId=${monthlyPeriod.id}`, { skipToast: true }).catch(() => null);
              if (mPrice && mPrice.data) fetchedRates.monthlyRate = Number(mPrice.data.price);
            }
            
            setResolvedRates(fetchedRates);
          } catch (pricingErr) {
            console.log('Using standard rate fallback tables');
          }
        }
      } catch (err) {
        toast.error('Failed to load product information');
        navigate('/products');
      } finally {
        setIsLoading(false);
      }
    };

    if (id) {
      fetchProductDetails();
    }
  }, [id, navigate]);

  // Validation error selector
  const dateError = useMemo(() => {
    if (!startDate || !endDate) {
      return 'Please select both start and end dates.';
    }
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return 'Invalid date format.';
    }
    if (end <= start) {
      return 'End Date & Time must be strictly after Start Date & Time.';
    }
    return '';
  }, [startDate, endDate]);

  // Automated Smart Tiered Pricing Calculation Engine
  const pricingCalculation = useMemo(() => {
    if (dateError) {
      return {
        totalHours: 0,
        totalPrice: 0,
        breakdownText: 'N/A'
      };
    }
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    const diffMs = end.getTime() - start.getTime();
    const totalHours = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60)));

    let totalPrice = 0;
    let parts = [];

    const { hourlyRate, dailyRate, monthlyRate } = resolvedRates;

    if (totalHours < 24) {
      // Less than 1 day -> Per hour rate
      totalPrice = totalHours * hourlyRate;
      parts.push(`${totalHours} Hour(s) @ ₹${hourlyRate}/hr`);
    } else if (totalHours < 720) {
      // More than 1 day, less than 1 month -> Full Days + Remaining Hours
      const days = Math.floor(totalHours / 24);
      const remHours = totalHours % 24;
      
      totalPrice += days * dailyRate;
      parts.push(`${days} Day(s) @ ₹${dailyRate}/day`);

      if (remHours > 0) {
        totalPrice += remHours * hourlyRate;
        parts.push(`${remHours} Hour(s) @ ₹${hourlyRate}/hr`);
      }
    } else {
      // 1 month or more -> Months + Days + Remaining Hours
      const months = Math.floor(totalHours / 720);
      const remAfterMonths = totalHours % 720;
      const days = Math.floor(remAfterMonths / 24);
      const remHours = remAfterMonths % 24;

      totalPrice += months * monthlyRate;
      parts.push(`${months} Month(s) @ ₹${monthlyRate}/mo`);

      if (days > 0) {
        totalPrice += days * dailyRate;
        parts.push(`${days} Day(s) @ ₹${dailyRate}/day`);
      }

      if (remHours > 0) {
        totalPrice += remHours * hourlyRate;
        parts.push(`${remHours} Hour(s) @ ₹${hourlyRate}/hr`);
      }
    }

    return {
      totalHours,
      totalPrice,
      breakdownText: parts.join(' + ')
    };
  }, [startDate, endDate, resolvedRates, dateError]);

  const handleAddToCart = async () => {
    if (!product) return;
    if (dateError) {
      toast.error(dateError);
      return;
    }
    if (!user) {
      toast.error('Please log in or register to add equipment to your cart.');
      navigate('/login');
      return;
    }

    try {
      const periodsRes = await axiosClient.get('/rental-periods').catch(() => ({ data: [] }));
      const periods = periodsRes.data || periodsRes || [];
      const start = new Date(startDate);
      const end = new Date(endDate);
      const diffMs = end.getTime() - start.getTime();
      const totalHours = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60)));

      let periodCode = 'DAILY';
      if (totalHours < 24) periodCode = 'HOURLY';
      else if (totalHours >= 720) periodCode = 'MONTHLY';

      const targetPeriod = periods.find(p => p.code === periodCode) || periods[0];
      if (!targetPeriod) {
        toast.error('Standard rental period schemas are not configured.');
        return;
      }

      await axiosClient.post('/cart/items', {
        productVariantId: product.variants[0].id,
        rentalPeriodId: targetPeriod.id,
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        quantity: 1
      });

      toast.success(`${product.name} locked and added to cart!`);
      navigate('/cart');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place reservation hold on item');
    }
  };

  const handleRentNow = async () => {
    if (!product) return;
    if (dateError) {
      toast.error(dateError);
      return;
    }
    if (!user) {
      toast.error('Please log in or register to rent this equipment.');
      navigate('/login');
      return;
    }

    try {
      const periodsRes = await axiosClient.get('/rental-periods').catch(() => ({ data: [] }));
      const periods = periodsRes.data || periodsRes || [];
      const start = new Date(startDate);
      const end = new Date(endDate);
      const diffMs = end.getTime() - start.getTime();
      const totalHours = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60)));

      let periodCode = 'DAILY';
      if (totalHours < 24) periodCode = 'HOURLY';
      else if (totalHours >= 720) periodCode = 'MONTHLY';

      const targetPeriod = periods.find(p => p.code === periodCode) || periods[0];
      if (!targetPeriod) {
        toast.error('Standard rental period schemas are not configured.');
        return;
      }

      await axiosClient.post('/cart/items', {
        productVariantId: product.variants[0].id,
        rentalPeriodId: targetPeriod.id,
        startDate: new Date(startDate).toISOString(),
        endDate: new Date(endDate).toISOString(),
        quantity: 1
      });

      toast.success('Hold reservation locked! Proceeding to checkout...');
      navigate('/cart');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place reservation hold on item');
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!product) return null;

  const defaultVariant = product.variants?.[0] || {};
  const availableQty = defaultVariant.availableQuantity !== undefined ? defaultVariant.availableQuantity : 5;

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <Navbar />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-neutral-500 font-medium">
          <span className="hover:text-neutral-900 cursor-pointer" onClick={() => navigate('/products')}>Products</span>
          <ChevronRight size={14} />
          <span className="hover:text-neutral-900 cursor-pointer" onClick={() => navigate('/products')}>{product.categoryName || 'General'}</span>
          <ChevronRight size={14} />
          <span className="text-neutral-900 font-bold">{product.name}</span>
        </div>

        {/* Product Detail Layout Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Left Images */}
          <div className="lg:col-span-6 space-y-4">
            <div className="card p-2 aspect-square overflow-hidden relative border-neutral-200">
              <img
                src={getImageUrl(selectedImage || product.primaryImageUrl)}
                onError={handleImageError}
                alt={product.name}
                className="w-full h-full object-cover rounded-lg"
              />
              <button className="absolute top-4 right-4 p-2.5 rounded-xl bg-white/90 backdrop-blur-md text-neutral-600 hover:text-red-600 shadow-sm">
                <Heart size={18} />
              </button>
            </div>

            {/* Thumbnails */}
            {defaultVariant.images && defaultVariant.images.length > 0 && (
              <div className="flex items-center gap-3">
                {defaultVariant.images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setSelectedImage(img.imageUrl)}
                    className={`w-20 h-20 rounded-xl overflow-hidden border-2 transition-all ${
                      selectedImage === img.imageUrl ? 'border-neutral-900 scale-105 shadow-sm' : 'border-neutral-200 hover:border-neutral-400'
                    }`}
                  >
                    <img src={getImageUrl(img.imageUrl)} onError={handleImageError} alt="thumbnail" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}

            {/* Available Base Rates Card */}
            <div className="card p-5 border-neutral-200 bg-white space-y-3">
              <div className="flex items-center justify-between border-b border-neutral-100 pb-2">
                <h3 className="text-xs font-bold text-neutral-900 flex items-center gap-1.5">
                  <Info size={16} className="text-neutral-500" /> Transparent Rate Table
                </h3>
                <span className="text-[11px] text-neutral-500 font-semibold">Available Base Rates</span>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-2.5 rounded-lg bg-neutral-50 border border-neutral-200">
                  <span className="text-[10px] text-neutral-500 font-semibold block uppercase">Hourly Rate</span>
                  <span className="text-sm font-extrabold text-neutral-900">₹{resolvedRates.hourlyRate}</span>
                  <span className="text-[10px] text-neutral-500 block">/ hour</span>
                </div>
                <div className="p-2.5 rounded-lg bg-neutral-900 text-white shadow-xs">
                  <span className="text-[10px] text-neutral-300 font-semibold block uppercase">Daily Rate</span>
                  <span className="text-sm font-extrabold text-white">₹{resolvedRates.dailyRate}</span>
                  <span className="text-[10px] text-neutral-300 block">/ 24 hrs</span>
                </div>
                <div className="p-2.5 rounded-lg bg-neutral-50 border border-neutral-200">
                  <span className="text-[10px] text-neutral-500 font-semibold block uppercase">Monthly Rate</span>
                  <span className="text-sm font-extrabold text-neutral-900">₹{resolvedRates.monthlyRate}</span>
                  <span className="text-[10px] text-neutral-500 block">/ 30 days</span>
                </div>
              </div>
            </div>

          </div>

          {/* Right Spec & Automated Rental Date Calculator */}
          <div className="lg:col-span-6 space-y-6">
            
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <Badge variant="info">{product.categoryName || 'General'}</Badge>
                {defaultVariant.brand && <Badge variant="neutral">{defaultVariant.brand}</Badge>}
                
                {/* Dynamically calculated quantity statements */}
                {availableQty === 0 ? (
                  <Badge variant="danger" className="font-extrabold">Temporarily Out of Stock</Badge>
                ) : availableQty < 5 ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-amber-50 text-amber-700 border border-amber-200 animate-pulse">
                    <AlertTriangle size={12} /> Only {availableQty} quantity available
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 size={12} /> {availableQty} Units Available
                  </span>
                )}
              </div>
              
              <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight leading-snug">
                {product.name}
              </h1>
              <p className="text-xs text-neutral-500">SKU: {defaultVariant.sku || product.slug}</p>
            </div>

            <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed font-medium">
              {product.description || 'No description provided for this product.'}
            </p>

            {/* Start & End Date Time Picker Form */}
            <div className="card p-5 border-neutral-200 bg-white space-y-4">
              <h3 className="text-xs font-bold text-neutral-900 flex items-center gap-2">
                <Calendar size={16} className="text-neutral-900" /> Select Rental Duration (Start & End Date/Time)
              </h3>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1 flex items-center gap-1">
                    <Clock size={12} /> Start Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg bg-neutral-50 text-neutral-900 font-semibold focus:outline-none focus:ring-2 focus:ring-neutral-900"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-700 mb-1 flex items-center gap-1">
                    <Clock size={12} /> End Date & Time
                  </label>
                  <input
                    type="datetime-local"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-neutral-300 rounded-lg bg-neutral-50 text-neutral-900 font-semibold focus:outline-none focus:ring-2 focus:ring-neutral-900"
                  />
                </div>
              </div>

              {dateError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl flex items-center gap-2 text-red-700 text-xs font-bold transition-all">
                  <AlertTriangle size={14} className="flex-shrink-0" />
                  <span>{dateError}</span>
                </div>
              )}

              {/* Dynamic Optimized Price Summary Card */}
              <div className="p-4 rounded-xl bg-neutral-900 text-white space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-neutral-300 uppercase tracking-wider flex items-center gap-1">
                    <Sparkles size={14} className="text-amber-400" /> Automated Optimized Price
                  </span>
                  <span className="text-xs text-neutral-300 font-medium">Total Duration: {pricingCalculation.totalHours} hrs</span>
                </div>

                <div className="flex items-baseline justify-between border-t border-neutral-800 pt-2">
                  <div>
                    <span className="text-2xl font-black text-white">₹{pricingCalculation.totalPrice}</span>
                    <span className="text-xs text-neutral-400 ml-2 block sm:inline">({pricingCalculation.breakdownText})</span>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-neutral-400 block uppercase">Refundable Deposit</span>
                    <span className="text-xs font-bold text-green-400">₹{resolvedRates.depositAmount}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Spec Swatches */}
            {defaultVariant.color && (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-neutral-700">Color Option</label>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1.5 rounded-lg text-xs font-bold bg-neutral-900 text-white border border-neutral-900">
                    {defaultVariant.color}
                  </span>
                </div>
              </div>
            )}

            {defaultVariant.size && (
              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-neutral-700">Size / Spec Option</label>
                <div className="flex items-center gap-2">
                  <span className="px-3 py-1.5 rounded-lg text-xs font-bold bg-neutral-900 text-white border border-neutral-900">
                    {defaultVariant.size}
                  </span>
                </div>
              </div>
            )}

            {/* Action CTAs */}
            <div className="flex items-center gap-3 pt-2">
              <Button
                size="lg"
                variant="primary"
                className="flex-1"
                icon={Zap}
                onClick={handleRentNow}
                disabled={availableQty === 0 || !!dateError}
              >
                {availableQty === 0 ? 'Out of Stock' : `Rent Now (₹${pricingCalculation.totalPrice})`}
              </Button>
              <Button
                size="lg"
                variant="secondary"
                className="flex-1"
                icon={ShoppingCart}
                onClick={handleAddToCart}
                disabled={availableQty === 0 || !!dateError}
              >
                Add to Cart
              </Button>
            </div>

            {/* Value Guarantees */}
            <div className="grid grid-cols-3 gap-3 pt-6 border-t border-neutral-200 text-center font-semibold">
              <div className="space-y-0.5">
                <ShieldCheck size={18} className="text-green-600 mx-auto" />
                <p className="text-[11px] font-bold text-neutral-900">100% Deposit Return</p>
                <p className="text-[10px] text-neutral-500">Upon on-time return</p>
              </div>
              <div className="space-y-0.5">
                <Truck size={18} className="text-neutral-950 mx-auto" />
                <p className="text-[11px] font-bold text-neutral-900">Pickup or Delivery</p>
                <p className="text-[10px] text-neutral-500">Instant store pickup</p>
              </div>
              <div className="space-y-0.5">
                <RotateCcw size={18} className="text-neutral-950 mx-auto" />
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
