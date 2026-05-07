import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Filter, ShoppingCart, Star } from 'lucide-react';
import Navbar from '../components/Navbar';
import { ProductSkeleton, ProductImage } from '../components/Shared';
import { request } from '../utils/api';
import { fallbackProducts, fallbackCategories } from '../config';

export default function ProductsPage({ user, cartCount, onSearch, searchTerm, onAddToCart, onLogout }) {
  const [products, setProducts] = useState([]);
  const [allCategories, setAllCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sortBy, setSortBy] = useState('name_asc');
  
  const [searchParams] = useSearchParams();
  const categoryFilter = searchParams.get('category');
  
  // 1. This hook handles the click navigation
  const navigate = useNavigate();

  useEffect(() => {
    async function load() {
      setLoading(true);
      try { 
        const [prodData, catData] = await Promise.all([
          request('/api/products').catch(() => ({ products: fallbackProducts })),
          request('/api/categories').catch(() => ({ categories: [] }))
        ]);

        const all = prodData.products?.length ? prodData.products : fallbackProducts; 
        const cats = catData.categories?.length ? catData.categories : fallbackCategories.map(name => ({ _id: name, name }));
        setAllCategories(cats);
        
        const filtered = all.filter((p) => {
          return searchTerm ? `${p.name || ''} ${p.description || ''}`.toLowerCase().includes(searchTerm.toLowerCase()) : true;
        });
        
        setProducts(filtered); 
        setError('');
      } catch (err) { 
        setError(err.message);
      } finally { 
        setLoading(false);
      }
    }
    load();
  }, [searchTerm]);

  useEffect(() => {
    if (!loading && categoryFilter) {
      setTimeout(() => {
        const element = document.getElementById(`category-${categoryFilter}`);
        if (element) {
          const y = element.getBoundingClientRect().top + window.scrollY - 100;
          window.scrollTo({ top: y, behavior: 'smooth' });
        }
      }, 100);
    }
  }, [loading, categoryFilter]);

  const groupedProducts = useMemo(() => {
    const groups = products.reduce((acc, p) => {
      const cat = p.category || 'Uncategorized';
      if (!acc[cat]) acc[cat] = [];
      acc[cat].push(p);
      return acc;
    }, {});

    Object.keys(groups).forEach(cat => {
      groups[cat].sort((a, b) => {
        if (sortBy === 'name_asc') return String(a.name || '').localeCompare(String(b.name || ''));
        if (sortBy === 'name_desc') return String(b.name || '').localeCompare(String(a.name || ''));
        if (sortBy === 'price_asc') return (a.price || 0) - (b.price || 0);
        if (sortBy === 'price_desc') return (b.price || 0) - (a.price || 0);
        return 0;
      });
    });

    return Object.entries(groups).sort(([catA], [catB]) => String(catA).localeCompare(String(catB)));
  }, [products, sortBy]);

  const scrollToCategory = (catName) => {
    const element = document.getElementById(`category-${catName}`);
    if (element) {
      const y = element.getBoundingClientRect().top + window.scrollY - 100;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  // Rendering the beautiful clickable card
  const renderProductCard = (product) => {
    const originalPrice = Math.round(product.price * 1.3); // Fake original price
    const randomReviews = Math.floor(product.price % 100) + 20;

    return (
      <div 
        key={product._id} 
        onClick={() => navigate(`/product/${product._id}`)} // This triggers the navigation
        className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition-all hover:shadow-md hover:ring-[#10b981]"
      >
        {/* Grey Image Container (Matches Screenshot) */}
        <div className="flex h-52 items-center justify-center bg-[#F8F9FA] p-6">
          <ProductImage src={product.imageUrl} alt={product.name} className="h-full w-full object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-105" />
        </div>

        {/* Text Content */}
        <div className="flex flex-1 flex-col p-5">
          {/* Teal Product Name */}
          <h3 className="line-clamp-2 text-base font-medium text-[#10b981] leading-snug">{product.name}</h3>
          
          <div className="mt-2 flex items-center gap-1.5 text-sm">
            <Star className="fill-amber-400 text-amber-400" size={14} />
            <span className="font-semibold text-slate-700">{product.rating || 4.5}</span>
            <span className="text-slate-400">({randomReviews})</span>
          </div>

          <div className="mt-4 flex items-end justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold text-slate-900">₹{product.price.toLocaleString('en-IN')}</span>
              <span className="text-sm font-medium text-slate-400 line-through">₹{originalPrice.toLocaleString('en-IN')}</span>
            </div>
            
            {/* Square Teal Add Button */}
            <button 
              onClick={(e) => {
                e.stopPropagation(); // 2. Prevents navigating when adding to cart
                onAddToCart(product._id);
              }} 
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#10b981] text-white shadow-sm transition-transform hover:bg-[#059669] active:scale-95"
              title="Add to Cart"
            >
              <ShoppingCart size={18} />
            </button>
          </div>
        </div>
      </div>
    );
  };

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
            
            {loading && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {Array.from({ length: 8 }).map((_, idx) => <ProductSkeleton key={idx} />)}
              </div>
            )}

            {!loading && products.length === 0 && (
              <div className="col-span-full rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">
                No products found.
              </div>
            )}
            
            {!loading && products.length > 0 && (
              <div className="space-y-12">
                {groupedProducts.map(([category, prods]) => (
                  <div key={category} id={`category-${category}`} className="scroll-mt-28">
                    <h2 className="text-2xl font-bold text-slate-900 mb-5 pb-2 border-b border-slate-200 flex items-center justify-between">
                      {category}
                      <span className="text-sm font-normal text-slate-500 bg-slate-100 px-3 py-1 rounded-full">{prods.length} items</span>
                    </h2>
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {prods.map(renderProductCard)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}