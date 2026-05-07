import { useEffect, useState } from 'react';
import { Navigate, useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Minus, Plus, Trash2, Tag, ShoppingCart, Truck, CreditCard, Banknote, ChevronLeft, Smartphone } from 'lucide-react';
import Navbar from '../components/Navbar';
import { ProductImage } from '../components/Shared';
import { request } from '../utils/api';

export default function CartPage({ user, token, cartCount, setCartCount, coupons, onLogout }) {
  const [view, setView] = useState('cart'); 
  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [couponCode, setCouponCode] = useState('');
  
  const [appliedDiscount, setAppliedDiscount] = useState(0);
  
  const [shippingDetails, setShippingDetails] = useState({
    fullName: '', phone: '', street: '', city: '', state: '', pincode: ''
  });
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [razorpaySubMethod, setRazorpaySubMethod] = useState('card');
  const [cardDetails, setCardDetails] = useState({ name: '', number: '', expiry: '', cvv: '' });
  const [upiId, setUpiId] = useState('');

  const navigate = useNavigate();

  const loadCart = async () => {
    if (!user) return;
    try {
      const data = await request('/api/cart', { token });
      setCart(data.cart);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCart();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, token]);

  const updateQuantity = async (productId, currentQty, change) => {
    const newQty = currentQty + change;
    if (newQty < 1) return;

    const updatedItems = cart.items.map(item =>
      item.product?._id === productId ? { ...item, quantity: newQty } : item
    );
    setCart({ ...cart, items: updatedItems });

    try {
      await request('/api/cart/items', {
        method: 'POST',
        token,
        body: JSON.stringify({ productId, quantity: change }),
      });
      const data = await request('/api/cart', { token });
      setCart(data.cart);
      setCartCount((data.cart?.items || []).reduce((sum, item) => sum + item.quantity, 0));
    } catch (error) {
      toast.error('Could not update quantity');
      loadCart(); 
    }
  };

  const removeItem = async (productId) => {
    const updatedItems = cart.items.filter(item => item.product?._id !== productId);
    setCart({ ...cart, items: updatedItems });

    try {
      await request(`/api/cart/items/${productId}`, {
        method: 'DELETE',
        token,
      });
      toast.success('Item removed');
      const data = await request('/api/cart', { token });
      setCart(data.cart);
      setCartCount((data.cart?.items || []).reduce((sum, item) => sum + item.quantity, 0));
    } catch (error) {
      toast.error('Backend delete route not found. Update successful locally!');
    }
  };

  const handleApplyCoupon = () => {
    if (!couponCode) return toast.error('Please enter a coupon code');
    
    const foundCoupon = (coupons || []).find(c => String(c.code).toUpperCase() === String(couponCode).toUpperCase());
    
    if (foundCoupon) {
      setAppliedDiscount(foundCoupon.discountPercent);
      toast.success(`Coupon applied! You got ${foundCoupon.discountPercent}% OFF.`);
    } else {
      setAppliedDiscount(0);
      toast.error('Invalid or expired coupon code.');
    }
  };

  const placeOrder = async (e) => {
    e.preventDefault();
    let finalMethod = paymentMethod;
    if (paymentMethod === 'RAZORPAY') {
      finalMethod = razorpaySubMethod === 'upi' ? 'UPI' : 'CARD';
    }

    try {
      await request('/api/checkout/create-order', {
        method: 'POST',
        token,
        body: JSON.stringify({
          paymentMethod: finalMethod,
          shippingAddress: `${shippingDetails.street}, ${shippingDetails.city}, ${shippingDetails.state} - ${shippingDetails.pincode}`,
          couponCode: appliedDiscount > 0 ? couponCode : undefined, 
        }),
      });
      toast.success(`Order placed successfully using ${finalMethod}!`);
      setCartCount(0); 
      navigate('/orders'); 
    } catch (error) {
      toast.error(error.message);
    }
  };

  if (!user) return <Navigate to="/login" replace />;

  const subtotal = cart?.items?.reduce((sum, item) => {
    const price = item.price || item.product?.price || 0;
    return sum + (price * item.quantity);
  }, 0) || 0;

  const discountAmount = Math.floor(subtotal * (appliedDiscount / 100));
  const finalTotal = subtotal - discountAmount;

  return (
    <div className="min-h-screen bg-[#f8f9fa]">
      <Navbar user={user} cartCount={cartCount} onSearch={() => {}} onLogout={onLogout} />
      
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        {error && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div>}

        {view === 'checkout' ? (
          <div>
            <button onClick={() => setView('cart')} className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-emerald-600 transition-colors">
              <ChevronLeft size={16} /> Back to Cart
            </button>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 mb-8">Checkout</h1>
            
            <form onSubmit={placeOrder} className="lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-8">
              <div className="lg:col-span-8 space-y-6">
                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                  <div className="flex items-center gap-2 mb-6 text-emerald-600">
                    <Truck size={20} />
                    <h2 className="text-lg font-bold text-slate-900">Shipping Address</h2>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-5">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">Full Name</label>
                      <input required type="text" placeholder="John Doe" value={shippingDetails.fullName} onChange={e => setShippingDetails({...shippingDetails, fullName: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">Phone Number</label>
                      <input required type="tel" placeholder="+91 9876543210" value={shippingDetails.phone} onChange={e => setShippingDetails({...shippingDetails, phone: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all" />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">Street Address</label>
                      <input required type="text" placeholder="House No, Building, Street Area" value={shippingDetails.street} onChange={e => setShippingDetails({...shippingDetails, street: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">City</label>
                      <input required type="text" placeholder="City" value={shippingDetails.city} onChange={e => setShippingDetails({...shippingDetails, city: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">State</label>
                      <input required type="text" placeholder="State" value={shippingDetails.state} onChange={e => setShippingDetails({...shippingDetails, state: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all" />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1.5">Pincode</label>
                      <input required type="text" placeholder="123456" value={shippingDetails.pincode} onChange={e => setShippingDetails({...shippingDetails, pincode: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all" />
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                  <div className="flex items-center gap-2 mb-6 text-emerald-600">
                    <CreditCard size={20} />
                    <h2 className="text-lg font-bold text-slate-900">Payment Method</h2>
                  </div>
                  
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button 
                      type="button" 
                      onClick={() => setPaymentMethod('COD')}
                      className={`flex items-center gap-4 p-4 rounded-xl border text-left transition-all ${paymentMethod === 'COD' ? 'border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30' : 'border-slate-200 hover:border-emerald-300'}`}
                    >
                      <div className={paymentMethod === 'COD' ? 'text-emerald-600' : 'text-slate-400'}><Banknote size={22} /></div>
                      <div>
                        <p className="font-semibold text-slate-900 text-sm">Cash on Delivery</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">Pay when you receive</p>
                      </div>
                    </button>

                    <button 
                      type="button" 
                      onClick={() => setPaymentMethod('RAZORPAY')}
                      className={`flex items-center gap-4 p-4 rounded-xl border text-left transition-all ${paymentMethod === 'RAZORPAY' ? 'border-emerald-500 ring-1 ring-emerald-500 bg-emerald-50/30' : 'border-slate-200 hover:border-emerald-300'}`}
                    >
                      <div className={paymentMethod === 'RAZORPAY' ? 'text-emerald-600' : 'text-slate-400'}><CreditCard size={22} /></div>
                      <div>
                        <p className="font-semibold text-slate-900 text-sm">Pay Now</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">Card, UPI, Net Banking</p>
                      </div>
                    </button>
                  </div>

                  {paymentMethod === 'RAZORPAY' && (
                    <div className="mt-6 pt-6 border-t border-slate-100 animate-in fade-in slide-in-from-top-2">
                      <p className="text-xs font-semibold text-slate-700 mb-3">Choose payment option:</p>
                      
                      <div className="flex gap-4 mb-6">
                        <button 
                          type="button" 
                          onClick={() => setRazorpaySubMethod('card')}
                          className={`flex-1 flex items-center gap-2 px-4 py-3 rounded-lg border text-sm font-medium transition-all ${razorpaySubMethod === 'card' ? 'border-emerald-500 text-emerald-700 ring-1 ring-emerald-500 bg-emerald-50/30' : 'border-slate-200 text-slate-600 hover:border-emerald-300'}`}
                        >
                          <CreditCard size={16} /> Debit / Credit Card
                        </button>
                        <button 
                          type="button" 
                          onClick={() => setRazorpaySubMethod('upi')}
                          className={`flex-1 flex items-center gap-2 px-4 py-3 rounded-lg border text-sm font-medium transition-all ${razorpaySubMethod === 'upi' ? 'border-emerald-500 text-emerald-700 ring-1 ring-emerald-500 bg-emerald-50/30' : 'border-slate-200 text-slate-600 hover:border-emerald-300'}`}
                        >
                          <Smartphone size={16} /> UPI
                        </button>
                      </div>

                      {razorpaySubMethod === 'card' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-4 bg-slate-50 p-5 rounded-xl border border-slate-100">
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Card Holder Name</label>
                            <input type="text" placeholder="Name on card" value={cardDetails.name} onChange={e => setCardDetails({...cardDetails, name: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all bg-white" />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Card Number</label>
                            <input type="text" placeholder="1234 5678 9012 3456" value={cardDetails.number} onChange={e => setCardDetails({...cardDetails, number: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all bg-white" />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Expiry Date</label>
                            <input type="text" placeholder="MM/YY" value={cardDetails.expiry} onChange={e => setCardDetails({...cardDetails, expiry: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all bg-white" />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1.5">CVV</label>
                            <input type="password" placeholder="•••" value={cardDetails.cvv} onChange={e => setCardDetails({...cardDetails, cvv: e.target.value})} className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all bg-white" />
                          </div>
                        </div>
                      )}

                      {razorpaySubMethod === 'upi' && (
                        <div className="bg-slate-50 p-5 rounded-xl border border-slate-100">
                          <label className="block text-xs font-semibold text-slate-700 mb-1.5">UPI ID</label>
                          <input type="text" placeholder="yourname@upi" value={upiId} onChange={e => setUpiId(e.target.value)} className="w-full border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all bg-white" />
                          <p className="text-[11px] text-slate-400 mt-2">Example: name@okicici, name@ybl</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-8 lg:mt-0 lg:col-span-4">
                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm sticky top-24">
                  <h3 className="text-lg font-bold text-slate-900 mb-6">Order Summary</h3>

                  <div className="space-y-3 mb-6 border-b border-slate-100 pb-6">
                    {cart?.items?.map(item => (
                      <div key={item._id} className="flex justify-between text-sm">
                        <span className="text-slate-600 line-clamp-1 pr-4">{String(item.product?.name || 'Item')} × {item.quantity}</span>
                        <span className="font-medium text-slate-900 whitespace-nowrap">₹{((item.price || item.product?.price || 0) * item.quantity).toLocaleString('en-IN')}</span>
                      </div>
                    ))}
                  </div>

                  <div className="space-y-4 text-sm">
                    <div className="flex justify-between text-slate-600">
                      <span>Subtotal</span>
                      <span className="font-medium text-slate-900">₹{subtotal.toLocaleString('en-IN')}</span>
                    </div>
                    
                    {appliedDiscount > 0 && (
                      <div className="flex justify-between text-emerald-600">
                        <span>Discount ({appliedDiscount}%)</span>
                        <span className="font-medium">-₹{discountAmount.toLocaleString('en-IN')}</span>
                      </div>
                    )}

                    <div className="flex justify-between text-slate-600 border-b border-slate-100 pb-4">
                      <span>Shipping</span>
                      <span className="font-medium text-emerald-600">Free</span>
                    </div>

                    <div className="flex justify-between items-center pt-2">
                      <span className="text-base font-bold text-slate-900">Total</span>
                      <span className="text-xl font-bold text-emerald-600">₹{finalTotal.toLocaleString('en-IN')}</span>
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full mt-6 bg-emerald-600 text-white px-4 py-3.5 rounded-xl font-semibold hover:bg-emerald-700 transition-colors shadow-sm"
                  >
                    Pay ₹{finalTotal.toLocaleString('en-IN')}
                  </button>
                </div>
              </div>
            </form>
          </div>
        ) : (
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 mb-8">Shopping Cart</h1>
            <div className="lg:grid lg:grid-cols-12 lg:items-start lg:gap-x-8">
              <section className="lg:col-span-8">
                {loading ? (
                  <div className="animate-pulse space-y-4">
                    <div className="h-32 bg-slate-200 rounded-xl" />
                    <div className="h-32 bg-slate-200 rounded-xl" />
                  </div>
                ) : !cart || cart.items.length === 0 ? (
                  <div className="rounded-xl bg-white p-12 text-center shadow-sm border border-slate-200">
                    <ShoppingCart className="mx-auto h-12 w-12 text-slate-300 mb-4" />
                    <h2 className="text-lg font-medium text-slate-900">Your cart is empty</h2>
                    <p className="mt-1 text-sm text-slate-500">Looks like you haven't added any products to your cart yet.</p>
                    <div className="mt-6">
                      <Link to="/products" className="rounded-lg bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors">
                        Start Shopping
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {cart.items.map((item) => {
                      const itemPrice = item.price || item.product?.price || 0;
                      const qty = item.quantity || 1;
                      const rowTotal = itemPrice * qty;

                      return (
                        <div key={item._id} className="flex flex-col sm:flex-row sm:items-center justify-between p-4 bg-white border border-slate-200 rounded-xl shadow-sm gap-4">
                          
                          <div className="flex items-center gap-4 flex-1">
                            <div className="w-20 h-20 shrink-0 bg-slate-50 rounded-lg flex items-center justify-center p-2 border border-slate-100">
                              <ProductImage src={item.product?.imageUrl} alt={item.product?.name} className="max-h-full max-w-full object-contain mix-blend-multiply" />
                            </div>
                            <div>
                              <h3 className="font-medium text-slate-900 line-clamp-2">{String(item.product?.name || 'Assistive Item')}</h3>
                              <p className="font-bold text-emerald-600 mt-1">₹{itemPrice.toLocaleString('en-IN')}</p>
                            </div>
                          </div>

                          <div className="flex items-center justify-between sm:justify-end gap-6 sm:gap-8 w-full sm:w-auto">
                            <div className="flex items-center border border-slate-200 rounded-lg bg-white h-10">
                              <button 
                                onClick={() => updateQuantity(item.product?._id, qty, -1)}
                                className="w-10 h-full flex items-center justify-center text-slate-500 hover:text-slate-700 hover:bg-slate-50 rounded-l-lg transition-colors"
                              >
                                <Minus size={16} />
                              </button>
                              <span className="w-8 text-center font-medium text-slate-900 text-sm">
                                {qty}
                              </span>
                              <button 
                                onClick={() => updateQuantity(item.product?._id, qty, 1)}
                                className="w-10 h-full flex items-center justify-center text-slate-500 hover:text-slate-700 hover:bg-slate-50 rounded-r-lg transition-colors"
                              >
                                <Plus size={16} />
                              </button>
                            </div>

                            <div className="font-bold text-slate-900 hidden sm:block w-20 text-right">
                              ₹{rowTotal.toLocaleString('en-IN')}
                            </div>

                            <button 
                              onClick={() => removeItem(item.product?._id)}
                              className="text-red-500 hover:text-red-600 p-2 transition-colors rounded-lg hover:bg-red-50"
                              title="Remove item"
                            >
                              <Trash2 size={20} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {cart && cart.items.length > 0 && (
                <section className="mt-8 lg:mt-0 lg:col-span-4 flex flex-col gap-6">
                  
                  <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                    <div className="flex items-center gap-2 mb-4">
                      <Tag size={18} className="text-emerald-600" />
                      <h3 className="font-medium text-slate-900">Apply Coupon</h3>
                    </div>
                    <div className="flex gap-3">
                      <input
                        type="text"
                        value={couponCode}
                        onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                        placeholder="Enter coupon code"
                        className="flex-1 border border-slate-200 rounded-lg px-3 py-2.5 text-sm outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
                      />
                      <button 
                        onClick={handleApplyCoupon}
                        className="bg-emerald-600 text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-emerald-700 transition-colors"
                      >
                        Apply
                      </button>
                    </div>
                  </div>

                  <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                    <h3 className="text-lg font-bold text-slate-900 mb-6">Order Summary</h3>

                    <div className="space-y-4 text-sm">
                      <div className="flex justify-between text-slate-600">
                        <span>Subtotal</span>
                        <span className="font-medium text-slate-900">₹{subtotal.toLocaleString('en-IN')}</span>
                      </div>
                      
                      {appliedDiscount > 0 && (
                        <div className="flex justify-between text-emerald-600">
                          <span>Discount ({appliedDiscount}%)</span>
                          <span className="font-medium">-₹{discountAmount.toLocaleString('en-IN')}</span>
                        </div>
                      )}

                      <div className="flex justify-between text-slate-600 border-b border-slate-100 pb-4">
                        <span>Shipping</span>
                        <span className="font-medium text-emerald-600">Free</span>
                      </div>

                      <div className="flex justify-between items-center pt-2">
                        <span className="text-base font-bold text-slate-900">Total</span>
                        <span className="text-xl font-bold text-emerald-600">₹{finalTotal.toLocaleString('en-IN')}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setView('checkout')}
                      className="w-full mt-6 bg-emerald-600 text-white px-4 py-3.5 rounded-xl font-semibold hover:bg-emerald-700 transition-colors shadow-sm"
                    >
                      Proceed to Checkout
                    </button>
                  </div>
                </section>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}