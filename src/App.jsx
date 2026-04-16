import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import toast, { Toaster } from 'react-hot-toast'
import { Bell, Box, LayoutGrid, Search, Settings, ShoppingCart, Store, Users } from 'lucide-react'

const API_BASE = import.meta.env.VITE_API_BASE_URL || ''
const fallbackCategories = ['Mobility', 'Hearing', 'Vision', 'Therapy', 'Daily Living']
const dashboardNav = [
  { key: 'dashboard', label: 'Dashboard', icon: LayoutGrid },
  { key: 'products', label: 'Products', icon: Box },
  { key: 'orders', label: 'Orders', icon: ShoppingCart },
  { key: 'users', label: 'Users', icon: Users, adminOnly: true },
  { key: 'vendors', label: 'Vendors', icon: Store, adminOnly: true },
  { key: 'settings', label: 'Settings', icon: Settings },
]

function networkMessage(error) {
  if (error instanceof TypeError) {
    return 'Cannot reach API. From the project root run: npm run dev:all — or in a second terminal: cd backend && npm run dev (with .env inside backend/).'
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
        throw new Error(
          'API server is not running (proxy 502). Start the backend on port 5000: cd backend, put your .env file there, then npm run dev — or from project root: npm run dev:all',
        )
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

function PrivateRoute({ user, children }) {
  if (!user) return <Navigate to="/login" replace />
  return children
}

function RoleRoute({ user, role, children }) {
  if (!user) return <Navigate to="/login" replace />
  if (user.role !== role) return <Navigate to={roleHomePath(user.role)} replace />
  return children
}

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
        <Link to="/orders" className="relative rounded-lg border border-slate-200 p-2">
          <ShoppingCart size={18} />
          <span className="absolute -right-2 -top-2 rounded-full bg-blue-600 px-1.5 text-xs text-white">{cartCount}</span>
        </Link>
      </div>
    </header>
  )
}

function ProductSkeleton() {
  return <div className="animate-pulse rounded-xl border border-slate-200 bg-white p-4 shadow-sm"><div className="h-36 rounded-lg bg-slate-200" /><div className="mt-3 h-4 w-3/4 rounded bg-slate-200" /><div className="mt-2 h-4 w-1/3 rounded bg-slate-200" /><div className="mt-4 h-9 rounded-lg bg-slate-200" /></div>
}

