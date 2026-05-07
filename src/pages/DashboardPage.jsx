import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Bell, Search } from 'lucide-react';
import { request } from '../utils/api';
import { dashboardNav, fallbackCategories } from '../config';

export default function DashboardPage({ token, user, onLogout }) {
  const [tab, setTab] = useState('dashboard');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalOrders: 0,
    totalRevenue: 0,
    totalUsers: 0,
    totalProducts: 0,
  });
  const [orders, setOrders] = useState([]);

  // admin
  const [pendingVendors, setPendingVendors] = useState([]);
  const [pendingProducts, setPendingProducts] = useState([]);
  const [adminCategories, setAdminCategories] = useState([]);
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '' });
  const [categoryLoading, setCategoryLoading] = useState(false);

  // customer
  const [recommendedProducts, setRecommendedProducts] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [availableCoupons, setAvailableCoupons] = useState([]);
  const [selectedCoupon, setSelectedCoupon] = useState('');
  const [couponForm, setCouponForm] = useState({ code: '', discountPercent: '', description: '' });
  const [openProfileMenu, setOpenProfileMenu] = useState(false);

  // vendor/admin product manager
  const [availableCategories, setAvailableCategories] = useState([]);
  const [myProducts, setMyProducts] = useState([]);
  const [productForm, setProductForm] = useState({
    name: '',
    description: '',
    category: '',
    price: '',
    stock: '',
    imageUrl: '',
    disabilityTags: '',
  });
  const [editingProductId, setEditingProductId] = useState('');

  const navigate = useNavigate();
  const menu = useMemo(
    () => dashboardNav.filter((item) => !item.adminOnly || user?.role === 'admin'),
    [user?.role],
  );

  async function refreshCategories() {
    const data = await request('/api/categories', { token });
    setAvailableCategories(data.categories || []);
    if (user?.role === 'admin') setAdminCategories(data.categories || []);
  }

  async function refreshCoupons() {
    const data = await request('/api/coupons');
    setAvailableCoupons(data.coupons || []);
  }

  async function refreshMyProducts() {
    if (user?.role !== 'vendor' && user?.role !== 'admin') return;
    const data = await request('/api/products/mine/list', { token });
    setMyProducts(data.products || []);
    setStats((prev) => ({ ...prev, totalProducts: (data.products || []).length }));
  }

  useEffect(() => {
    async function loadData() {
      if (!user) return;
      setLoading(true);
      try {
        if (user.role === 'admin') {
          const [analytics, recent, vendors, products] = await Promise.all([
            request('/api/admin/analytics', { token }),
            request('/api/admin/orders/recent', { token }),
            request('/api/admin/vendors/pending', { token }),
            request('/api/admin/products/pending', { token }),
          ]);
          setStats(analytics.analytics);
          setOrders(recent.orders || []);
          setPendingVendors(vendors.vendors || []);
          setPendingProducts(products.products || []);
          await refreshCategories();
          await refreshCoupons();
          await refreshMyProducts();
        } else if (user.role === 'customer') {
          const [myOrdersRes, recommendations] = await Promise.all([
            request('/api/checkout/orders', { token }),
            request('/api/products/recommended', { token }),
          ]);
          const totalRevenue = (myOrdersRes.orders || []).reduce(
            (sum, item) => sum + item.totalAmount,
            0,
          );
          setStats({
            totalOrders: myOrdersRes.orders?.length || 0,
            totalRevenue,
            totalUsers: 1,
            totalProducts: 0,
          });
          setOrders(myOrdersRes.orders || []);
          setRecommendedProducts(recommendations.products || []);
          await refreshCategories();
          await refreshCoupons();
        } else {
          const vendorOrders = await request('/api/vendor/orders', { token });
          await refreshCategories();
          await refreshCoupons();
          await refreshMyProducts();
          setOrders(vendorOrders.orders || []);
          setStats((prev) => ({
            ...prev,
            totalOrders: (vendorOrders.orders || []).length,
            totalRevenue: (vendorOrders.orders || []).reduce(
              (sum, order) => sum + (order.finalAmount || order.totalAmount || 0),
              0,
            ),
            totalUsers: 0,
          }));
        }
      } catch (error) {
        toast.error(error.message);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [token, user]);

  const approveVendor = async (id, status) => {
    try {
      await request(`/api/admin/vendors/${id}/approval`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ status }),
      });
      toast.success(`Vendor ${status}`);
      setPendingVendors((prev) => prev.filter((item) => item._id !== id));
    } catch (error) {
      toast.error(error.message);
    }
  };

  const approveProduct = async (id, isApproved) => {
    try {
      await request(`/api/admin/products/${id}/approval`, {
        method: 'PATCH',
        token,
        body: JSON.stringify({ isApproved }),
      });
      toast.success(isApproved ? 'Product approved' : 'Product rejected');
      setPendingProducts((prev) => prev.filter((item) => item._id !== id));
    } catch (error) {
      toast.error(error.message);
    }
  };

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
      });
      toast.success(`Order placed with ${paymentMethod}`);
    } catch (error) {
      toast.error(error.message);
    }
  };

  const createCategory = async (event) => {
    event.preventDefault();
    setCategoryLoading(true);
    try {
      const data = await request('/api/categories', {
        method: 'POST',
        token,
        body: JSON.stringify(categoryForm),
      });
      setAdminCategories((prev) =>
        [...prev, data.category].sort((a, b) => a.name.localeCompare(b.name)),
      );
      setAvailableCategories((prev) =>
        [...prev, data.category].sort((a, b) => a.name.localeCompare(b.name)),
      );
      setCategoryForm({ name: '', description: '' });
      toast.success('Category created');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setCategoryLoading(false);
    }
  };

  const deleteCategory = async (id) => {
    try {
      await request(`/api/categories/${id}`, { method: 'DELETE', token });
      setAdminCategories((prev) => prev.filter((c) => c._id !== id));
      setAvailableCategories((prev) => prev.filter((c) => c._id !== id));
      toast.success('Category deleted');
    } catch (error) {
      toast.error(error.message);
    }
  };

  const createCoupon = async (event) => {
    event.preventDefault();
    try {
      const data = await request('/api/coupons', {
        method: 'POST',
        token,
        body: JSON.stringify({
          code: couponForm.code,
          discountPercent: Number(couponForm.discountPercent),
          description: couponForm.description,
        }),
      });
      setAvailableCoupons((prev) => [data.coupon, ...prev]);
      setCouponForm({ code: '', discountPercent: '', description: '' });
      toast.success('Coupon created');
    } catch (error) {
      toast.error(error.message);
    }
  };

  const startEditProduct = (product) => {
    setEditingProductId(product._id);
    setTab('products');
    setProductForm({
      name: product.name || '',
      description: product.description || '',
      category: product.category || '',
      price: String(product.price ?? ''),
      stock: String(product.stock ?? ''),
      imageUrl: product.imageUrl || '',
      disabilityTags: (product.disabilityTags || []).join(', '),
    });
  };

  const clearProductForm = () => {
    setEditingProductId('');
    setProductForm({
      name: '',
      description: '',
      category: '',
      price: '',
      stock: '',
      imageUrl: '',
      disabilityTags: '',
    });
  };

  // AGGRESSIVE COMPRESSION TO FIX THE 413 PAYLOAD TOO LARGE ERROR
  const handleImageUpload = (e) => {
    const file = e.target.files[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) { 
        toast.error('Image is too large. Please select an image under 5MB.')
        return
      }
      
      toast.loading('Compressing image heavily to bypass limits...', { id: 'img-upload' });
      
      const reader = new FileReader()
      reader.onloadend = () => {
        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          
          // Ultra-small resize to guarantee it stays under the 100kb default limit
          const MAX_WIDTH = 300; 
          const MAX_HEIGHT = 300; 
          let width = img.width;
          let height = img.height;

          if (width > height && width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          } else if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }

          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);

          // Force 40% JPEG quality for massive string reduction
          const compressedBase64 = canvas.toDataURL('image/jpeg', 0.4);
          
          setProductForm((p) => ({ ...p, imageUrl: compressedBase64 }));
          toast.success('Image compressed successfully!', { id: 'img-upload' });
        };
        img.src = reader.result;
      }
      reader.readAsDataURL(file)
    }
  }

  const saveProduct = async (event) => {
    event.preventDefault();
    try {
      let finalDescription = productForm.description;
      if (user.role === 'vendor' && user.shopName && !finalDescription.includes(`Seller: ${user.shopName}`)) {
        finalDescription = `${finalDescription}\n\nSeller: ${user.shopName}`;
      }

      const payload = {
        name: productForm.name,
        description: finalDescription,
        category: productForm.category,
        price: Number(productForm.price),
        stock: Number(productForm.stock),
        imageUrl: productForm.imageUrl,
        isApproved: user.role === 'vendor' ? true : undefined,
        disabilityTags: productForm.disabilityTags
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };

      if (editingProductId) {
        await request(`/api/products/${editingProductId}`, {
          method: 'PATCH',
          token,
          body: JSON.stringify(payload),
        });
        toast.success('Product updated (may require re-approval)');
      } else {
        await request('/api/products', {
          method: 'POST',
          token,
          body: JSON.stringify(payload),
        });
        toast.success('Product created');
      }

      clearProductForm();
      await refreshMyProducts();
    } catch (error) {
      toast.error(error.message);
    }
  };

  const removeProduct = async (id) => {
    try {
      await request(`/api/products/${id}`, { method: 'DELETE', token });
      toast.success('Product deleted');
      await refreshMyProducts();
    } catch (error) {
      toast.error(error.message);
    }
  };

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
            const Icon = item.icon;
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
            );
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
              {user?.name || 'User'}
            </button>
            {openProfileMenu ? (
              <div className="absolute right-0 z-30 mt-2 w-44 rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
                <button
                  onClick={() => {
                    setOpenProfileMenu(false);
                    navigate('/profile');
                  }}
                  className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100"
                >
                  Profile Information
                </button>
                <button
                  onClick={() => {
                    setOpenProfileMenu(false);
                    navigate('/orders');
                  }}
                  className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100"
                >
                  My Orders
                </button>
                <button
                  onClick={() => {
                    setOpenProfileMenu(false);
                    onLogout();
                    navigate('/home');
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
                
                {/* UPLOAD SECTION */}
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Product Image (URL or Upload)</label>
                  <div className="flex gap-3 items-center">
                    <div className="flex-1">
                      {productForm.imageUrl && String(productForm.imageUrl).startsWith('data:image') ? (
                        <div className="flex items-center justify-between border border-emerald-200 bg-emerald-50 rounded-xl px-3 py-2">
                          <span className="text-sm text-emerald-700 font-medium truncate">Image compressed successfully</span>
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
                    
                    {/* Preview Thumbnail */}
                    {productForm.imageUrl && (String(productForm.imageUrl).startsWith('http://') || String(productForm.imageUrl).startsWith('https://') || String(productForm.imageUrl).startsWith('data:image')) && (
                      <img 
                        src={productForm.imageUrl} 
                        alt="Preview" 
                        className="h-10 w-14 shrink-0 rounded object-cover border border-slate-200 shadow-sm"
                        onError={(e) => e.target.style.display = 'none'}
                      />
                    )}
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-500">Paste an image link or upload directly from your phone/computer.</p>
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

              <div className="mt-8">
                {sortedMyProducts.length === 0 ? (
                  <p className="text-slate-500">No products yet.</p>
                ) : (
                  Object.entries(
                    sortedMyProducts.reduce((acc, p) => {
                      const cat = p.category || 'Uncategorized';
                      if (!acc[cat]) acc[cat] = [];
                      acc[cat].push(p);
                      return acc;
                    }, {})
                  ).sort(([catA], [catB]) => catA.localeCompare(catB)).map(([category, prods]) => (
                    <div key={category} className="mb-8">
                      <h4 className="text-lg font-bold text-slate-800 mb-4 border-b border-slate-200 pb-2">{category}</h4>
                      <div className="grid gap-3 md:grid-cols-2">
                        {prods.map((p) => (
                          <div key={p._id} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow-md transition-shadow">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="font-semibold text-slate-900">{p.name}</p>
                                <p className="text-sm text-slate-500">
                                  Rs. {p.price} • Stock {p.stock} •{' '}
                                  <span className={p.isApproved ? "text-emerald-600 font-medium" : "text-amber-600 font-medium"}>
                                    {p.isApproved ? 'Approved' : 'Pending'}
                                  </span>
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
                            <p className="mt-2 text-sm text-slate-600 line-clamp-2">{p.description}</p>
                          </div>
                        ))}
                      </div>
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
                  <input
                    value={couponForm.description}
                    onChange={(e) => setCouponForm((p) => ({ ...p, description: e.target.value }))}
                    placeholder="Description (optional)"
                    className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white md:col-span-3">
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
  );
}