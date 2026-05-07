import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { request } from '../utils/api';
import { fallbackCategories } from '../config';

const categoryUI = {
  'Mobility': { icon: '♿', label: 'Mobility Aids', desc: 'Wheelchairs, walkers, crutches & more' },
  'Hearing': { icon: '🦻', label: 'Hearing Support', desc: 'Hearing aids, sound amplifiers & accessories' },
  'Vision': { icon: '👁️', label: 'Vision Support', desc: 'Braille devices, magnifiers & reading aids' },
  'Therapy': { icon: '🏥', label: 'Therapy & Rehabilitation', desc: 'Therapy tools, exercise equipment & aids' },
  'Daily Living': { icon: '🏠', label: 'Daily Living Aids', desc: 'Adaptive utensils, smart devices & more' },
};

export default function CategoriesPage({ user, cartCount, onSearch, onLogout }) {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const data = await request('/api/categories');
        setCategories(data.categories || []);
        setError('');
      } catch (err) {
        setCategories([]);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const shown = categories.length ? categories : fallbackCategories.map((name) => ({ _id: name, name, description: '' }));
  const sortedCategories = [...shown].sort((a, b) => String(a.name || '').localeCompare(String(b.name || '')));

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