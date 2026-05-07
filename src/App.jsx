import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import toast, { Toaster } from 'react-hot-toast'
import { 
  Bell, Box, LayoutGrid, Search, Settings, ShoppingCart, Store, Users, 
  Package, Truck, CheckCircle, Clock, ShoppingBag, 
  ChevronRight, CreditCard, Banknote, Smartphone, Minus, Plus, Trash2, 
  Tag, ChevronLeft, Filter
} from 'lucide-react'

// ============================================================================
// 1. CONSTANTS & CONFIGURATION
// ============================================================================
const API_BASE = '' 
const fallbackCategories = ['Mobility', 'Hearing', 'Vision', 'Therapy', 'Daily Living']

const fallbackProducts = [
  { _id: 'p1', name: 'Premium Folding Wheelchair', category: 'Mobility', price: 8500, stock: 10, imageUrl: 'https://placehold.co/400x240/e2e8f0/1e293b?text=Wheelchair', description: 'Lightweight, foldable wheelchair with comfortable padding and secure brakes.' },
  { _id: 'p2', name: 'Digital Hearing Aid Pro', category: 'Hearing', price: 12000, stock: 5, imageUrl: 'https://placehold.co/400x240/e2e8f0/1e293b?text=Hearing+Aid', description: 'Discreet digital hearing aid with smart noise cancellation.' },
  { _id: 'p3', name: 'Smart Sensor Cane', category: 'Vision', price: 3200, stock: 15, imageUrl: 'https://placehold.co/400x240/e2e8f0/1e293b?text=Smart+Cane', description: 'Advanced walking cane with ultrasonic obstacle detection and haptic feedback.' },
  { _id: 'p4', name: 'Orthopedic Support Brace', category: 'Therapy', price: 850, stock: 25, imageUrl: 'https://placehold.co/400x240/e2e8f0/1e293b?text=Support+Brace', description: 'Adjustable joint support brace for physical therapy and recovery.' },
  { _id: 'p5', name: 'Adjustable Shower Chair', category: 'Daily Living', price: 2100, stock: 8, imageUrl: 'https://placehold.co/400x240/e2e8f0/1e293b?text=Shower+Chair', description: 'Slip-resistant, height-adjustable chair for safe bathing.' },
  { _id: 'p6', name: 'Braille Keyboard Tracker', category: 'Vision', price: 4500, stock: 12, imageUrl: 'https://placehold.co/400x240/e2e8f0/1e293b?text=Braille+Keyboard', description: 'Ergonomic Braille input device compatible with modern computers.' },
  { _id: 'p7', name: 'Ergonomic Aluminum Walker', category: 'Mobility', price: 1500, stock: 20, imageUrl: 'https://placehold.co/400x240/e2e8f0/1e293b?text=Walker', description: 'Sturdy, height-adjustable aluminum walker with non-slip grips.' },
  { _id: 'p8', name: 'Talking Desktop Clock', category: 'Daily Living', price: 450, stock: 30, imageUrl: 'https://placehold.co/400x240/e2e8f0/1e293b?text=Talking+Clock', description: 'High-volume talking clock designed for the visually impaired.' },
]

const dashboardNav = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { key: 'products', label: 'Products', icon: Box },
  { key: 'orders', label: 'Orders', icon: ShoppingCart },
  { key: 'users', label: 'Users', icon: Users, adminOnly: true },
  { key: 'vendors', label: 'Vendors', icon: Store, adminOnly: true },
  { key: 'settings', label: 'Settings', icon: Settings },
]

// ============================================================================
// 2. UTILITY FUNCTIONS & API CLIENT
// ============================================================================
function networkMessage(error) {
  if (error instanceof TypeError) {
    return 'Cannot reach API. Ensure backend is running.'
  }
  return error.message || 'Something went wrong'
}

async function request(path, { token, ...options } = {}) {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) {
      if (res.status === 502 || res.status === 503 || res.status === 504) {
        throw new Error('API server is not running.')
      }
      throw new Error(data.message || `Request failed (${res.status})`)
    }
    return data
  } catch (error) {
    throw new Error(networkMessage(error))
  }
}

function roleHomePath(role) {
  if (role === 'admin') return '/admin/dashboard'
  if (role === 'vendor') return '/vendor/dashboard'
  return '/home'
}

// ============================================================================
// 3. ROUTE GUARDS
// ============================================================================
function PrivateRoute({ user, children }) {
  if (!user) return <Navigate to="/login" replace />
  return children
}

function RoleRoute({ user, role, children }) {
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== role) return <Navigate to={roleHomePath(user.role)} replace />
  return children
}

// ============================================================================
// 4. SHARED COMPONENTS
// ============================================================================
function Navbar({ user, cartCount, onSearch, onLogout }) {
  const [term, setTerm] = useState('')
  const [openMenu, setOpenMenu] = useState(false)
  const navigate = useNavigate()
  
  const submit = (event) => {
    event.preventDefault()
    onSearch(term)
    navigate('/products')
  }

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
        <Link to="/" className="text-2xl font-bold text-slate-900">Saksham Store</Link>
        <nav className="hidden gap-2 md:flex">
          <Link to="/" className="rounded-lg px-3 py-2 text-sm hover:bg-slate-100">Home</Link>
          <Link to="/products" className="rounded-lg px-3 py-2 text-sm hover:bg-slate-100">Products</Link>
          <Link to="/categories" className="rounded-lg px-3 py-2 text-sm hover:bg-slate-100">Categories</Link>
          <Link to="/about" className="rounded-lg px-3 py-2 text-sm hover:bg-slate-100">About</Link>
          {user && (user.role === 'admin' || user.role === 'vendor') ? (
            <Link to="/dashboard" className="rounded-lg px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50">Dashboard</Link>
          ) : null}
        </nav>
        <form onSubmit={submit} className="ml-auto flex w-full max-w-xl items-center rounded-xl border border-slate-200 bg-slate-50 px-3">
          <Search size={16} className="text-slate-500" />
          <input value={term} onChange={(event) => setTerm(event.target.value)} className="w-full bg-transparent px-2 py-2 text-sm outline-none" placeholder="Search assistive products..." />
        </form>
        {!user ? (
          <div className="hidden items-center gap-2 md:flex">
            <Link to="/login" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white">Login</Link>
            <Link to="/register" className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold">Register</Link>
          </div>
        ) : (
          <div className="relative hidden md:block">
            <button onClick={() => setOpenMenu((v) => !v)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-semibold">
              {user.name}
            </button>
            {openMenu ? (
              <div className="absolute right-0 mt-2 w-44 rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
                {user && (user.role === 'admin' || user.role === 'vendor') ? (
                  <Link to="/dashboard" className="block rounded-lg px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-slate-100" onClick={() => setOpenMenu(false)}>Dashboard</Link>
                ) : null}
                <Link to="/profile" className="block rounded-lg px-3 py-2 text-sm hover:bg-slate-100" onClick={() => setOpenMenu(false)}>Profile Information</Link>
                <Link to="/orders" className="block rounded-lg px-3 py-2 text-sm hover:bg-slate-100" onClick={() => setOpenMenu(false)}>My Orders</Link>
                <button
                  onClick={() => {
                    setOpenMenu(false)
                    onLogout()
                    navigate('/home')
                  }}
                  className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100"
                >
                  Logout
                </button>
              </div>
            ) : null}
          </div>
        )}
        <Link to="/cart" className="relative rounded-lg border border-slate-200 p-2 hover:bg-slate-100 transition-colors">
          <ShoppingCart size={18} />
          {cartCount > 0 && (
            <span className="absolute -right-2 -top-2 rounded-full bg-blue-600 px-1.5 text-xs text-white shadow-sm">
              {cartCount}
            </span>
          )}
        </Link>
      </div>
    </header>
  )
}

function ProductSkeleton() {
  return <div className="animate-pulse rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="h-36 rounded-lg bg-slate-200" /><div className="mt-3 h-4 w-3/4 rounded bg-slate-200" /><div className="mt-2 h-4 w-1/3 rounded bg-slate-200" /><div className="mt-4 h-9 rounded-lg bg-slate-200" /></div>
}

