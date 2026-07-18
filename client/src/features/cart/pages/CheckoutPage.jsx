import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navbar } from '../../../components/navigation/Navbar';
import { Button } from '../../../components/ui/Button';
import { Input } from '../../../components/ui/Input';
import { Spinner } from '../../../components/ui/Spinner';
import { axiosClient } from '../../../services/api/axiosClient';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { 
  MapPin, 
  CreditCard, 
  CheckCircle, 
  ChevronRight, 
  ShoppingBag, 
  Truck, 
  Store,
  Printer,
  Clock,
  ArrowLeft
} from 'lucide-react';

export function CheckoutPage() {
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  
  // Checkout Steps: 'address' | 'payment' | 'confirmation'
  const [step, setStep] = useState('address');
  const [cart, setCart] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [addresses, setAddresses] = useState([]);
  
  // Address Step State
  const [deliveryMethod, setDeliveryMethod] = useState('STANDARD'); // 'STANDARD' | 'PICKUP'
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [isBillingSame, setIsBillingSame] = useState(true);
  const [billingAddressId, setBillingAddressId] = useState('');
  
  // New Address Form State
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const [newAddress, setNewAddress] = useState({
    line1: '',
    line2: '',
    city: '',
    state: '',
    country: '',
    postalCode: '',
    addressType: 'SHIPPING',
    isDefault: false
  });

  // Payment Step State
  const [paymentMethod, setPaymentMethod] = useState('CARD');
  const [paymentForm, setPaymentForm] = useState({
    cardNumber: '',
    cardName: '',
    cardExpiry: '',
    cardCvc: '',
    saveCard: false
  });
  
  // Order Confirmation State
  const [createdOrder, setCreatedOrder] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Fetch active cart and address book
  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [cartRes, addrRes] = await Promise.all([
        axiosClient.get('/cart'),
        axiosClient.get('/addresses')
      ]);
      
      setCart(cartRes.data);
      const addrList = addrRes.data || [];
      setAddresses(addrList);
      
      // Default to default shipping address
      const defaultShipping = addrList.find(a => a.isDefault || a.addressType === 'SHIPPING' || a.addressType === 'BOTH');
      if (defaultShipping) {
        setSelectedAddressId(defaultShipping.id);
        setBillingAddressId(defaultShipping.id);
      } else if (addrList.length > 0) {
        setSelectedAddressId(addrList[0].id);
        setBillingAddressId(addrList[0].id);
      }
    } catch (err) {
      toast.error('Failed to load checkout details');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Cart Expiry calculations
  const calculateTimeLeft = (cartItems) => {
    if (!cartItems || cartItems.length === 0) return 0;
    const oldestRes = cartItems.flatMap(i => i.reservations || []).map(r => new Date(r.expiresAt).getTime());
    if (oldestRes.length === 0) return 0;
    const minExpires = Math.min(...oldestRes);
    return Math.max(0, Math.floor((minExpires - Date.now()) / 1000));
  };

  const [timeLeft, setTimeLeft] = useState(0);

  useEffect(() => {
    if (!cart?.items) return;
    const initialTime = calculateTimeLeft(cart.items);
    setTimeLeft(initialTime);

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [cart]);

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Price calculations
  const resolveCatalogPrice = (sku) => {
    if (sku.includes('SOFA')) return { hourly: 15, daily: 99, monthly: 1499, deposit: 1000, name: 'Sofa Set' };
    if (sku.includes('CHAIR')) return { hourly: 5, daily: 39, monthly: 599, deposit: 400, name: 'Office Chair' };
    if (sku.includes('DSLR')) return { hourly: 30, daily: 199, monthly: 2999, deposit: 2500, name: 'DSLR Camera' };
    if (sku.includes('SPK')) return { hourly: 10, daily: 59, monthly: 899, deposit: 600, name: 'Speaker System' };
    return { hourly: 10, daily: 79, monthly: 999, deposit: 500, name: 'Equipment Item' };
  };

  const calculateItemPrice = (item) => {
    const start = new Date(item.startDate);
    const end = new Date(item.endDate);
    const diffMs = end - start;
    const totalHours = Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60)));
    const rates = resolveCatalogPrice(item.variantSku);

    let price = 0;
    const hourlyRate = rates.hourly;
    const dailyRate = rates.daily;
    const monthlyRate = rates.monthly;

    if (totalHours < 24) {
      price = totalHours * hourlyRate;
    } else if (totalHours < 720) {
      const days = Math.floor(totalHours / 24);
      const remHours = totalHours % 24;
      price += days * dailyRate;
      if (remHours > 0) price += remHours * hourlyRate;
    } else {
      const months = Math.floor(totalHours / 720);
      const remAfterMonths = totalHours % 720;
      const days = Math.floor(remAfterMonths / 24);
      const remHours = remAfterMonths % 24;
      price += months * monthlyRate;
      if (days > 0) price += days * dailyRate;
      if (remHours > 0) price += remHours * hourlyRate;
    }

    const finalPrice = price * item.quantity;
    const depositAmount = rates.deposit * item.quantity;

    return { price: finalPrice, depositAmount };
  };

  const totals = useMemo(() => {
    let rentalPrice = 0;
    let depositPrice = 0;
    if (cart?.items) {
      cart.items.forEach(item => {
        const calc = calculateItemPrice(item);
        rentalPrice += calc.price;
        depositPrice += calc.depositAmount;
      });
    }
    return { rentalPrice, depositPrice, total: rentalPrice + depositPrice };
  }, [cart]);

  // Add new address handler
  const handleCreateAddress = async (e) => {
    e.preventDefault();
    if (!newAddress.line1 || !newAddress.city || !newAddress.state || !newAddress.country || !newAddress.postalCode) {
      toast.error('Please fill in all required address fields');
      return;
    }
    try {
      const res = await axiosClient.post('/addresses', newAddress);
      toast.success('Address created successfully');
      setAddresses(prev => [...prev, res.data]);
      setSelectedAddressId(res.data.id);
      if (isBillingSame) setBillingAddressId(res.data.id);
      setShowNewAddressForm(false);
      setNewAddress({
        line1: '',
        line2: '',
        city: '',
        state: '',
        country: '',
        postalCode: '',
        addressType: 'SHIPPING',
        isDefault: false
      });
    } catch (err) {
      toast.error('Failed to create address');
    }
  };

  // Advance to Payment
  const handleProceedToPayment = () => {
    if (deliveryMethod === 'STANDARD' && !selectedAddressId) {
      toast.error('Please select a delivery address');
      return;
    }
    setStep('payment');
  };

  // Submit Order & Execute simulated checkout transaction
  const handleSubmitOrder = async () => {
    if (paymentMethod === 'CARD' && (!paymentForm.cardNumber || !paymentForm.cardName || !paymentForm.cardExpiry || !paymentForm.cardCvc)) {
      toast.error('Please complete all card payment fields');
      return;
    }

    try {
      setIsSubmitting(true);
      const payload = {
        deliveryMethod,
        shippingAddressId: deliveryMethod === 'STANDARD' ? selectedAddressId : undefined,
        billingAddressId: isBillingSame ? selectedAddressId : billingAddressId,
        paymentMethod,
        cardNumber: paymentForm.cardNumber,
        cardName: paymentForm.cardName,
        cardExpiry: paymentForm.cardExpiry,
        cardCvc: paymentForm.cardCvc
      };

      const res = await axiosClient.post('/cart/checkout', payload);
      setCreatedOrder(res.data);
      toast.success('Payment processed! Rental order created.');
      setStep('confirmation');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to complete checkout');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0b0f19] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  // Stepper helper
  const steps = [
    { id: 'address', name: 'Address Details' },
    { id: 'payment', name: 'Payment Method' },
    { id: 'confirmation', name: 'Order Placed' }
  ];

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900 font-sans selection:bg-indigo-100 selection:text-indigo-900">
      <Navbar />

      <main className="max-w-6xl mx-auto px-4 py-8 space-y-8">
        
        {/* Checkout Header & Stepper */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-neutral-250 pb-6">
          <div>
            <h1 className="text-3xl font-black tracking-tight font-display bg-gradient-to-r from-neutral-900 via-indigo-950 to-indigo-900 bg-clip-text text-transparent">
              SECURE CHECKOUT
            </h1>
            <p className="text-neutral-500 text-sm">Review your booking, supply shipping information, and verify lock security.</p>
          </div>
          
          {/* Stepper Visual */}
          <div className="flex items-center gap-2 text-xs font-semibold">
            {steps.map((s, idx) => {
              const isActive = step === s.id;
              const isCompleted = 
                (step === 'payment' && s.id === 'address') || 
                (step === 'confirmation');
              
              return (
                <React.Fragment key={s.id}>
                  <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full border transition-all ${
                    isActive 
                      ? 'bg-indigo-50 border-indigo-200 text-indigo-700 shadow-xs' 
                      : isCompleted
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        : 'bg-white border-neutral-200 text-neutral-400'
                  }`}>
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[10px] ${
                      isCompleted ? 'bg-emerald-500 text-white' : 'bg-neutral-100 text-neutral-500'
                    }`}>
                      {idx + 1}
                    </span>
                    <span>{s.name}</span>
                  </div>
                  {idx < steps.length - 1 && <ChevronRight className="w-4 h-4 text-neutral-300" />}
                </React.Fragment>
              );
            })}
          </div>
        </div>

        {/* Hold Reservation Timer Banner */}
        {step !== 'confirmation' && timeLeft > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-center justify-between text-amber-900 shadow-xs">
            <div className="flex items-center gap-3">
              <Clock className="w-5 h-5 text-amber-600 animate-pulse" />
              <div>
                <p className="text-sm font-bold">15-Minute Temporary Hold Active</p>
                <p className="text-xs text-amber-700">Your selected physical inventory items are reserved while you check out.</p>
              </div>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold tracking-wider text-amber-700 block">Expires In</span>
              <span className="text-2xl font-black font-mono tracking-tight text-amber-950">{formatTime(timeLeft)}</span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* LEFT COLUMN: Checkout Wizard Steps */}
          <div className="lg:col-span-8 space-y-6">
            
            {/* STEP 1: Address Details */}
            {step === 'address' && (
              <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-xs space-y-6">
                
                {/* Delivery Method Options */}
                <div>
                  <h2 className="text-lg font-bold mb-4 flex items-center gap-2 text-neutral-900">
                    <Truck className="w-5 h-5 text-indigo-600" />
                    1. Select Delivery Method
                  </h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <button
                      onClick={() => setDeliveryMethod('STANDARD')}
                      className={`flex items-center gap-4 p-4 rounded-xl border text-left transition-all ${
                        deliveryMethod === 'STANDARD'
                          ? 'bg-indigo-50/50 border-indigo-600 shadow-xs'
                          : 'bg-white border-neutral-200 hover:bg-neutral-50'
                      }`}
                    >
                      <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                        deliveryMethod === 'STANDARD' ? 'border-indigo-650' : 'border-neutral-300'
                      }`}>
                        {deliveryMethod === 'STANDARD' && <div className="w-2.5 h-2.5 rounded-full bg-indigo-600" />}
                      </div>
                      <div>
                        <p className="font-bold text-sm text-neutral-900">Standard Delivery</p>
                        <p className="text-xs text-neutral-500">Shipped directly to your doorstep.</p>
                      </div>
                      <span className="ml-auto font-bold text-xs text-emerald-650">FREE</span>
                    </button>

                    <button
                      onClick={() => setDeliveryMethod('PICKUP')}
                      className={`flex items-center gap-4 p-4 rounded-xl border text-left transition-all ${
                        deliveryMethod === 'PICKUP'
                          ? 'bg-indigo-50/50 border-indigo-600 shadow-xs'
                          : 'bg-white border-neutral-200 hover:bg-neutral-50'
                      }`}
                    >
                      <div className={`w-5 h-5 rounded-full border flex items-center justify-center ${
                        deliveryMethod === 'PICKUP' ? 'border-indigo-650' : 'border-neutral-300'
                      }`}>
                        {deliveryMethod === 'PICKUP' && <div className="w-2.5 h-2.5 rounded-full bg-indigo-600" />}
                      </div>
                      <div>
                        <p className="font-bold text-sm text-neutral-900">Pick up from Store</p>
                        <p className="text-xs text-neutral-500">Pick up physically at local branch.</p>
                      </div>
                      <span className="ml-auto font-bold text-xs text-emerald-655">FREE</span>
                    </button>
                  </div>
                </div>

                {/* Delivery Address Book List */}
                {deliveryMethod === 'STANDARD' && (
                  <div className="space-y-4 pt-4 border-t border-neutral-200">
                    <div className="flex items-center justify-between">
                      <h2 className="text-lg font-bold flex items-center gap-2 text-neutral-900">
                        <MapPin className="w-5 h-5 text-indigo-600" />
                        2. Select Delivery Address
                      </h2>
                      <button
                        onClick={() => setShowNewAddressForm(!showNewAddressForm)}
                        className="text-xs font-bold text-indigo-600 hover:text-indigo-750 flex items-center gap-1"
                      >
                        {showNewAddressForm ? 'Cancel Add' : '+ Add Address'}
                      </button>
                    </div>

                    {/* Inline New Address Form */}
                    {showNewAddressForm ? (
                      <form onSubmit={handleCreateAddress} className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 space-y-4">
                        <h3 className="text-xs font-black uppercase tracking-wider text-neutral-500">New Address Details</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <Input
                            label="Address Line 1"
                            value={newAddress.line1}
                            onChange={e => setNewAddress(prev => ({ ...prev, line1: e.target.value }))}
                            placeholder="Street address, P.O. box, company name"
                            required
                          />
                          <Input
                            label="Address Line 2 (Optional)"
                            value={newAddress.line2}
                            onChange={e => setNewAddress(prev => ({ ...prev, line2: e.target.value }))}
                            placeholder="Apartment, suite, unit, building"
                          />
                          <Input
                            label="City"
                            value={newAddress.city}
                            onChange={e => setNewAddress(prev => ({ ...prev, city: e.target.value }))}
                            placeholder="City"
                            required
                          />
                          <Input
                            label="State / Province"
                            value={newAddress.state}
                            onChange={e => setNewAddress(prev => ({ ...prev, state: e.target.value }))}
                            placeholder="State"
                            required
                          />
                          <Input
                            label="Country"
                            value={newAddress.country}
                            onChange={e => setNewAddress(prev => ({ ...prev, country: e.target.value }))}
                            placeholder="Country"
                            required
                          />
                          <Input
                            label="Postal Code / ZIP"
                            value={newAddress.postalCode}
                            onChange={e => setNewAddress(prev => ({ ...prev, postalCode: e.target.value }))}
                            placeholder="Postal code"
                            required
                          />
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                          <Button type="button" variant="ghost" onClick={() => setShowNewAddressForm(false)}>
                            Cancel
                          </Button>
                          <Button type="submit" variant="primary">
                            Save Address
                          </Button>
                        </div>
                      </form>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {addresses.length === 0 ? (
                          <div className="col-span-2 text-center py-6 bg-white rounded-xl border border-neutral-200">
                            <p className="text-neutral-500 text-sm mb-2">No addresses found in address book.</p>
                            <Button onClick={() => setShowNewAddressForm(true)} size="sm" variant="outline">
                              Add One Now
                            </Button>
                          </div>
                        ) : (
                          addresses.map(addr => (
                            <div
                              key={addr.id}
                              onClick={() => {
                                setSelectedAddressId(addr.id);
                                if (isBillingSame) setBillingAddressId(addr.id);
                              }}
                              className={`p-4 rounded-xl border cursor-pointer text-left transition-all relative ${
                                selectedAddressId === addr.id
                                  ? 'bg-indigo-50/30 border-indigo-650 shadow-sm'
                                  : 'bg-white border-neutral-250 hover:bg-neutral-50'
                              }`}
                            >
                              <div className="flex justify-between items-start mb-2">
                                <span className="text-[10px] font-black uppercase tracking-wider bg-neutral-100 text-neutral-600 px-2 py-0.5 rounded">
                                  {addr.addressType}
                                </span>
                                {addr.isDefault && (
                                  <span className="text-[10px] font-black uppercase tracking-wider bg-emerald-500/10 text-emerald-600 px-2 py-0.5 rounded border border-emerald-500/20">
                                    Default
                                  </span>
                                )}
                              </div>
                              <p className="text-sm font-bold text-neutral-850 truncate">{user?.name || 'Customer'}</p>
                              <p className="text-xs text-neutral-500 leading-relaxed mt-1">
                                {addr.line1}
                                {addr.line2 && `, ${addr.line2}`}
                                <br />
                                {addr.city}, {addr.state} {addr.postalCode}
                                <br />
                                {addr.country}
                              </p>
                              {selectedAddressId === addr.id && (
                                <div className="absolute bottom-3 right-3 w-5 h-5 rounded-full bg-indigo-600 flex items-center justify-center text-white">
                                  <CheckCircle className="w-4 h-4" />
                                </div>
                              )}
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Billing Address Toggle */}
                {deliveryMethod === 'STANDARD' && selectedAddressId && (
                  <div className="pt-4 border-t border-neutral-200 flex items-center gap-3">
                    <input
                      id="billingSameToggle"
                      type="checkbox"
                      checked={isBillingSame}
                      onChange={(e) => {
                        setIsBillingSame(e.target.checked);
                        if (e.target.checked) setBillingAddressId(selectedAddressId);
                      }}
                      className="w-4 h-4 rounded text-indigo-650 bg-white border-neutral-300 focus:ring-indigo-500"
                    />
                    <label htmlFor="billingSameToggle" className="text-xs font-semibold text-neutral-600 cursor-pointer">
                      Billing address is same as delivery address
                    </label>
                  </div>
                )}

                {/* Advance Action */}
                <div className="flex justify-end pt-4 border-t border-neutral-200">
                  <Button onClick={handleProceedToPayment} className="w-full md:w-auto" variant="primary">
                    Proceed to Payment <ChevronRight className="w-4 h-4 ml-1" />
                  </Button>
                </div>
              </div>
            )}

            {/* STEP 2: Payment Details */}
            {step === 'payment' && (
              <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-xs space-y-6">
                
                {/* Back to Address Option */}
                <button
                  onClick={() => setStep('address')}
                  className="text-xs font-bold text-neutral-500 hover:text-neutral-800 flex items-center gap-1"
                >
                  <ArrowLeft className="w-4 h-4" /> Back to Delivery Details
                </button>

                {/* Billing details review */}
                <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 flex flex-col md:flex-row justify-between gap-4">
                  <div>
                    <h3 className="text-[10px] font-black uppercase tracking-wider text-neutral-500 mb-1">Billing & Delivery</h3>
                    <p className="text-xs font-bold text-neutral-800">{user?.name || 'Customer'}</p>
                    <p className="text-[11px] text-neutral-500 leading-snug">
                      {deliveryMethod === 'STANDARD' ? 'Standard Delivery' : 'In-Store Pickup Collection'}
                    </p>
                  </div>
                  <button onClick={() => setStep('address')} className="text-xs font-semibold text-indigo-600 hover:text-indigo-850 self-start md:self-center">
                    Change Address
                  </button>
                </div>

                {/* Payment Fields */}
                <div className="space-y-4">
                  <h2 className="text-lg font-bold flex items-center gap-2 text-neutral-900">
                    <CreditCard className="w-5 h-5 text-indigo-600" />
                    Enter Payment Card Details
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <Input
                        label="Card Number"
                        value={paymentForm.cardNumber}
                        onChange={e => setPaymentForm(prev => ({ ...prev, cardNumber: e.target.value }))}
                        placeholder="XXXX XXXX XXXX XXXX"
                        required
                      />
                    </div>
                    <Input
                      label="Cardholder Name"
                      value={paymentForm.cardName}
                      onChange={e => setPaymentForm(prev => ({ ...prev, cardName: e.target.value }))}
                      placeholder="Name on card"
                      required
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <Input
                        label="Expiration Date"
                        value={paymentForm.cardExpiry}
                        onChange={e => setPaymentForm(prev => ({ ...prev, cardExpiry: e.target.value }))}
                        placeholder="MM/YY"
                        required
                      />
                      <Input
                        label="Security Code (CVC)"
                        value={paymentForm.cardCvc}
                        onChange={e => setPaymentForm(prev => ({ ...prev, cardCvc: e.target.value }))}
                        placeholder="123"
                        required
                      />
                    </div>
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <input
                      id="saveCardToggle"
                      type="checkbox"
                      checked={paymentForm.saveCard}
                      onChange={e => setPaymentForm(prev => ({ ...prev, saveCard: e.target.checked }))}
                      className="w-4 h-4 rounded text-indigo-600 bg-white border-neutral-300 focus:ring-indigo-500"
                    />
                    <label htmlFor="saveCardToggle" className="text-xs font-semibold text-neutral-600 cursor-pointer">
                      Save my payment details for future transactions
                    </label>
                  </div>
                </div>

                {/* Checkout Submit Actions */}
                <div className="flex justify-end pt-4 border-t border-neutral-200">
                  <Button 
                    onClick={handleSubmitOrder} 
                    className="w-full md:w-auto" 
                    variant="primary"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <span className="flex items-center gap-2">
                        <Spinner size="sm" /> Processing Payment...
                      </span>
                    ) : (
                      <>Pay Now (₹{totals.total.toLocaleString('en-IN')})</>
                    )}
                  </Button>
                </div>
              </div>
            )}

            {/* STEP 3: Order Confirmation */}
            {step === 'confirmation' && createdOrder && (
              <div className="bg-white border border-neutral-200 rounded-2xl p-6 shadow-xs space-y-6">
                
                {/* Print Banner & Title */}
                <div className="flex items-center justify-between border-b border-neutral-200 pb-4">
                  <div>
                    <h2 className="text-2xl font-black text-emerald-600 flex items-center gap-2">
                      <CheckCircle className="w-7 h-7 text-emerald-500" />
                      Thank you for your order
                    </h2>
                    <p className="text-sm font-bold text-neutral-550 mt-1">
                      Order Reference: {createdOrder.orderNumber}
                    </p>
                  </div>
                  <Button onClick={() => window.print()} variant="outline" size="sm">
                    <Printer className="w-4 h-4 mr-1.5" /> Print Invoice
                  </Button>
                </div>

                {/* Banner message */}
                <div className="bg-emerald-50 border border-emerald-250 text-emerald-800 p-4 rounded-xl text-center font-bold text-sm shadow-xs">
                  Your Payment has been processed. Equipment hold is converted to active order rental.
                </div>

                {/* Billing Summary Box */}
                <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 space-y-2">
                  <span className="text-[10px] font-black uppercase tracking-wider text-neutral-500 block">Delivery Address details</span>
                  <p className="text-sm font-bold text-neutral-800">{user?.name || 'Customer'}</p>
                  <p className="text-xs text-neutral-500">
                    {deliveryMethod === 'STANDARD' ? 'Standard Courier Dispatch' : 'In-Store Physical Collection pickup'}
                  </p>
                </div>

                {/* Return Instructions Alert */}
                <div className="bg-blue-50 border border-blue-200 text-blue-800 p-4 rounded-xl text-xs space-y-1">
                  <p className="font-bold">Important Rental Terms & Conditions</p>
                  <ul className="list-disc list-inside space-y-0.5 opacity-90">
                    <li>Please return items on time to ensure you receive your security deposit refund.</li>
                    <li>Late returns will accumulate late penalty fees computed hourly or daily.</li>
                    <li>Items are subject to physical inspection upon store return check-in.</li>
                  </ul>
                </div>

                <div className="flex justify-end gap-3 pt-4 border-t border-neutral-200">
                  <Button onClick={() => navigate('/products')} variant="primary">
                    Continue Shopping
                  </Button>
                </div>
              </div>
            )}

          </div>

          {/* RIGHT COLUMN: Sidebar Order Summary */}
          <div className="lg:col-span-4 space-y-6">
            <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-xs space-y-6 sticky top-4">
              <h2 className="text-md font-bold flex items-center gap-2 border-b border-neutral-200 pb-3 text-neutral-900">
                <ShoppingBag className="w-4 h-4 text-indigo-600" />
                Order Summary
              </h2>

              {/* Items List */}
              <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
                {cart?.items && cart.items.length > 0 ? (
                  cart.items.map(item => {
                    const priceDetails = calculateItemPrice(item);
                    return (
                      <div key={item.id} className="flex gap-3 text-xs">
                        <div className="w-12 h-12 bg-neutral-50 border border-neutral-200 rounded-lg flex items-center justify-center overflow-hidden flex-shrink-0">
                          {item.imageUrl ? (
                            <img src={item.imageUrl} alt={item.productName} className="w-full h-full object-cover" />
                          ) : (
                            <ShoppingBag className="w-5 h-5 text-neutral-450" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="font-bold text-neutral-800 truncate">{item.productName}</h4>
                          <p className="text-[10px] text-neutral-450 mt-0.5">Qty x{item.quantity}</p>
                          <p className="text-[10px] text-indigo-600 mt-0.5 truncate">
                            {new Date(item.startDate).toLocaleDateString()} - {new Date(item.endDate).toLocaleDateString()}
                          </p>
                        </div>
                        <div className="text-right font-semibold text-neutral-700">
                          ₹{priceDetails.price}
                        </div>
                      </div>
                    );
                  })
                ) : createdOrder ? (
                  <div className="text-neutral-500 text-xs py-4 text-center">
                    Order contains {createdOrder.subtotalAmount ? 'items' : 'no items'}
                  </div>
                ) : (
                  <div className="text-neutral-500 text-xs py-4 text-center">
                    No items in cart
                  </div>
                )}
              </div>

              {/* Totals Table */}
              <div className="border-t border-neutral-200 pt-4 space-y-2 text-xs">
                <div className="flex justify-between text-neutral-500">
                  <span>Rental Subtotal</span>
                  <span className="font-semibold text-neutral-750">₹{totals.rentalPrice.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-neutral-500">
                  <span>Security Deposit (Refundable)</span>
                  <span className="font-semibold text-neutral-750">₹{totals.depositPrice.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-neutral-500">
                  <span>Delivery Charges</span>
                  <span className="font-semibold text-emerald-650">FREE</span>
                </div>
                <div className="flex justify-between text-sm font-bold border-t border-neutral-200 pt-3 text-neutral-900">
                  <span>Total Amount</span>
                  <span className="text-indigo-650">₹{totals.total.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

      </main>
    </div>
  );
}
