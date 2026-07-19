import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../../../components/navigation/Navbar';
import { Button } from '../../../components/ui/Button';
import { Spinner } from '../../../components/ui/Spinner';
import { axiosClient } from '../../../services/api/axiosClient';
import { getImageUrl, handleImageError } from '../../../utils/imageUtils';
import { ShoppingBag, Clock, Trash2, Zap, Calendar, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';

// Pricing resolver sheet to show dynamic rates on checkout
const resolveCatalogPrice = (sku) => {
  const priceMap = {
    'SKU-SOFA-EMERALD-3S': { hourly: 99, daily: 499, weekly: 1999, monthly: 1499, defaultPeriod: 'monthly', deposit: 1000 },
    'SKU-CHAIR-EXEC-MESH': { hourly: 25, daily: 199, weekly: 899, monthly: 2999, defaultPeriod: 'daily', deposit: 500 },
    'SKU-CAM-CANON-4K': { hourly: 99, daily: 899, weekly: 3999, monthly: 11999, defaultPeriod: 'daily', deposit: 2000 },
    'SKU-SPK-JBL-2000W': { hourly: 120, daily: 1200, weekly: 4900, monthly: 15999, defaultPeriod: 'daily', deposit: 1500 },
    'SKU-TV-SAM-55': { hourly: 50, daily: 499, weekly: 1999, monthly: 5999, defaultPeriod: 'daily', deposit: 1000 },
    'SKU-PS5-DUAL-BUNDLE': { hourly: 120, daily: 599, weekly: 2499, monthly: 7999, defaultPeriod: 'hourly', deposit: 1000 }
  };
  return priceMap[sku] || { hourly: 50, daily: 499, weekly: 1999, monthly: 5999, defaultPeriod: 'daily', deposit: 500 };
};

export function CartPage() {
  const navigate = useNavigate();
  const [cart, setCart] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [timeLeft, setTimeLeft] = useState(0);

  const fetchCart = async () => {
    try {
      setIsLoading(true);
      const res = await axiosClient.get('/cart');
      const cartData = res.data || res;
      setCart(cartData);

      // Determine hold reservations minimum remaining time
      if (cartData.items && cartData.items.length > 0) {
        const reservations = cartData.items.flatMap(item => item.reservations || []);
        if (reservations.length > 0) {
          const expTimes = reservations
            .filter(r => r.status === 'PENDING')
            .map(r => new Date(r.expiresAt).getTime());
          
          if (expTimes.length > 0) {
            const minExp = Math.min(...expTimes);
            const diffSec = Math.max(0, Math.ceil((minExp - Date.now()) / 1000));
            setTimeLeft(diffSec);
          } else {
            setTimeLeft(0);
          }
        } else {
          setTimeLeft(0);
        }
      } else {
        setTimeLeft(0);
      }
    } catch (err) {
      toast.error('Failed to retrieve cart details');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, []);

  // Timer loop
  useEffect(() => {
    if (timeLeft <= 0) return;
    const interval = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          toast.error('Reservation hold expired! Items released back to stock.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [timeLeft]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Helper calculating automated dynamic pricing matching the details page logic
  const calculateItemPrice = (item) => {
    const start = new Date(item.startDate);
    const end = new Date(item.endDate);
    
    let diffMs = end.getTime() - start.getTime();
    if (isNaN(diffMs) || diffMs <= 0) {
      diffMs = 60 * 60 * 1000;
    }

    const totalHours = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60)));
    const rates = resolveCatalogPrice(item.variantSku);

    let price = 0;
    let parts = [];

    const hourlyRate = rates.hourly;
    const dailyRate = rates.daily;
    const monthlyRate = rates.monthly;

    if (totalHours < 24) {
      price = totalHours * hourlyRate;
      parts.push(`${totalHours} Hour(s) @ ₹${hourlyRate}/hr`);
    } else if (totalHours < 720) {
      const days = Math.floor(totalHours / 24);
      const remHours = totalHours % 24;
      
      price += days * dailyRate;
      parts.push(`${days} Day(s) @ ₹${dailyRate}/day`);

      if (remHours > 0) {
        price += remHours * hourlyRate;
        parts.push(`${remHours} Hour(s) @ ₹${hourlyRate}/hr`);
      }
    } else {
      const months = Math.floor(totalHours / 720);
      const remAfterMonths = totalHours % 720;
      const days = Math.floor(remAfterMonths / 24);
      const remHours = remAfterMonths % 24;

      price += months * monthlyRate;
      parts.push(`${months} Month(s) @ ₹${monthlyRate}/mo`);

      if (days > 0) {
        price += days * dailyRate;
        parts.push(`${days} Day(s) @ ₹${dailyRate}/day`);
      }

      if (remHours > 0) {
        price += remHours * hourlyRate;
        parts.push(`${remHours} Hour(s) @ ₹${hourlyRate}/hr`);
      }
    }

    // Multiply total calculated price by quantity added
    const finalPrice = price * item.quantity;
    const depositAmount = rates.deposit * item.quantity;

    return {
      totalHours,
      price: finalPrice,
      depositAmount,
      breakdown: `${parts.join(' + ')} (Qty x${item.quantity})`
    };
  };

  const handleUpdateItemDates = async (itemId, field, value) => {
    try {
      const targetItem = cart.items.find(i => i.id === itemId);
      if (!targetItem) return;

      const payload = {
        startDate: field === 'startDate' ? value : targetItem.startDate,
        endDate: field === 'endDate' ? value : targetItem.endDate
      };

      await axiosClient.put(`/cart/items/${itemId}`, payload);
      toast.success('Hold reservation updated with new dates');
      fetchCart();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update reservation dates');
    }
  };

  const removeItem = async (itemId) => {
    try {
      await axiosClient.delete(`/cart/items/${itemId}`);
      toast.success('Item removed, lock released');
      fetchCart();
    } catch (err) {
      toast.error('Failed to remove item from cart');
    }
  };

  const handleCheckout = () => {
    toast.success('Hold reservation locked! Proceeding to rental checkout...');
    navigate('/checkout');
  };

  const cartItemsList = cart?.items || [];

  const totals = useMemo(() => {
    let rentalPrice = 0;
    let depositPrice = 0;
    cartItemsList.forEach(item => {
      const calc = calculateItemPrice(item);
      rentalPrice += calc.price;
      depositPrice += calc.depositAmount;
    });
    return { rentalPrice, depositPrice };
  }, [cartItemsList]);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-neutral-50 flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-medium">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        
        {/* Hold Timer Banner */}
        {cartItemsList.length > 0 && (
          <div className={`border rounded-xl p-4 flex items-center justify-between transition-all ${
            timeLeft > 0 
              ? 'bg-amber-50 border-amber-200 text-amber-900' 
              : 'bg-red-50 border-red-200 text-red-900'
          }`}>
            <div className="flex items-center gap-3">
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-white ${
                timeLeft > 0 ? 'bg-amber-500' : 'bg-red-500'
              }`}>
                <Clock size={20} />
              </div>
              <div>
                <p className="text-xs font-bold">
                  {timeLeft > 0 
                    ? '15-Minute Temporary Hold Reservation Active' 
                    : 'Hold Expiry Limit Reached'}
                </p>
                <p className="text-[11px] opacity-80">
                  {timeLeft > 0 
                    ? 'Specific physical barcode units are locked in inventory to block concurrent bookings.' 
                    : 'Stale hold release executed. Items are released and available for booking by others.'}
                </p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold tracking-wider block opacity-75">Time Remaining</span>
              <span className="text-xl font-black font-mono">
                {timeLeft > 0 ? formatTime(timeLeft) : '0:00'}
              </span>
            </div>
          </div>
        )}

        {cartItemsList.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 px-4">
            <div className="card max-w-md w-full p-8 text-center border-neutral-200 bg-white space-y-4 shadow-sm rounded-2xl">
              <div className="w-16 h-16 bg-neutral-100 rounded-full flex items-center justify-center mx-auto text-neutral-400">
                <ShoppingBag size={28} />
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-bold text-neutral-900">Your Cart is Empty</h2>
                <p className="text-xs text-neutral-500 leading-relaxed">
                  Add products to your catalog to reserve physical checkout holds.
                </p>
              </div>
              <Button variant="primary" size="md" className="w-full justify-center" onClick={() => navigate('/products')}>
                Browse Products
              </Button>
            </div>
          </div>
        ) : (
          /* Cart Layout */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            
            {/* Cart List */}
            <div className="lg:col-span-8 space-y-4">
              {cartItemsList.map((item) => {
                const calc = calculateItemPrice(item);
                
                // Format datetime strings to input compatible values
                const startStr = new Date(item.startDate).toISOString().slice(0, 16);
                const endStr = new Date(item.endDate).toISOString().slice(0, 16);

                return (
                  <div key={item.id} className="card p-5 border-neutral-200 bg-white space-y-4 shadow-xs">
                    <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
                      <div className="flex gap-4">
                        <img 
                          src={getImageUrl(item.imageUrl)} 
                          onError={handleImageError} 
                          alt={item.productName} 
                          className="w-20 h-20 object-cover rounded-lg border border-neutral-200 bg-neutral-50" 
                        />
                        <div className="space-y-1">
                          <h3 className="text-xs font-bold text-neutral-900 leading-snug">{item.productName}</h3>
                          <p className="text-[10px] text-neutral-500 font-bold">SKU: {item.variantSku} | Brand: {item.variantBrand}</p>
                          <p className="text-xs font-bold text-emerald-700">Security Deposit: ₹{calc.depositAmount}</p>
                        </div>
                      </div>
                      <div className="text-left sm:text-right space-y-1 w-full sm:w-auto">
                        <p className="text-base font-black text-neutral-900">₹{calc.price}</p>
                        <p className="text-[10px] text-neutral-500 font-bold block">{calc.breakdown}</p>
                        <button 
                          onClick={() => removeItem(item.id)} 
                          className="text-xs text-red-600 hover:text-red-800 font-bold flex items-center gap-1 sm:ml-auto pt-2"
                        >
                          <Trash2 size={12} /> Remove
                        </button>
                      </div>
                    </div>

                    {/* Date Time Picker Inputs */}
                    <div className="pt-3 border-t border-neutral-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block text-[11px] font-bold text-neutral-600 mb-1">Start Date & Time</label>
                        <input
                          type="datetime-local"
                          value={startStr}
                          onChange={(e) => handleUpdateItemDates(item.id, 'startDate', e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs border border-neutral-200 rounded-lg bg-neutral-50 text-neutral-900 font-semibold"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-neutral-600 mb-1">End Date & Time</label>
                        <input
                          type="datetime-local"
                          value={endStr}
                          onChange={(e) => handleUpdateItemDates(item.id, 'endDate', e.target.value)}
                          className="w-full px-2.5 py-1.5 text-xs border border-neutral-200 rounded-lg bg-neutral-50 text-neutral-900 font-semibold"
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Summary Panel */}
            <div className="lg:col-span-4 space-y-4">
              <div className="card p-5 border-neutral-200 bg-white space-y-4 shadow-xs">
                <h2 className="text-sm font-bold text-neutral-900 border-b border-neutral-200 pb-2">Order Summary</h2>
                <div className="space-y-2 text-xs">
                  <div className="flex justify-between text-neutral-600">
                    <span>Automated Rental Total</span>
                    <span className="font-bold text-neutral-900">₹{totals.rentalPrice}</span>
                  </div>
                  <div className="flex justify-between text-neutral-600">
                    <span>Refundable Security Deposit</span>
                    <span className="font-bold text-emerald-700">₹{totals.depositPrice}</span>
                  </div>
                  <div className="border-t border-neutral-200 pt-2 flex justify-between text-sm font-black text-neutral-900">
                    <span>Total Payable</span>
                    <span>₹{totals.rentalPrice + totals.depositPrice}</span>
                  </div>
                </div>
                <Button 
                  variant="primary" 
                  size="lg" 
                  className="w-full" 
                  icon={Zap} 
                  onClick={handleCheckout}
                  disabled={timeLeft === 0}
                >
                  Confirm Hold & Checkout
                </Button>
              </div>
            </div>

          </div>
        )}

      </main>
    </div>
  );
}