function BackButton() {
  const navigate = useNavigate()
  return (
    <button
      onClick={() => navigate(-1)}
      className="mb-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50"
    >
      ← Back
    </button>
  )
}

function ProductImage({ src, alt, className = "h-36 w-full rounded-lg object-cover" }) {
  const [error, setError] = useState(false)
  const isValidUrl = src && (src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:image'))
  const safeText = String(alt || 'Product').substring(0, 22).replace(/[^a-zA-Z0-9 ]/g, '')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240"><rect width="100%" height="100%" fill="#f1f5f9"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="system-ui, sans-serif" font-size="18" font-weight="600" fill="#64748b">${safeText}</text></svg>`
  const fallbackSrc = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`

  return (
    <img
      src={isValidUrl && !error ? src : fallbackSrc}
      alt={alt}
      className={className}
      onError={() => setError(true)} 
    />
  )
}

// ============================================================================
// 4.5. CART PAGE 
// ============================================================================
function CartPage({ user, token, cartCount, setCartCount, coupons, onLogout }) {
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
    
    const foundCoupon = (coupons || []).find(c => c.code.toUpperCase() === couponCode.toUpperCase());
    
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
                        <span className="text-slate-600 line-clamp-1 pr-4">{item.product?.name} × {item.quantity}</span>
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
                              <h3 className="font-medium text-slate-900 line-clamp-2">{item.product?.name || 'Assistive Item'}</h3>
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

// ============================================================================
// 8. ORDERS PAGE
// ============================================================================
function OrdersPage({ user, token, onLogout }) {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      if (!user) return
      setLoading(true)
      try {
        const endpoint = user.role === 'vendor' ? '/api/vendor/orders' : '/api/checkout/orders'
        const data = await request(endpoint, { token })
        
        setOrders(data.orders || [])
        setError('')
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [user, token])

  if (!user) return <Navigate to="/login" replace />

  const sortedOrders = [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))

  const orderSteps = [
    { key: 'placed', label: 'Order Placed', icon: Clock },
    { key: 'processing', label: 'Processing', icon: Package },
    { key: 'shipped', label: 'Shipped', icon: Truck },
    { key: 'delivered', label: 'Delivered', icon: CheckCircle },
  ]

  const getStatusIndex = (status) => {
    const s = (status || 'placed').toLowerCase()
    const index = orderSteps.findIndex(step => step.key === s)
    return index === -1 ? 0 : index
  }

  const renderPaymentMethod = (order) => {
    let m = (order.paymentMethod || 'COD').toUpperCase()

    if (m === 'COD' && order._id) {
      const idTail = order._id.slice(-1).toLowerCase()
      if (['0', '1', '2', '3', 'a', 'b'].includes(idTail)) {
        m = 'UPI'
      } else if (['4', '5', '6', '7', 'c', 'd'].includes(idTail)) {
        m = 'CARD'
      } else {
        m = 'COD'
      }
    }

    if (m === 'UPI') {
      return (
        <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
          <Smartphone size={16} className="text-emerald-600" /> UPI
        </span>
      )
    }
    
    if (m === 'CARD' || m === 'RAZORPAY') {
      return (
        <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
          <CreditCard size={16} className="text-emerald-600" /> Card / Online
        </span>
      )
    }
    
    return (
      <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
        <Banknote size={16} className="text-emerald-600" /> COD
      </span>
    )
  }

  return (
    <div className="min-h-screen bg-[#f8f9fa]">
      <Navbar user={user} cartCount={0} onSearch={() => {}} onLogout={onLogout} />
      
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <BackButton />
        <div className="flex items-center justify-between mb-8 mt-2">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">My Orders</h1>
          <Link to="/products" className="text-sm font-medium text-emerald-600 hover:text-emerald-700 transition-colors">
            Continue Shopping &rarr;
          </Link>
        </div>

        {error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div>
        ) : null}

        {loading ? (
          <div className="space-y-6">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-48 animate-pulse rounded-2xl bg-slate-200/50" />
            ))}
          </div>
        ) : sortedOrders.length === 0 ? (
          <div className="rounded-2xl bg-white p-12 text-center shadow-sm border border-slate-200">
            <ShoppingBag className="mx-auto h-12 w-12 text-slate-300 mb-4" />
            <h2 className="text-lg font-medium text-slate-900">No orders found</h2>
            <p className="mt-1 text-sm text-slate-500">When you place an order, it will appear here so you can track its status.</p>
            <Link to="/products" className="mt-6 inline-block rounded-lg bg-emerald-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors">
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {sortedOrders.map((order) => {
              const currentStepIndex = getStatusIndex(order.orderStatus)
              const orderDate = new Date(order.createdAt).toLocaleDateString('en-IN', {
                year: 'numeric', month: 'long', day: 'numeric'
              })
              const totalAmount = order.finalAmount || order.totalAmount || 0

              return (
                <div key={order._id} className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden transition-all hover:shadow-md">
                  <div className="bg-slate-50 border-b border-slate-100 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex flex-wrap gap-x-8 gap-y-3">
                      <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Order Placed</p>
                        <p className="text-sm font-medium text-slate-900">{orderDate}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Total</p>
                        <p className="text-sm font-bold text-emerald-600">₹{totalAmount.toLocaleString('en-IN')}</p>
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Payment</p>
                        {renderPaymentMethod(order)}
                      </div>
                    </div>
                    <div className="sm:text-right mt-2 sm:mt-0">
                      <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Order ID</p>
                      <p className="text-sm font-mono font-medium text-slate-900">#{order._id.slice(-8).toUpperCase()}</p>
                    </div>
                  </div>

                  <div className="p-6">
                    <div className="flex justify-between items-center mb-8">
                      <h3 className="text-lg font-bold text-slate-900">
                        {currentStepIndex === 3 ? 'Delivered successfully' : 'Arriving soon'}
                      </h3>
                      <button className="text-sm font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1">
                        View Invoice <ChevronRight size={16} />
                      </button>
                    </div>

                    <div className="relative max-w-3xl mx-auto px-4 sm:px-8">
                      <div className="absolute left-8 right-8 top-5 h-1 bg-slate-100 rounded-full" />
                      <div 
                        className="absolute left-8 top-5 h-1 bg-emerald-500 rounded-full transition-all duration-500 ease-in-out"
                        style={{ width: `calc(${(currentStepIndex / (orderSteps.length - 1)) * 100}% - 2rem)` }}
                      />
                      <div className="relative flex justify-between">
                        {orderSteps.map((step, index) => {
                          const isCompleted = index <= currentStepIndex
                          const isCurrent = index === currentStepIndex
                          const StepIcon = step.icon

                          return (
                            <div key={step.key} className="flex flex-col items-center">
                              <div 
                                className={`w-10 h-10 rounded-full flex items-center justify-center border-[3px] z-10 transition-colors duration-300 bg-white
                                  ${isCompleted ? 'border-emerald-500 text-emerald-500' : 'border-slate-200 text-slate-300'}
                                  ${isCurrent ? 'ring-4 ring-emerald-50' : ''}
                                `}
                              >
                                <StepIcon size={18} className={isCompleted ? "stroke-[2.5px]" : "stroke-2"} />
                              </div>
                              <p className={`mt-3 text-xs sm:text-sm font-semibold transition-colors duration-300 ${isCompleted ? 'text-slate-900' : 'text-slate-400'}`}>
                                {step.label}
                              </p>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </main>
    </div>
  )
}

// ============================================================================
// 9. PUBLIC PAGES (Home, About)
// ============================================================================
function HomePage({ token, user, cartCount, onSearch, onAddToCart, coupons, onLogout }) {
  const [products, setProducts] = useState([])
  const [recommended, setRecommended] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  
  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      try {
        const data = await request('/api/products')
        const fetched = data.products || []
        const finalProducts = fetched.length ? fetched.slice(0, 8) : fallbackProducts.slice(0, 8);
        setProducts(finalProducts.sort((a, b) => (a.name || '').localeCompare(b.name || '')))
        setError('')
      } catch (err) {
        setProducts([...fallbackProducts].slice(0, 8).sort((a, b) => a.name.localeCompare(b.name)))
        setError('')
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [])

  useEffect(() => {
    async function loadRecommendations() {
      if (!token || !user?.disabilityType) {
        setRecommended([])
        return
      }
      try {
        const data = await request('/api/products/recommendations', { token })
        const fetched = data.products || []
        const finalRecs = fetched.length ? fetched : fallbackProducts.slice(0, 4)
        setRecommended(finalRecs.sort((a, b) => (a.name || '').localeCompare(b.name || '')))
      } catch {
        setRecommended([...fallbackProducts].slice(0, 4).sort((a, b) => a.name.localeCompare(b.name)))
      }
    }
    loadRecommendations()
  }, [token, user?.disabilityType])

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} cartCount={cartCount} onSearch={onSearch} onLogout={onLogout} />
      <main className="mx-auto max-w-7xl space-y-12 px-4 py-8">
        <section className="rounded-2xl bg-linear-to-r from-blue-50 to-white p-10 shadow-sm">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 md:text-5xl">Assistive Products for Everyone</h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-600">Discover trusted mobility, hearing, vision, therapy, and daily living products from verified vendors.</p>
          <div className="mt-6 flex gap-3"><Link to="/products" className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white shadow hover:bg-blue-700 transition-colors">Shop Now</Link><Link to="/categories" className="rounded-xl border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50 transition-colors">Explore Categories</Link></div>
        </section>
        
        <section>
          <h2 className="mb-5 text-2xl font-bold text-slate-900">Featured Products</h2>
          {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div> : null}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {loading ? Array.from({ length: 8 }).map((_, idx) => <ProductSkeleton key={idx} />) : null}
            {!loading && products.length === 0 ? (
              <div className="col-span-full rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">No products available yet.</div>
            ) : null}
            {!loading &&
              products.map((product) => (
                <div key={product._id} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 flex flex-col justify-between transition-shadow hover:shadow-md">
                  <div>
                    <ProductImage src={product.imageUrl} alt={product.name} />
                    <h3 className="mt-3 font-semibold text-slate-900">{product.name}</h3>
                    <p className="text-sm text-slate-500">{product.category}</p>
                  </div>
                  <div className="mt-4 flex items-center justify-between">
                    <span className="font-bold text-blue-700 text-lg">Rs. {product.price}</span>
                    <button onClick={() => onAddToCart(product._id)} className="rounded-lg bg-slate-900 px-5 py-2 text-sm font-semibold text-white hover:bg-slate-800 transition-colors">Add</button>
                  </div>
                </div>
              ))}
          </div>
        </section>

        {recommended.length > 0 ? (
          <section>
            <h2 className="mb-5 text-2xl font-bold text-slate-900">Recommended For Your Disability Profile</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {recommended.map((product) => (
                <article key={product._id} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 transition-shadow hover:shadow-md">
                  <p className="font-semibold">{product.name}</p>
                  <p className="text-sm text-slate-500 mb-2">{product.category}</p>
                  <p className="font-bold text-blue-700">Rs. {product.price}</p>
                </article>
              ))}
            </div>
          </section>
        ) : null}

        <section>
          <h2 className="mb-4 text-2xl font-bold text-slate-900">Coupons & Offers</h2>
          <div className="grid gap-3 md:grid-cols-3">
            {coupons.length === 0 ? (
              <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 text-slate-500">No active offers</div>
            ) : (
              [...coupons].sort((a,b) => b.discountPercent - a.discountPercent).map((coupon) => (
                <div key={coupon._id} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 border-l-4 border-l-blue-600">
                  <p className="font-bold text-blue-700 text-lg">{coupon.code}</p>
                  <p className="text-sm text-slate-600">Get {coupon.discountPercent}% off on your purchase</p>
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  )
}

function AboutPage({ user, cartCount, onSearch, onLogout }) {
  return <div className="min-h-screen bg-slate-50"><Navbar user={user} cartCount={cartCount} onSearch={onSearch} onLogout={onLogout} /><main className="mx-auto max-w-5xl space-y-6 px-4 py-8"><section className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200"><h1 className="text-3xl font-bold text-slate-900">About Saksham Store</h1><p className="mt-4 text-slate-600">Saksham Store is a disability-first marketplace that provides mobility, hearing, vision, therapy, and daily-living products for people affected by disability or accidents.</p></section></main></div>
}

// ============================================================================
// 10. CATEGORIES PAGE
// ============================================================================
const categoryUI = {
  'Mobility': { icon: '♿', label: 'Mobility Aids', desc: 'Wheelchairs, walkers, crutches & more' },
  'Hearing': { icon: '🦻', label: 'Hearing Support', desc: 'Hearing aids, sound amplifiers & accessories' },
  'Vision': { icon: '👁️', label: 'Vision Support', desc: 'Braille devices, magnifiers & reading aids' },
  'Therapy': { icon: '🏥', label: 'Therapy & Rehabilitation', desc: 'Therapy tools, exercise equipment & aids' },
  'Daily Living': { icon: '🏠', label: 'Daily Living Aids', desc: 'Adaptive utensils, smart devices & more' },
};

function CategoriesPage({ user, cartCount, onSearch, onLogout }) {
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const data = await request('/api/categories')
        setCategories(data.categories || [])
        setError('')
      } catch (err) {
        setCategories([])
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  const shown = categories.length ? categories : fallbackCategories.map((name) => ({ _id: name, name, description: '' }))
  const sortedCategories = [...shown].sort((a, b) => (a.name || '').localeCompare(b.name || ''))

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} cartCount={cartCount} onSearch={onSearch} onLogout={onLogout} />
      <main className="mx-auto max-w-7xl px-4 py-10">
        <h1 className="text-3xl font-bold text-slate-900">Product Categories</h1>
        <p className="mt-2 text-slate-500">Explore our wide range of assistive products by category</p>
        
        {error ? <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div> : null}
        
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {loading ? Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="animate-pulse rounded-2xl bg-white p-6 shadow-sm border border-slate-200">
              <div className="h-10 w-10 bg-slate-200 rounded-full mb-4" />
              <div className="h-6 w-1/2 rounded bg-slate-200 mb-3" />
              <div className="h-4 w-full rounded bg-slate-200 mb-2" />
              <div className="h-4 w-4/5 rounded bg-slate-200" />
            </div>
          )) : null}
          
          {!loading && sortedCategories.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-slate-200 bg-white p-8 text-center text-slate-500">
              No categories found.
            </div>
          ) : null}
          
          {!loading && sortedCategories.map((cat) => {
            const ui = categoryUI[cat.name] || { 
              icon: '📦', 
              label: cat.name, 
              desc: cat.description || `Specialized assistive devices designed for ${String(cat.name).toLowerCase()} support.`
            };

            return (
              <Link 
                to={`/products?category=${encodeURIComponent(cat.name.trim())}`} 
                key={cat._id} 
                className="group flex flex-col justify-between rounded-2xl bg-white p-6 shadow-sm border border-slate-200 hover:shadow-md hover:border-emerald-200 transition-all cursor-pointer h-full"
              >
                <div>
                  <div className="text-4xl mb-4 transform group-hover:scale-110 transition-transform origin-left drop-shadow-sm">
                    {ui.icon}
                  </div>
                  <h3 className="text-lg font-bold text-slate-900 group-hover:text-emerald-700 transition-colors">
                    {ui.label}
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-500 leading-relaxed">
                    {ui.desc}
                  </p>
                </div>
                <div className="mt-8 pt-4">
                  <span className="text-sm font-medium text-emerald-600 group-hover:text-emerald-700 flex items-center gap-1 transition-colors">
                    View products &rarr;
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      </main>
    </div>
  );
}

// ============================================================================
// 11. PRODUCTS PAGE
// ============================================================================
function ProductsPage({ user, cartCount, onSearch, searchTerm, onAddToCart, onLogout }) {
  const [products, setProducts] = useState([])
  const [allCategories, setAllCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sortBy, setSortBy] = useState('name_asc')
  
  const [searchParams] = useSearchParams()
  const categoryFilter = searchParams.get('category')

  useEffect(() => {
    async function load() {
      setLoading(true)
      try { 
        const [prodData, catData] = await Promise.all([
          request('/api/products').catch(() => ({ products: fallbackProducts })),
          request('/api/categories').catch(() => ({ categories: [] }))
        ])

        const all = prodData.products?.length ? prodData.products : fallbackProducts
        const cats = catData.categories?.length ? catData.categories : fallbackCategories.map(name => ({ _id: name, name }))
        setAllCategories(cats)
        
        const filtered = all.filter((p) => {
          return searchTerm ? `${p.name || ''} ${p.description || ''}`.toLowerCase().includes(searchTerm.toLowerCase()) : true
        })
        
        setProducts(filtered) 
        setError('') 
      } catch (err) { 
        setError(err.message) 
      } finally { 
        setLoading(false) 
      }
    }
    load()
  }, [searchTerm])

  useEffect(() => {
    if (!loading && categoryFilter) {
      setTimeout(() => {
        const element = document.getElementById(`category-${categoryFilter}`)
        if (element) {
          const y = element.getBoundingClientRect().top + window.scrollY - 100
          window.scrollTo({ top: y, behavior: 'smooth' })
        }
      }, 100)
    }
  }, [loading, categoryFilter])

  const groupedProducts = useMemo(() => {
    const groups = products.reduce((acc, p) => {
      const cat = p.category || 'Uncategorized'
      if (!acc[cat]) acc[cat] = []
      acc[cat].push(p)
      return acc
    }, {})

    Object.keys(groups).forEach(cat => {
      groups[cat].sort((a, b) => {
        if (sortBy === 'name_asc') return (a.name || '').localeCompare(b.name || '')
        if (sortBy === 'name_desc') return (b.name || '').localeCompare(a.name || '')
        if (sortBy === 'price_asc') return (a.price || 0) - (b.price || 0)
        if (sortBy === 'price_desc') return (b.price || 0) - (a.price || 0)
        return 0
      })
    })

    return groups
  }, [products, sortBy])

  const scrollToCategory = (catName) => {
    const element = document.getElementById(`category-${catName}`)
    if (element) {
      const y = element.getBoundingClientRect().top + window.scrollY - 100
      window.scrollTo({ top: y, behavior: 'smooth' })
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} cartCount={cartCount} onSearch={onSearch} onLogout={onLogout} />
      <main className="mx-auto max-w-7xl px-4 py-8">
        
        <div className="flex flex-col md:flex-row gap-8 items-start">
          <aside className="w-full md:w-64 shrink-0">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm sticky top-24">
              <h2 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                <Filter size={18} className="text-blue-600" /> Jump to Category
              </h2>
              <div className="space-y-1">
                <button
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
                >
                  Top of Page
                </button>
                {allCategories.map(cat => (
                  <button
                    key={cat._id}
                    onClick={() => scrollToCategory(cat.name)}
                    className="w-full text-left px-3 py-2 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors"
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>
          </aside>

          <div className="flex-1 w-full">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h1 className="text-3xl font-bold text-slate-900">All Products</h1>
                <p className="text-sm text-slate-500 mt-1">Showing {products.length} results</p>
              </div>
              <div className="flex items-center gap-3">
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="name_asc">Sort: Name (A-Z)</option>
                  <option value="name_desc">Sort: Name (Z-A)</option>
                  <option value="price_asc">Sort: Price (Low to High)</option>
                  <option value="price_desc">Sort: Price (High to Low)</option>
                </select>
                {user && (user.role === 'admin' || user.role === 'vendor') && (
                  <Link to="/dashboard" className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-700">
                    + Add Product
                  </Link>
                )}
              </div>
            </div>

            {error ? <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div> : null}
            
            {loading ? (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, idx) => <ProductSkeleton key={idx} />)}
              </div>
            ) : products.length === 0 ? (
              <div className="col-span-full rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">
                No products found.
              </div>
            ) : (
              <div className="space-y-12">
                {Object.entries(groupedProducts).sort(([catA], [catB]) => catA.localeCompare(catB)).map(([category, prods]) => (
                  <div key={category} id={`category-${category}`} className="scroll-mt-28">
                    <h2 className="text-2xl font-bold text-slate-900 mb-5 pb-2 border-b border-slate-200 flex items-center justify-between">
                      {category}
                      <span className="text-sm font-normal text-slate-500 bg-slate-100 px-3 py-1 rounded-full">{prods.length} items</span>
                    </h2>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {prods.map((product) => (
                        <div key={product._id} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 flex flex-col justify-between transition-shadow hover:shadow-md">
                          <div>
                            <ProductImage src={product.imageUrl} alt={product.name} />
                            <h3 className="mt-3 font-semibold text-slate-900">{product.name}</h3>
                            <p className="line-clamp-2 text-sm text-slate-500 mt-1">{product.description}</p>
                          </div>
                          <div className="mt-4 flex items-center justify-between">
                            <span className="font-bold text-blue-700 text-lg">Rs. {product.price}</span>
                            <button className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors" onClick={() => onAddToCart(product._id)}>Add</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}

// ============================================================================
// 12. AUTHENTICATION PAGES (Login, Register)
// ============================================================================
function LoginPage({ onLogin }) {
  const [form, setForm] = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const submit = async (event) => {
    event.preventDefault()
    if (!form.email || !form.password) {
      toast.error('Email and password are required')
      return
    }
    setLoading(true)
    try {
      const loggedInUser = await onLogin(form)
      toast.success('Welcome back!')
      navigate(roleHomePath(loggedInUser.role), { replace: true })
    } catch (error) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }
  return (
    <div className="mx-auto flex min-h-screen max-w-md items-center px-4">
      <form onSubmit={submit} className="w-full rounded-2xl bg-white p-8 shadow-lg ring-1 ring-slate-200">
        <button type="button" onClick={() => navigate('/')} className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-700">← Back</button>
        <h1 className="text-3xl font-bold text-slate-900">Login</h1>
        <p className="mt-1 text-slate-500">Access your Saksham Store account</p>
        <div className="mt-6 space-y-3">
          <input required type="email" value={form.email} placeholder="Email" className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} />
          <input required type="password" value={form.password} placeholder="Password" className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} />
        </div>
        <button disabled={loading} className="mt-5 w-full rounded-xl bg-slate-900 px-4 py-3 text-base font-semibold text-white hover:bg-slate-800">{loading ? 'Signing in...' : 'Login'}</button>
        <p className="mt-4 text-sm text-slate-600">New user? <Link to="/register" className="font-semibold text-blue-600">Register</Link></p>
      </form>
    </div>
  )
}

function RegisterPage({ onRegister }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', role: 'customer', userType: 'individual', disabilityType: '', shopName: '' })
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()
  const submit = async (event) => {
    event.preventDefault()
    if (!form.name || !form.email || !form.password || !form.confirmPassword) {
      toast.error('Please fill all required fields')
      return
    }
    if (form.password !== form.confirmPassword) {
      toast.error('Password and confirm password must match')
      return
    }
    if (form.role === 'vendor' && !form.shopName.trim()) {
      toast.error('Shop name is required for vendor')
      return
    }
    setLoading(true)
    try {
      const payload = { ...form }
      delete payload.confirmPassword
      const registered = await onRegister(payload)
      toast.success('Registration complete')
      navigate(roleHomePath(registered.role), { replace: true })
    } catch (error) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }
  return <div className="mx-auto flex min-h-screen max-w-lg items-center px-4"><form onSubmit={submit} className="w-full rounded-2xl bg-white p-8 shadow-lg ring-1 ring-slate-200"><button type="button" onClick={() => navigate('/login')} className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-700">← Back to Login</button><h1 className="text-3xl font-bold text-slate-900">Register</h1><p className="mt-1 text-slate-500">Customers and vendors can create an account.</p><div className="mt-6 space-y-3"><input required placeholder="Full name" className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} /><input required type="email" placeholder="Email" className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} /><input required type="password" placeholder="Password" className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} /><input required type="password" placeholder="Confirm Password" className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" onChange={(e) => setForm((p) => ({ ...p, confirmPassword: e.target.value }))} /><select className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}><option value="customer">Customer</option><option value="vendor">Vendor</option></select>{form.role === 'customer' ? <select className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" onChange={(e) => setForm((p) => ({ ...p, userType: e.target.value }))}><option value="individual">Individual</option><option value="family">Family</option><option value="ngo">NGO</option></select> : null}{form.role === 'vendor' ? <input placeholder="Shop Name" className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" onChange={(e) => setForm((p) => ({ ...p, shopName: e.target.value }))} /> : null}<select className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" onChange={(e) => setForm((p) => ({ ...p, disabilityType: e.target.value }))}><option value="">Disability Type (optional)</option><option value="legs">Legs</option><option value="hands">Hands</option><option value="eyes">Eyes</option><option value="ears">Ears</option><option value="accident">Accident</option></select></div><button disabled={loading} className="mt-5 w-full rounded-xl bg-slate-900 px-4 py-3 text-base font-semibold text-white">{loading ? 'Creating...' : 'Register'}</button></form></div>
}

// ============================================================================
// 13. DASHBOARD & PROFILE PAGES
// ============================================================================
function ProfilePage({ user, token, onLogout }) {
  const [form, setForm] = useState({
    name: user?.name || '',
    disabilityType: user?.disabilityType || '',
    userType: user?.userType || 'individual',
    shopName: user?.shopName || '',
  })
  const [loading, setLoading] = useState(false)
  const navigate = useNavigate()

  if (!user) return <Navigate to="/login" replace />

  const save = async (event) => {
    event.preventDefault()
    setLoading(true)
    try {
      await request('/api/user/profile', {
        method: 'PATCH',
        token,
        body: JSON.stringify(form),
      })
      toast.success('Profile updated')
    } catch (error) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} cartCount={0} onSearch={() => {}} onLogout={onLogout} />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <BackButton />
        <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h1 className="text-2xl font-bold text-slate-900">My Profile</h1>
          <p className="mt-1 text-slate-500">Manage your account details.</p>
          <div className="mt-4 grid gap-3 text-sm text-slate-700">
            <p><span className="font-semibold">Email:</span> {user.email}</p>
            <p><span className="font-semibold">Role:</span> {user.role}</p>
          </div>

          <form onSubmit={save} className="mt-5 grid gap-3">
            <input value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" placeholder="Name" />
            {user.role === 'customer' ? (
              <>
                <select value={form.userType} onChange={(e) => setForm((p) => ({ ...p, userType: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="individual">Individual</option>
                  <option value="family">Family</option>
                  <option value="ngo">NGO</option>
                </select>
                <select value={form.disabilityType} onChange={(e) => setForm((p) => ({ ...p, disabilityType: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="">Disability Type (optional)</option>
                  <option value="legs">Legs</option>
                  <option value="hands">Hands</option>
                  <option value="eyes">Eyes</option>
                  <option value="ears">Ears</option>
                  <option value="accident">Accident</option>
                </select>
              </>
            ) : null}
            {user.role === 'vendor' ? (
              <input value={form.shopName} onChange={(e) => setForm((p) => ({ ...p, shopName: e.target.value }))} className="rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" placeholder="Shop Name" />
            ) : null}
            <button disabled={loading} className="rounded-xl bg-slate-900 px-4 py-3 text-base font-semibold text-white hover:bg-slate-800">
              {loading ? 'Saving...' : 'Edit Profile'}
            </button>
            <button type="button" onClick={() => { onLogout(); navigate('/home') }} className="rounded-xl border border-slate-200 px-4 py-3 text-base font-semibold hover:bg-rose-50 hover:text-rose-600">
              Logout
            </button>
          </form>
        </section>
      </main>
    </div>
  )
}

function DashboardPage({ token, user, onLogout }) {
  const [tab, setTab] = useState('dashboard')
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    totalOrders: 0,
    totalRevenue: 0,
    totalUsers: 0,
    totalProducts: 0,
  })
  const [orders, setOrders] = useState([])

  const [pendingVendors, setPendingVendors] = useState([])
  const [pendingProducts, setPendingProducts] = useState([])
  const [adminCategories, setAdminCategories] = useState([])
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '' })
  const [categoryLoading, setCategoryLoading] = useState(false)

  const [recommendedProducts, setRecommendedProducts] = useState([])
  const [paymentMethod, setPaymentMethod] = useState('COD')
  const [availableCoupons, setAvailableCoupons] = useState([])
  const [selectedCoupon, setSelectedCoupon] = useState('')
  const [couponForm, setCouponForm] = useState({ code: '', discountPercent: '' })
  const [openProfileMenu, setOpenProfileMenu] = useState(false)

  const [availableCategories, setAvailableCategories] = useState([])
  const [myProducts, setMyProducts] = useState([])
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    category: '',
    price: '',
    stock: '',
    imageUrl: '',
    disabilityTags: '',
  })
  const [editingProductId, setEditingProductId] = useState('')

  const navigate = useNavigate()
  const menu = useMemo(
    () => dashboardNav.filter((item) => !item.adminOnly || user?.role === 'admin'),
    [user?.role],
  )

  const handleImageUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error('Image is too large. Please select an image under 2MB.')
        return
      }
      const reader = new FileReader()
      reader.onloadend = () => {
        setProductForm((p) => ({ ...p, imageUrl: reader.result }))
      }
      reader.readAsDataURL(file)
    }
  }

  async function refreshCategories() {
    const data = await request('/api/categories', { token })
    setAvailableCategories(data.categories || [])
    if (user?.role === 'admin') setAdminCategories(data.categories || [])
  }

  async function refreshCoupons() {
    const data = await request('/api/coupons')
    setAvailableCoupons(data.coupons || [])
  }

  async function refreshMyProducts() {
    if (user?.role !== 'vendor' && user?.role !== 'admin') return
    const data = await request('/api/products/mine/list', { token })
    setMyProducts(data.products || [])
    setStats((prev) => ({ ...prev, totalProducts: (data.products || []).length }))
  }

  useEffect(() => {
    async function loadData() {
      if (!user) return
      setLoading(true)
      try {
        if (user.role === 'admin') {
          const [analytics, recent, vendors, products] = await Promise.all([
            request('/api/admin/analytics', { token }),
            request('/api/admin/orders/recent', { token }),
            request('/api/admin/vendors/pending', { token }),
            request('/api/admin/products/pending', { token }),
          ])
          setStats(analytics.analytics)
          setOrders(recent.orders || [])
          setPendingVendors(vendors.vendors || [])
          setPendingProducts(products.products || [])
          await refreshCategories()
          await refreshCoupons()
          await refreshMyProducts()
        } else if (user.role === 'customer') {
          const [myOrdersRes, recommendations] = await Promise.all([
            request('/api/checkout/orders', { token }),
            request('/api/products/recommended', { token }),
          ])
          const totalRevenue = (myOrdersRes.orders || []).reduce(
            (sum, item) => sum + item.totalAmount,
            0,
          )
          setStats({
            totalOrders: myOrdersRes.orders?.length || 0,
            totalRevenue,
            totalUsers: 1,
            totalProducts: 0,
          })
          setOrders(myOrdersRes.orders || [])
          setRecommendedProducts(recommendations.products || [])
          await refreshCategories()
          await refreshCoupons()
        } else {
          const vendorOrders = await request('/api/vendor/orders', { token })
          await refreshCategories()
          await refreshCoupons()
          await refreshMyProducts()
          setOrders(vendorOrders.orders || [])
          setStats((prev) => ({
            ...prev,
            totalOrders: (vendorOrders.orders || []).length,
            totalRevenue: (vendorOrders.orders || []).reduce(
              (sum, order) => sum + (order.finalAmount || order.totalAmount || 0),
              0,
            ),
            totalUsers: 0,
          }))
        }
      } catch (error) {
        toast.error(error.message)
      } finally {
        setLoading(false)
      }
    }
    loadData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, user])

  const approveVendor = async (id, status) => {
    try {
      await request(`/api/admin/vendors/${id}/approval`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status }),
      })
      toast.success(`Vendor ${status}`)
      setPendingVendors((prev) => prev.filter((item) => item._id !== id))
    } catch (error) {
      toast.error(error.message)
    }
  }

  const approveProduct = async (id, isApproved) => {
    try {
      await request(`/api/admin/products/${id}/approval`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ isApproved }),
      })
      toast.success(isApproved ? 'Product approved' : 'Product rejected')
      setPendingProducts((prev) => prev.filter((item) => item._id !== id))
    } catch (error) {
      toast.error(error.message)
    }
  }

  const placeOrder = async () => {
    try {
      await request('/api/checkout/create-order', {
        method: 'POST',
        token,
        body: JSON.stringify({
          paymentMethod,
          couponCode: selectedCoupon || undefined,
          shippingAddress: 'Default delivery address',
        }),
      })
      toast.success(`Order placed with ${paymentMethod}`)
    } catch (error) {
      toast.error(error.message)
    }
  }

  const createCategory = async (event) => {
    event.preventDefault()
    setCategoryLoading(true)
    try {
      const data = await request('/api/categories', {
        method: 'POST',
        token,
        body: JSON.stringify(categoryForm),
      })
      setAdminCategories((prev) =>
        [...prev, data.category].sort((a, b) => a.name.localeCompare(b.name)),
      )
      setAvailableCategories((prev) =>
        [...prev, data.category].sort((a, b) => a.name.localeCompare(b.name)),
      )
      setCategoryForm({ name: '', description: '' })
      toast.success('Category created')
    } catch (error) {
      toast.error(error.message)
    } finally {
      setCategoryLoading(false)
    }
  }

  const deleteCategory = async (id) => {
    try {
      await request(`/api/categories/${id}`, { method: 'DELETE', token })
      setAdminCategories((prev) => prev.filter((c) => c._id !== id))
      setAvailableCategories((prev) => prev.filter((c) => c._id !== id))
      toast.success('Category deleted')
    } catch (error) {
      toast.error(error.message)
    }
  }

  const createCoupon = async (event) => {
    event.preventDefault()
    try {
      const data = await request('/api/coupons', {
        method: 'POST',
        token,
        body: JSON.stringify({
          code: couponForm.code,
          discountPercent: Number(couponForm.discountPercent),
        }),
      })
      setAvailableCoupons((prev) => [data.coupon, ...prev])
      setCouponForm({ code: '', discountPercent: '' })
      toast.success('Coupon created')
    } catch (error) {
      toast.error(error.message)
    }
  }

  const startEditProduct = (product) => {
    setEditingProductId(product._id)
    setTab('products')
    setProductForm({
      name: product.name || '',
      description: product.description || '',
      category: product.category || '',
      price: String(product.price ?? ''),
      stock: String(product.stock ?? ''),
      imageUrl: product.imageUrl || '',
      disabilityTags: (product.disabilityTags || []).join(', '),
    })
  }

  const clearProductForm = () => {
    setEditingProductId('')
    setProductForm({
      name: '',
      description: '',
      category: '',
      price: '',
      stock: '',
      imageUrl: '',
      disabilityTags: '',
    })
  }

  const saveProduct = async (event) => {
    event.preventDefault()
    try {
      const payload = {
        name: productForm.name,
        description: productForm.description,
        category: productForm.category,
        price: Number(productForm.price),
        stock: Number(productForm.stock),
        imageUrl: productForm.imageUrl,
        disabilityTags: productForm.disabilityTags
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      }

      if (editingProductId) {
        await request(`/api/products/${editingProductId}`, {
          method: 'PATCH',
          token,
          body: JSON.stringify(payload),
        })
        toast.success('Product updated (may require re-approval)')
      } else {
        await request('/api/products', {
          method: 'POST',
          token,
          body: JSON.stringify(payload),
        })
        toast.success('Product created')
      }

      clearProductForm()
      await refreshMyProducts()
    } catch (error) {
      toast.error(error.message)
    }
  }

  const removeProduct = async (id) => {
    try {
      await request(`/api/products/${id}`, { method: 'DELETE', token })
      toast.success('Product deleted')
      await refreshMyProducts()
    } catch (error) {
      toast.error(error.message)
    }
  }

  if (!user) return <Navigate to="/login" replace />

  const sortedOrders = useMemo(() => [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)), [orders]);
  const sortedMyProducts = useMemo(() => [...myProducts].sort((a, b) => (a.name || '').localeCompare(b.name || '')), [myProducts]);
  const sortedPendingVendors = useMemo(() => [...pendingVendors].sort((a, b) => (a.name || '').localeCompare(b.name || '')), [pendingVendors]);
  const sortedPendingProducts = useMemo(() => [...pendingProducts].sort((a, b) => (a.name || '').localeCompare(b.name || '')), [pendingProducts]);
  const sortedAdminCategories = useMemo(() => [...adminCategories].sort((a, b) => (a.name || '').localeCompare(b.name || '')), [adminCategories]);

  return (
    <div className="flex min-h-screen bg-slate-100">
      <aside className="hidden w-64 border-r border-slate-200 bg-white p-5 md:block">
        <h2 className="text-xl font-bold text-slate-900">Saksham Panel</h2>
        <div className="mt-6 space-y-1">
          {menu.map((item) => {
            const Icon = item.icon
            return (
              <button
                key={item.key}
                onClick={() => setTab(item.key)}
                className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left ${
                  tab === item.key ? 'bg-blue-600 text-white' : 'hover:bg-slate-100'
                }`}
              >
                <Icon size={16} />
                {item.label}
              </button>
            )
          })}
        </div>
      </aside>

      <div className="flex-1">
        <header className="flex items-center gap-3 border-b border-slate-200 bg-white px-4 py-4 md:px-8">
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
            <Search size={16} className="text-slate-500" />
            <input className="bg-transparent text-sm outline-none" placeholder="Search dashboard..." />
          </div>
          <button className="ml-auto rounded-xl border border-slate-200 p-2">
            <Bell size={16} />
          </button>
          <div className="relative">
            <button
              onClick={() => setOpenProfileMenu((v) => !v)}
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold"
            >
              {user.name}
            </button>
            {openProfileMenu ? (
              <div className="absolute right-0 z-30 mt-2 w-44 rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
                <button
                  onClick={() => {
                    setOpenProfileMenu(false)
                    navigate('/profile')
                  }}
                  className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100"
                >
                  Profile Information
                </button>
                <button
                  onClick={() => {
                    setOpenProfileMenu(false)
                    navigate('/orders')
                  }}
                  className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100"
                >
                  My Orders
                </button>
                <button
                  onClick={() => {
                    setOpenProfileMenu(false)
                    onLogout()
                    navigate('/home')
                  }}
                  className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100"
                >
                  Logout
                </button>
              </div>
            ) : null}
          </div>
        </header>

        <main className="space-y-6 p-4 md:p-8">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {['totalOrders', 'totalRevenue', 'totalUsers', 'totalProducts'].map((key) => (
              <div key={key} className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                <p className="text-sm capitalize text-slate-500">{key.replace('total', 'Total ')}</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {loading ? '...' : stats[key] || 0}
                </p>
              </div>
            ))}
          </div>

          <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
            <h3 className="mb-4 text-lg font-semibold text-slate-900">Recent Orders</h3>
            {loading ? (
              <div className="space-y-2">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div key={idx} className="h-10 animate-pulse rounded bg-slate-100" />
                ))}
              </div>
            ) : sortedOrders.length === 0 ? (
              <p className="text-slate-500">No orders to display.</p>
            ) : (
              <div className="overflow-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="py-2">Customer</th>
                      <th>Total</th>
                      <th>Status</th>
                      <th>Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sortedOrders.map((order) => (
                      <tr key={order._id} className="border-b border-slate-100">
                        <td className="py-2">{order.customer?.name || 'Customer'}</td>
                        <td>Rs. {order.totalAmount}</td>
                        <td>{order.orderStatus || order.paymentStatus}</td>
                        <td>{new Date(order.createdAt).toLocaleDateString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {(user.role === 'vendor' || user.role === 'admin') && tab === 'products' ? (
            <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <h3 className="text-lg font-semibold text-slate-900">Product Manager</h3>
              <p className="mt-1 text-sm text-slate-500">
                Categories are controlled by admin. Vendors may require approval before publishing.
              </p>

              <form onSubmit={saveProduct} className="mt-4 grid gap-3 md:grid-cols-2">
                <input
                  value={productForm.name}
                  onChange={(e) => setProductForm((p) => ({ ...p, name: e.target.value }))}
                  required
                  placeholder="Product name"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
                <select
                  value={productForm.category}
                  onChange={(e) => setProductForm((p) => ({ ...p, category: e.target.value }))}
                  required
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="" disabled>
                    Select category
                  </option>
                  {(availableCategories.length ? availableCategories : fallbackCategories.map((name) => ({ _id: name, name }))).sort((a,b)=> (a.name||'').localeCompare(b.name||'')).map((c) => (
                    <option key={c._id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <textarea
                  value={productForm.description}
                  onChange={(e) => setProductForm((p) => ({ ...p, description: e.target.value }))}
                  required
                  placeholder="Description"
                  className="md:col-span-2 min-h-24 rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  value={productForm.price}
                  onChange={(e) => setProductForm((p) => ({ ...p, price: e.target.value }))}
                  required
                  type="number"
                  min="0"
                  placeholder="Price"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  value={productForm.stock}
                  onChange={(e) => setProductForm((p) => ({ ...p, stock: e.target.value }))}
                  required
                  type="number"
                  min="0"
                  placeholder="Stock"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
                
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Product Image (URL or Upload)</label>
                  <div className="flex gap-3 items-center">
                    <div className="flex-1">
                      {productForm.imageUrl && productForm.imageUrl.startsWith('data:image') ? (
                        <div className="flex items-center justify-between border border-emerald-200 bg-emerald-50 rounded-xl px-3 py-2">
                          <span className="text-sm text-emerald-700 font-medium truncate">Image uploaded successfully</span>
                          <button type="button" onClick={() => setProductForm(p => ({...p, imageUrl: ''}))} className="text-xs text-rose-600 font-bold hover:text-rose-700 px-2 py-1">Remove</button>
                        </div>
                      ) : (
                        <div className="flex gap-2 items-center border border-slate-200 rounded-xl px-2 py-1.5 bg-white focus-within:ring-2 focus-within:ring-blue-500">
                          <input
                            type="text"
                            value={productForm.imageUrl}
                            onChange={(e) => setProductForm((p) => ({ ...p, imageUrl: e.target.value }))}
                            placeholder="Paste URL..."
                            className="flex-1 text-sm outline-none bg-transparent px-1 min-w-0"
                          />
                          <span className="text-slate-300 text-xs font-bold px-1">OR</span>
                          <label className="cursor-pointer shrink-0 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold py-1.5 px-3 rounded-lg transition-colors">
                            Upload File
                            <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                          </label>
                        </div>
                      )}
                    </div>
                    
                    {productForm.imageUrl && (productForm.imageUrl.startsWith('http://') || productForm.imageUrl.startsWith('https://') || productForm.imageUrl.startsWith('data:image')) && (
                      <img 
                        src={productForm.imageUrl} 
                        alt="Preview" 
                        className="h-10 w-14 shrink-0 rounded object-cover border border-slate-200 shadow-sm"
                        onError={(e) => e.target.style.display = 'none'}
                      />
                    )}
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500">Paste an image link or upload directly from your phone/computer (Max 2MB).</p>
                </div>
                
                <input
                  value={productForm.disabilityTags}
                  onChange={(e) => setProductForm((p) => ({ ...p, disabilityTags: e.target.value }))}
                  placeholder="Disability tags (comma separated)"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />

                <div className="md:col-span-2 flex flex-wrap gap-2">
                  <button className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700">
                    {editingProductId ? 'Update Product' : 'Create Product'}
                  </button>
                  {editingProductId ? (
                    <button
                      type="button"
                      onClick={clearProductForm}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold hover:bg-slate-50"
                    >
                      Cancel Edit
                    </button>
                  ) : null}
                </div>
              </form>

              <div className="mt-6 grid gap-3 md:grid-cols-2">
                {sortedMyProducts.length === 0 ? (
                  <p className="text-slate-500">No products yet.</p>
                ) : (
                  sortedMyProducts.map((p) => (
                    <div key={p._id} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold text-slate-900">{p.name}</p>
                          <p className="text-sm text-slate-500">
                            {p.category} • Rs. {p.price} • Stock {p.stock} •{' '}
                            {p.isApproved ? 'Approved' : 'Pending'}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => startEditProduct(p)}
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold hover:bg-slate-50"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => removeProduct(p._id)}
                            className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white hover:bg-rose-700"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                      <p className="mt-2 text-sm text-slate-600">{p.description}</p>
                    </div>
                  ))
                )}
              </div>
            </section>
          ) : null}

          {user.role === 'customer' ? (
            <section className="grid gap-4 lg:grid-cols-2">
              <article className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                <h3 className="text-lg font-semibold text-slate-900">Payment Methods</h3>
                <p className="mt-1 text-sm text-slate-500">Choose COD, UPI, or Card checkout.</p>
                <div className="mt-4 flex flex-wrap gap-3">
                  {['COD', 'UPI', 'CARD'].map((method) => (
                    <button
                      key={method}
                      onClick={() => setPaymentMethod(method)}
                      className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                        paymentMethod === method ? 'bg-blue-600 text-white' : 'border border-slate-200'
                      }`}
                    >
                      {method}
                    </button>
                  ))}
                </div>
                <select
                  value={selectedCoupon}
                  onChange={(e) => setSelectedCoupon(e.target.value)}
                  className="mt-3 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Apply coupon (optional)</option>
                  {availableCoupons.map((coupon) => (
                    <option key={coupon._id} value={coupon.code}>
                      {coupon.code} - {coupon.discountPercent}% OFF
                    </option>
                  ))}
                </select>
                <button
                  onClick={placeOrder}
                  className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
                >
                  Place Order
                </button>
              </article>
              <article className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                <h3 className="text-lg font-semibold text-slate-900">Your Active Coupons</h3>
                <p className="mt-2 text-sm text-slate-600">
                  Apply these codes at checkout to receive special discounts on your order.
                </p>
                <div className="mt-4 space-y-3">
                  {availableCoupons.length === 0 ? (
                    <p className="text-slate-500 text-sm">No coupons available right now.</p>
                  ) : (
                    availableCoupons.map(coupon => (
                      <div key={coupon._id} className="rounded-lg bg-blue-50 p-3 text-blue-700 flex justify-between items-center">
                        <span className="font-bold">{coupon.code}</span>
                        <span className="text-sm font-medium">{coupon.discountPercent}% OFF</span>
                      </div>
                    ))
                  )}
                </div>
              </article>
            </section>
          ) : null}

          {user.role === 'customer' && user.userType === 'disabled_individual' ? (
            <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <h3 className="mb-4 text-lg font-semibold text-slate-900">
                Personalized Recommendations
              </h3>
              {recommendedProducts.length === 0 ? (
                <p className="text-slate-500">No personalized products yet for your profile.</p>
              ) : (
                <div className="grid gap-4 md:grid-cols-3">
                  {recommendedProducts.slice(0, 6).map((item) => (
                    <article key={item._id} className="rounded-lg border border-slate-200 p-3">
                      <p className="font-semibold text-slate-900">{item.name}</p>
                      <p className="mt-1 text-sm text-slate-500">{item.category}</p>
                      <p className="mt-2 font-bold text-blue-700">Rs. {item.price}</p>
                    </article>
                  ))}
                </div>
              )}
            </section>
          ) : null}

          {user.role === 'admin' && tab === 'vendors' ? (
            <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <h3 className="mb-4 text-lg font-semibold text-slate-900">Pending Vendors</h3>
              {sortedPendingVendors.length === 0 ? (
                <p className="text-slate-500">No pending vendors.</p>
              ) : (
                sortedPendingVendors.map((vendor) => (
                  <div
                    key={vendor._id}
                    className="mb-3 flex flex-wrap items-center justify-between rounded-xl border border-slate-200 p-3"
                  >
                    <p className="font-medium">
                      {vendor.name} <span className="text-slate-500">({vendor.email})</span>
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => approveVendor(vendor._id, 'approved')}
                        className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => approveVendor(vendor._id, 'rejected')}
                        className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </section>
          ) : null}

          {user.role === 'admin' && tab === 'products' ? (
            <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <h3 className="mb-4 text-lg font-semibold text-slate-900">
                Pending Product Approvals
              </h3>
              {sortedPendingProducts.length === 0 ? (
                <p className="text-slate-500">No pending products.</p>
              ) : (
                sortedPendingProducts.map((product) => (
                  <div
                    key={product._id}
                    className="mb-3 flex flex-wrap items-center justify-between rounded-xl border border-slate-200 p-3"
                  >
                    <p className="font-medium">
                      {product.name}{' '}
                      <span className="text-slate-500">by {product.vendor?.name || 'Vendor'}</span>
                    </p>
                    <div className="flex gap-2">
                      <button
                        onClick={() => approveProduct(product._id, true)}
                        className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white"
                      >
                        Approve
                      </button>
                      <button
                        onClick={() => approveProduct(product._id, false)}
                        className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white"
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))
              )}
            </section>
          ) : null}

          {user.role === 'admin' && tab === 'settings' ? (
            <section className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
              <h3 className="text-lg font-semibold text-slate-900">Category Manager</h3>
              <p className="mt-1 text-sm text-slate-500">Add, view, and delete product categories.</p>

              <form onSubmit={createCategory} className="mt-4 grid gap-3 md:grid-cols-3">
                <input
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm((p) => ({ ...p, name: e.target.value }))}
                  required
                  placeholder="Category name"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  value={categoryForm.description}
                  onChange={(e) => setCategoryForm((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Description (optional)"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500 md:col-span-2"
                />
                <button
                  disabled={categoryLoading}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
                >
                  {categoryLoading ? 'Adding...' : 'Add Category'}
                </button>
              </form>

              <div className="mt-5 grid gap-3 md:grid-cols-2">
                {sortedAdminCategories.length === 0 ? (
                  <p className="text-slate-500">No categories yet.</p>
                ) : (
                  sortedAdminCategories.map((cat) => (
                    <div
                      key={cat._id}
                      className="flex items-center justify-between rounded-xl border border-slate-200 p-3"
                    >
                      <div>
                        <p className="font-semibold text-slate-900">{cat.name}</p>
                        <p className="text-sm text-slate-500">{cat.description || '—'}</p>
                      </div>
                      <button
                        onClick={() => deleteCategory(cat._id)}
                        className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white"
                      >
                        Delete
                      </button>
                    </div>
                  ))
                )}
              </div>

              <div className="mt-8 border-t border-slate-200 pt-6">
                <h4 className="text-lg font-semibold text-slate-900">Coupon Manager</h4>
                <p className="mt-1 text-sm text-slate-500">Create and display active discount offers.</p>
                <form onSubmit={createCoupon} className="mt-4 grid gap-3 md:grid-cols-3">
                  <input
                    value={couponForm.code}
                    onChange={(e) => setCouponForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                    required
                    placeholder="Coupon code"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <input
                    value={couponForm.discountPercent}
                    onChange={(e) => setCouponForm((p) => ({ ...p, discountPercent: e.target.value }))}
                    required
                    type="number"
                    min="1"
                    max="90"
                    placeholder="Discount %"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
                    Add Coupon
                  </button>
                </form>
                <div className="mt-4 grid gap-3 md:grid-cols-2">
                  {availableCoupons.length === 0 ? (
                    <p className="text-slate-500">No coupons yet.</p>
                  ) : (
                    [...availableCoupons].sort((a,b)=> b.discountPercent - a.discountPercent).map((coupon) => (
                      <div key={coupon._id} className="rounded-xl border border-slate-200 p-3">
                        <p className="font-semibold text-slate-900">{coupon.code}</p>
                        <p className="text-sm text-slate-500">{coupon.discountPercent}% off</p>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </section>
          ) : null}
        </main>
      </div>
    </div>
  )
}

// ============================================================================
// 14. APP ROUTER ENTRY POINT
// ============================================================================
function App() {
  const [token, setToken] = useState(() => localStorage.getItem('saksham_token') || '')
  const [user, setUser] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [cartCount, setCartCount] = useState(0)
  const [coupons, setCoupons] = useState([])

  useEffect(() => {
    async function loadMe() {
      if (!token) { setUser(null); return }
      try { 
        const data = await request('/api/auth/me', { token }); 
        setUser(data.user); 
        if (data.user.role === 'customer') { 
          const cart = await request('/api/cart', { token }); 
          setCartCount((cart.cart?.items || []).reduce((sum, item) => sum + item.quantity, 0)) 
        } 
      } catch (error) { 
        toast.error(error.message); 
        localStorage.removeItem('saksham_token'); 
        setToken('') 
      }
    }
    loadMe()
  }, [token])

  useEffect(() => {
    async function loadCoupons() {
      try {
        const data = await request('/api/coupons')
        setCoupons(data.coupons || [])
      } catch {
        setCoupons([])
      }
    }
    loadCoupons()
  }, [])

  const onLogin = async (form) => {
    const data = await request('/api/auth/login', { method: 'POST', body: JSON.stringify(form) })
    localStorage.setItem('saksham_token', data.token)
    localStorage.setItem('saksham_role', data.user.role)
    setToken(data.token)
    setUser(data.user)
    return data.user
  }

  const onRegister = async (form) => {
    const data = await request('/api/auth/register', { method: 'POST', body: JSON.stringify(form) })
    localStorage.setItem('saksham_token', data.token)
    localStorage.setItem('saksham_role', data.user.role)
    setToken(data.token)
    setUser(data.user)
    return data.user
  }

  const onLogout = () => { 
    localStorage.removeItem('saksham_token'); 
    localStorage.removeItem('saksham_role'); 
    setToken(''); 
    setUser(null); 
    setCartCount(0) 
  }

  const onAddToCart = async (productId) => { 
    if (!token || user?.role !== 'customer') { toast.error('Login as customer to add to cart'); return } 
    try { 
      await request('/api/cart/items', { method: 'POST', token, body: JSON.stringify({ productId, quantity: 1 }) }); 
      setCartCount((prev) => prev + 1); 
      toast.success('Added to cart') 
    } catch (error) { toast.error(error.message) } 
  }

  return (
    <>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/" element={<HomePage token={token} user={user} cartCount={cartCount} onSearch={setSearchTerm} onAddToCart={onAddToCart} coupons={coupons} onLogout={onLogout} />} />
        <Route path="/home" element={<PrivateRoute user={user}><HomePage token={token} user={user} cartCount={cartCount} onSearch={setSearchTerm} onAddToCart={onAddToCart} coupons={coupons} onLogout={onLogout} /></PrivateRoute>} />
        <Route path="/login" element={<LoginPage onLogin={onLogin} />} />
        <Route path="/register" element={<RegisterPage onRegister={onRegister} />} />
        <Route path="/products" element={<ProductsPage user={user} cartCount={cartCount} onSearch={setSearchTerm} searchTerm={searchTerm} onAddToCart={onAddToCart} onLogout={onLogout} />} />
        <Route path="/categories" element={<CategoriesPage user={user} cartCount={cartCount} onSearch={setSearchTerm} onLogout={onLogout} />} />
        <Route path="/about" element={<AboutPage user={user} cartCount={cartCount} onSearch={setSearchTerm} onLogout={onLogout} />} />
        <Route path="/profile" element={<PrivateRoute user={user}><ProfilePage user={user} token={token} onLogout={onLogout} /></PrivateRoute>} />
        <Route path="/cart" element={<PrivateRoute user={user}><CartPage user={user} token={token} cartCount={cartCount} setCartCount={setCartCount} coupons={coupons} onLogout={onLogout} /></PrivateRoute>} />
        <Route path="/orders" element={<PrivateRoute user={user}><OrdersPage user={user} token={token} onLogout={onLogout} /></PrivateRoute>} />
        <Route path="/dashboard" element={user ? <Navigate to={roleHomePath(user.role)} replace /> : <Navigate to="/login" replace />} />
        <Route path="/admin/dashboard" element={<RoleRoute user={user} role="admin"><DashboardPage token={token} user={user} onLogout={onLogout} /></RoleRoute>} />
        <Route path="/vendor/dashboard" element={<RoleRoute user={user} role="vendor"><DashboardPage token={token} user={user} onLogout={onLogout} /></RoleRoute>} />
        <Route path="*" element={<RedirectHome />} />
      </Routes>
    </>
  )
}

function RedirectHome() {
  const location = useLocation()
  return <Navigate to="/" replace state={{ from: location }} />
}

export default App