function HomePage({ token, user, cartCount, onSearch, onAddToCart, onSponsorProduct, coupons, onLogout }) {
  const [products, setProducts] = useState([])
  const [recommended, setRecommended] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      try {
        const data = await request('/api/products')
        setProducts((data.products || []).slice(0, 8))
        setError('')
      } catch (err) {
        setError(err.message)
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
        setRecommended(data.products || [])
      } catch {
        setRecommended([])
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
          <div className="mt-6 flex gap-3"><Link to="/products" className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white shadow">Shop Now</Link><Link to="/categories" className="rounded-xl border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-700">Explore Categories</Link></div>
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
                <div key={product._id} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                  <img src={product.imageUrl || 'https://placehold.co/400x240?text=Saksham+Product'} alt={product.name} className="h-36 w-full rounded-lg object-cover" />
                  <h3 className="mt-3 font-semibold text-slate-900">{product.name}</h3>
                  <p className="text-sm text-slate-500">{product.category}</p>
                  <div className="mt-2 flex items-center justify-between">
                    <span className="text-lg font-bold text-blue-700">Rs. {product.price}</span>
                    <span className="text-sm text-amber-500">★ {product.rating || 4.5}</span>
                  </div>
                  <button onClick={() => onAddToCart(product._id)} className="mt-4 w-full rounded-xl bg-slate-900 px-3 py-2 text-sm font-semibold text-white">Add to Cart</button>
                  <button onClick={() => onSponsorProduct(product._id)} className="mt-2 w-full rounded-xl border border-blue-600 px-3 py-2 text-sm font-semibold text-blue-700">Sponsor Product</button>
                </div>
              ))}
          </div>
        </section>

        {recommended.length > 0 ? (
          <section>
            <h2 className="mb-5 text-2xl font-bold text-slate-900">Recommended For Your Disability Profile</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {recommended.slice(0, 4).map((product) => (
                <article key={product._id} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                  <p className="font-semibold">{product.name}</p>
                  <p className="text-sm text-slate-500">{product.category}</p>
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
              coupons.map((coupon) => (
                <div key={coupon._id} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
                  <p className="font-bold text-blue-700">{coupon.code}</p>
                  <p className="text-sm text-slate-600">{coupon.discountPercent}% off</p>
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  )
}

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
  return <div className="mx-auto flex min-h-screen max-w-md items-center px-4"><form onSubmit={submit} className="w-full rounded-2xl bg-white p-8 shadow-lg ring-1 ring-slate-200"><button type="button" onClick={() => navigate('/')} className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-700">← Back</button><h1 className="text-3xl font-bold text-slate-900">Login</h1><p className="mt-1 text-slate-500">Access your Saksham Store account</p><div className="mt-3 rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-700"><p className="font-semibold">Admin quick login</p><p>Email: admin@sakshamstore.com</p><p>Password: ChangeMe123</p><button type="button" className="mt-2 rounded-lg border border-blue-300 px-3 py-1.5 text-xs font-semibold hover:bg-blue-100" onClick={() => setForm({ email: 'admin@sakshamstore.com', password: 'ChangeMe123' })}>Use Admin Credentials</button></div><div className="mt-6 space-y-3"><input required type="email" value={form.email} placeholder="Email" className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))} /><input required type="password" value={form.password} placeholder="Password" className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))} /></div><button disabled={loading} className="mt-5 w-full rounded-xl bg-slate-900 px-4 py-3 text-base font-semibold text-white">{loading ? 'Signing in...' : 'Login'}</button><p className="mt-4 text-sm text-slate-600">New user? <Link to="/register" className="font-semibold text-blue-600">Register</Link></p></form></div>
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

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} cartCount={cartCount} onSearch={onSearch} onLogout={onLogout} />
      <main className="mx-auto max-w-7xl px-4 py-8">
        <h1 className="text-3xl font-bold text-slate-900">Assistive Categories</h1>
        {error ? <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div> : null}
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {loading ? Array.from({ length: 6 }).map((_, idx) => <div key={idx} className="animate-pulse rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200"><div className="h-5 w-1/2 rounded bg-slate-200" /><div className="mt-3 h-4 w-4/5 rounded bg-slate-200" /></div>) : null}
          {!loading && shown.map((cat) => (
            <article key={cat._id} className="rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
              <h3 className="text-xl font-semibold text-slate-900">{cat.name}</h3>
              <p className="mt-2 text-slate-600">{cat.description || `Specialized assistive devices designed for ${String(cat.name).toLowerCase()} support.`}</p>
            </article>
          ))}
        </div>
      </main>
    </div>
  )
}

function AboutPage({ user, cartCount, onSearch, onLogout }) {
  return <div className="min-h-screen bg-slate-50"><Navbar user={user} cartCount={cartCount} onSearch={onSearch} onLogout={onLogout} /><main className="mx-auto max-w-5xl space-y-6 px-4 py-8"><section className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200"><h1 className="text-3xl font-bold text-slate-900">About Saksham Store</h1><p className="mt-4 text-slate-600">Saksham Store is a disability-first marketplace that provides mobility, hearing, vision, therapy, and daily-living products for people affected by disability or accidents.</p></section></main></div>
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
            <button disabled={loading} className="rounded-xl bg-slate-900 px-4 py-3 text-base font-semibold text-white">
              {loading ? 'Saving...' : 'Edit Profile'}
            </button>
            <button type="button" onClick={() => { onLogout(); navigate('/home') }} className="rounded-xl border border-slate-200 px-4 py-3 text-base font-semibold">
              Logout
            </button>
          </form>
        </section>
      </main>
    </div>
  )
}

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

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} cartCount={0} onSearch={() => {}} onLogout={onLogout} />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <BackButton />
        <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
          <h1 className="text-2xl font-bold text-slate-900">My Orders</h1>
          {error ? <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div> : null}
          {loading ? (
            <div className="mt-4 space-y-3">
              {Array.from({ length: 4 }).map((_, idx) => (
                <div key={idx} className="h-12 animate-pulse rounded bg-slate-100" />
              ))}
            </div>
          ) : orders.length === 0 ? (
            <p className="mt-4 text-slate-500">No orders yet.</p>
          ) : (
            <div className="mt-4 overflow-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="py-2">Order</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Date</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order._id} className="border-b border-slate-100">
                      <td className="py-2">{order._id.slice(-8)}</td>
                      <td>Rs. {order.finalAmount || order.totalAmount}</td>
                      <td>{order.orderStatus || order.paymentStatus}</td>
                      <td>{new Date(order.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

function ProductsPage({ user, cartCount, onSearch, searchTerm, onAddToCart, onLogout }) {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  useEffect(() => {
    async function load() {
      setLoading(true)
      try { const data = await request('/api/products'); const all = data.products || []; const filtered = searchTerm ? all.filter((p) => `${p.name} ${p.description}`.toLowerCase().includes(searchTerm.toLowerCase())) : all; setProducts(filtered); setError('') } catch (err) { setError(err.message) } finally { setLoading(false) }
    }
    load()
  }, [searchTerm])
  return <div className="min-h-screen bg-slate-50"><Navbar user={user} cartCount={cartCount} onSearch={onSearch} onLogout={onLogout} /><main className="mx-auto max-w-7xl px-4 py-8"><h1 className="text-3xl font-bold text-slate-900">All Products</h1>{error ? <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div> : null}<div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{loading ? Array.from({ length: 8 }).map((_, idx) => <ProductSkeleton key={idx} />) : null}{!loading && products.length === 0 ? <div className="col-span-full rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">No products found.</div> : null}{!loading && products.map((product) => <div key={product._id} className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200"><img src={product.imageUrl || 'https://placehold.co/400x240?text=Product'} alt={product.name} className="h-36 w-full rounded-lg object-cover" /><h3 className="mt-3 font-semibold text-slate-900">{product.name}</h3><p className="line-clamp-2 text-sm text-slate-500">{product.description}</p><div className="mt-3 flex items-center justify-between"><span className="font-bold text-blue-700">Rs. {product.price}</span><button className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white" onClick={() => onAddToCart(product._id)}>Add</button></div></div>)}</div></main></div>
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

  // admin
  const [pendingVendors, setPendingVendors] = useState([])
  const [pendingProducts, setPendingProducts] = useState([])
  const [adminCategories, setAdminCategories] = useState([])
  const [categoryForm, setCategoryForm] = useState({ name: '', description: '' })
  const [categoryLoading, setCategoryLoading] = useState(false)

  // customer
  const [recommendedProducts, setRecommendedProducts] = useState([])
  const [paymentMethod, setPaymentMethod] = useState('COD')
  const [availableCoupons, setAvailableCoupons] = useState([])
  const [selectedCoupon, setSelectedCoupon] = useState('')
  const [couponForm, setCouponForm] = useState({ code: '', discountPercent: '' })
  const [openProfileMenu, setOpenProfileMenu] = useState(false)

  // vendor/admin product manager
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
            ) : orders.length === 0 ? (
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
                    {orders.map((order) => (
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
                  {(availableCategories.length ? availableCategories : fallbackCategories.map((name) => ({ _id: name, name }))).map((c) => (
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
                <input
                  value={productForm.imageUrl}
                  onChange={(e) => setProductForm((p) => ({ ...p, imageUrl: e.target.value }))}
                  placeholder="Image URL (optional)"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  value={productForm.disabilityTags}
                  onChange={(e) => setProductForm((p) => ({ ...p, disabilityTags: e.target.value }))}
                  placeholder="Disability tags (comma separated)"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-blue-500"
                />

                <div className="md:col-span-2 flex flex-wrap gap-2">
                  <button className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white">
                    {editingProductId ? 'Update Product' : 'Create Product'}
                  </button>
                  {editingProductId ? (
                    <button
                      type="button"
                      onClick={clearProductForm}
                      className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold"
                    >
                      Cancel Edit
                    </button>
                  ) : null}
                </div>
              </form>

              <div className="mt-6 grid gap-3 md:grid-cols-2">
                {myProducts.length === 0 ? (
                  <p className="text-slate-500">No products yet.</p>
                ) : (
                  myProducts.map((p) => (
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
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => removeProduct(p._id)}
                            className="rounded-lg bg-rose-600 px-3 py-2 text-sm font-semibold text-white"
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
                  className="mt-4 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
                >
                  Place Order
                </button>
              </article>
              <article className="rounded-xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
                <h3 className="text-lg font-semibold text-slate-900">Sponsorship & Coupons</h3>
                <p className="mt-2 text-sm text-slate-600">
                  Sponsorships and support offers help disabled users receive products at reduced cost.
                </p>
                <div className="mt-4 rounded-lg bg-emerald-50 p-3 text-emerald-700">
                  Sponsor Wallet: Rs. 1,500 available
                </div>
                <div className="mt-3 rounded-lg bg-blue-50 p-3 text-blue-700">
                  Coupon: SAKSHAM20 applied (20% discount eligible products)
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
              {pendingVendors.length === 0 ? (
                <p className="text-slate-500">No pending vendors.</p>
              ) : (
                pendingVendors.map((vendor) => (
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
              {pendingProducts.length === 0 ? (
                <p className="text-slate-500">No pending products.</p>
              ) : (
                pendingProducts.map((product) => (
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
                {adminCategories.length === 0 ? (
                  <p className="text-slate-500">No categories yet.</p>
                ) : (
                  adminCategories.map((cat) => (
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
                    availableCoupons.map((coupon) => (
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

function App() {
  const [token, setToken] = useState(() => localStorage.getItem('saksham_token') || '')
  const [user, setUser] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [cartCount, setCartCount] = useState(0)
  const [coupons, setCoupons] = useState([])
  useEffect(() => {
    async function loadMe() {
      if (!token) { setUser(null); return }
      try { const data = await request('/api/auth/me', { token }); setUser(data.user); if (data.user.role === 'customer') { const cart = await request('/api/cart', { token }); setCartCount((cart.cart?.items || []).reduce((sum, item) => sum + item.quantity, 0)) } } catch (error) { toast.error(error.message); localStorage.removeItem('saksham_token'); setToken('') }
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
  const onLogout = () => { localStorage.removeItem('saksham_token'); localStorage.removeItem('saksham_role'); setToken(''); setUser(null); setCartCount(0) }
  const onAddToCart = async (productId) => { if (!token || user?.role !== 'customer') { toast.error('Login as customer to add to cart'); return } try { await request('/api/cart/items', { method: 'POST', token, body: JSON.stringify({ productId, quantity: 1 }) }); setCartCount((prev) => prev + 1); toast.success('Added to cart') } catch (error) { toast.error(error.message) } }

  const onSponsorProduct = async (productId) => {
    if (!token || user?.role !== 'customer') {
      toast.error('Login as customer to sponsor')
      return
    }
    const beneficiaryName = window.prompt('Beneficiary name for sponsorship')
    if (!beneficiaryName) return
    try {
      await request('/api/sponsorships', {
        method: 'POST',
        token,
        body: JSON.stringify({ productId, beneficiaryName, amount: 500 }),
      })
      toast.success('Sponsorship recorded')
    } catch (error) {
      toast.error(error.message)
    }
  }

  return (
    <>
      <Toaster position="top-right" />
      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              token={token}
              user={user}
              cartCount={cartCount}
              onSearch={setSearchTerm}
              onAddToCart={onAddToCart}
              onSponsorProduct={onSponsorProduct}
              coupons={coupons}
              onLogout={onLogout}
            />
          }
        />
        <Route
          path="/home"
          element={
            <PrivateRoute user={user}>
              <HomePage
                token={token}
                user={user}
                cartCount={cartCount}
                onSearch={setSearchTerm}
                onAddToCart={onAddToCart}
                onSponsorProduct={onSponsorProduct}
                coupons={coupons}
                onLogout={onLogout}
              />
            </PrivateRoute>
          }
        />
        <Route path="/login" element={<LoginPage onLogin={onLogin} />} />
        <Route path="/register" element={<RegisterPage onRegister={onRegister} />} />
        <Route
          path="/products"
          element={
            <ProductsPage
              user={user}
              cartCount={cartCount}
              onSearch={setSearchTerm}
              searchTerm={searchTerm}
              onAddToCart={onAddToCart}
              onLogout={onLogout}
            />
          }
        />
        <Route
          path="/categories"
          element={<CategoriesPage user={user} cartCount={cartCount} onSearch={setSearchTerm} onLogout={onLogout} />}
        />
        <Route
          path="/about"
          element={<AboutPage user={user} cartCount={cartCount} onSearch={setSearchTerm} onLogout={onLogout} />}
        />
        <Route path="/profile" element={<PrivateRoute user={user}><ProfilePage user={user} token={token} onLogout={onLogout} /></PrivateRoute>} />
        <Route path="/orders" element={<PrivateRoute user={user}><OrdersPage user={user} token={token} onLogout={onLogout} /></PrivateRoute>} />
        <Route path="/dashboard" element={user ? <Navigate to={roleHomePath(user.role)} replace /> : <Navigate to="/login" replace />} />
        <Route
          path="/admin/dashboard"
          element={
            <RoleRoute user={user} role="admin">
              <DashboardPage token={token} user={user} onLogout={onLogout} />
            </RoleRoute>
          }
        />
        <Route
          path="/vendor/dashboard"
          element={
            <RoleRoute user={user} role="vendor">
              <DashboardPage token={token} user={user} onLogout={onLogout} />
            </RoleRoute>
          }
        />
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
