import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ShoppingCart } from 'lucide-react';

export default function Navbar({ user, cartCount, onSearch, onLogout }) {
  const [term, setTerm] = useState('');
  const [openMenu, setOpenMenu] = useState(false);
  const navigate = useNavigate();

  const submit = (event) => {
    event.preventDefault();
    onSearch(term);
    navigate('/products');
  };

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
              {String(user.name || 'User')}
            </button>
            {openMenu && (
              <div className="absolute right-0 mt-2 w-44 rounded-xl border border-slate-200 bg-white p-1 shadow-lg">
                {user && (user.role === 'admin' || user.role === 'vendor') ? (
                  <Link to="/dashboard" className="block rounded-lg px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-slate-100" onClick={() => setOpenMenu(false)}>Dashboard</Link>
                ) : null}
                <Link to="/profile" className="block rounded-lg px-3 py-2 text-sm hover:bg-slate-100" onClick={() => setOpenMenu(false)}>Profile</Link>
                <Link to="/orders" className="block rounded-lg px-3 py-2 text-sm hover:bg-slate-100" onClick={() => setOpenMenu(false)}>My Orders</Link>
                <button onClick={() => { setOpenMenu(false); onLogout(); navigate('/home'); }} className="block w-full rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-100">Logout</button>
              </div>
            )}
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
  );
}