import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../../../components/navigation/Navbar';
import { Button } from '../../../components/ui/Button';
import { Badge } from '../../../components/ui/Badge';
import { ShoppingBag, Clock, ShieldCheck, Trash2, ArrowRight, Zap } from 'lucide-react';
import toast from 'react-hot-toast';

export function CartPage() {
  const navigate = useNavigate();
  const [timeLeft, setTimeLeft] = useState(900); // 15 minutes hold reservation countdown

  const [cartItems, setCartItems] = useState([
    {
      id: 'cart-1',
      name: 'Luxury 3-Seater Modular Sofa',
      variantSku: 'SKU-SOFA-IKEA-MOD',
      period: 'Monthly',
      price: 1499,
      quantity: 1,
      image: 'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?w=400&auto=format&fit=crop',
      deposit: 1000
    }
  ]);

  useEffect(() => {
    if (timeLeft <= 0) return;
    const timer = setInterval(() => {
      setTimeLeft(prev => prev - 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [timeLeft]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handleCheckout = () => {
    toast.success('Hold reservation confirmed! Proceeding to order payment...');
    navigate('/admin/orders');
  };

  const removeItem = (id) => {
    setCartItems(cartItems.filter(i => i.id !== id));
    toast.success('Item removed from cart');
  };

  const subtotal = cartItems.reduce((acc, i) => acc + i.price * i.quantity, 0);
  const totalDeposit = cartItems.reduce((acc, i) => acc + i.deposit, 0);

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <Navbar />

      <main className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        
        {/* Reservation Hold Timer Banner */}
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-500 text-white flex items-center justify-center font-bold">
              <Clock size={20} />
            </div>
            <div>
              <p className="text-xs font-bold text-amber-900">15-Minute Temporary Hold Reservation Active</p>
              <p className="text-[11px] text-amber-700">Specific asset inventory barcode is locked for your checkout.</p>
            </div>
          </div>
          <div className="text-right">
            <span className="text-xs text-amber-800 font-semibold block">Time Remaining</span>
            <span className="text-xl font-black text-amber-900 font-mono">{formatTime(timeLeft)}</span>
          </div>
        </div>

        {/* Cart Content Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Cart List */}
          <div className="lg:col-span-8 space-y-4">
            {cartItems.length === 0 ? (
              <div className="card p-12 text-center border-neutral-200 space-y-3">
                <ShoppingBag size={36} className="mx-auto text-neutral-400" />
                <p className="text-sm font-bold text-neutral-900">Your Cart is Empty</p>
                <Button variant="primary" size="sm" onClick={() => navigate('/products')}>Browse Products</Button>
              </div>
            ) : (
              cartItems.map((item) => (
                <div key={item.id} className="card p-4 border-neutral-200 flex items-center justify-between gap-4">
                  <img src={item.image} alt={item.name} className="w-20 h-20 object-cover rounded-lg border border-neutral-200" />
                  <div className="flex-1 space-y-1">
                    <h3 className="text-xs font-bold text-neutral-900">{item.name}</h3>
                    <p className="text-[11px] text-neutral-500">SKU: {item.variantSku} • Plan: {item.period}</p>
                    <p className="text-xs font-semibold text-green-700">Security Deposit: ₹{item.deposit}</p>
                  </div>
                  <div className="text-right space-y-2">
                    <p className="text-sm font-extrabold text-neutral-900">₹{item.price}</p>
                    <button onClick={() => removeItem(item.id)} className="text-xs text-red-600 hover:underline flex items-center gap-1">
                      <Trash2 size={12} /> Remove
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Summary Panel */}
          <div className="lg:col-span-4 space-y-4">
            <div className="card p-5 border-neutral-200 space-y-4">
              <h2 className="text-sm font-bold text-neutral-900 border-b border-neutral-200 pb-2">Order Summary</h2>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between text-neutral-600">
                  <span>Rental Subtotal</span>
                  <span className="font-bold text-neutral-900">₹{subtotal}</span>
                </div>
                <div className="flex justify-between text-neutral-600">
                  <span>Refundable Security Deposit</span>
                  <span className="font-bold text-green-700">₹{totalDeposit}</span>
                </div>
                <div className="border-t border-neutral-200 pt-2 flex justify-between text-sm font-black text-neutral-900">
                  <span>Total Payable</span>
                  <span>₹{subtotal + totalDeposit}</span>
                </div>
              </div>
              <Button variant="primary" size="lg" className="w-full" icon={Zap} onClick={handleCheckout}>
                Confirm Hold & Checkout
              </Button>
            </div>
          </div>

        </div>

      </main>
    </div>
  );
}
