import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ShoppingCart, Star } from 'lucide-react';
import Navbar from '../components/Navbar';
import { ProductSkeleton, ProductImage } from '../components/Shared';
import { request } from '../utils/api';
import { fallbackProducts } from '../config';

export default function HomePage({ token, user, cartCount, onSearch, onAddToCart, onSponsorProduct, coupons, onLogout }) {
  const [products, setProducts] = useState([]);
  const [recommended, setRecommended] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // This hook securely handles routing when the card is clicked
  const navigate = useNavigate();
  
  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const data = await request('/api/products');
        const fetched = data.products || [];
        const finalProducts = fetched.length ? fetched.slice(0, 8) : fallbackProducts.slice(0, 8);
        setProducts(finalProducts.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''))));
        setError('');
      } catch (err) {
        setProducts([...fallbackProducts].slice(0, 8).sort((a, b) => String(a.name).localeCompare(String(b.name))));
        setError('');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  useEffect(() => {
    async function loadRecommendations() {
      if (!token || !user?.disabilityType) {
        setRecommended([]);
        return;
      }
      try {
        const data = await request('/api/products/recommended', { token });
        const fetched = data.products || [];
        const finalRecs = fetched.length ? fetched : fallbackProducts.slice(0, 4);
        setRecommended(finalRecs.sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''))));
      } catch {
        setRecommended([...fallbackProducts].slice(0, 4).sort((a, b) => String(a.name).localeCompare(String(b.name))));
      }
    }
    loadRecommendations();
  }, [token, user?.disabilityType]);

  // Function to render the perfect clickable card matching your screenshot
  const renderProductCard = (product) => {
    const originalPrice = Math.round(product.price * 1.3); // Fake original price for UI
    const randomReviews = Math.floor(product.price % 100) + 20; // Fake review count

    return (
      <div 
        key={product._id} 
        onClick={() => navigate(`/product/${product._id}`)}
        className="group relative flex cursor-pointer flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 transition-all hover:shadow-md hover:ring-[#10b981]"
      >
        {/* Grey Image Container */}
        <div className="flex h-56 items-center justify-center bg-[#F8F9FA] p-6">
          <ProductImage src={product.imageUrl} alt={product.name} className="h-full w-full object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-105" />
        </div>

        {/* Text Content */}
        <div className="flex flex-1 flex-col p-5">
          <h3 className="line-clamp-2 text-[17px] font-semibold text-[#10b981] leading-snug">{product.name}</h3>
          
          <div className="mt-2 flex items-center gap-1.5 text-sm">
            <Star className="fill-amber-400 text-amber-400" size={16} />
            <span className="font-bold text-slate-700">{product.rating || 4.5}</span>
            <span className="text-slate-400">({randomReviews})</span>
          </div>

          <div className="mt-4 flex items-end gap-2 pb-2">
            <span className="text-xl font-bold text-slate-900">₹{product.price.toLocaleString('en-IN')}</span>
            <span className="text-sm font-medium text-slate-400 line-through">₹{originalPrice.toLocaleString('en-IN')}</span>
          </div>
        </div>

        {/* Square Teal Cart Button at Bottom Right */}
        <div 
          onClick={(e) => {
            e.stopPropagation(); // CRITICAL: Stops the click from triggering the card navigation
            onAddToCart(product._id);
          }} 
          className="absolute bottom-5 right-5 flex h-10 w-10 items-center justify-center rounded-lg bg-[#10b981] text-white shadow-sm transition-transform hover:bg-[#059669] hover:scale-105 active:scale-95"
          title="Add to Cart"
        >
          <ShoppingCart size={18} />
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} cartCount={cartCount} onSearch={onSearch} onLogout={onLogout} />
      <main className="mx-auto max-w-7xl space-y-12 px-4 py-8">
        <section className="rounded-2xl bg-gradient-to-r from-blue-50 to-white p-10 shadow-sm">
          <h1 className="text-4xl font-bold tracking-tight text-slate-900 md:text-5xl">Assistive Products for Everyone</h1>
          <p className="mt-4 max-w-2xl text-lg text-slate-600">Discover trusted mobility, hearing, vision, therapy, and daily living products from verified vendors.</p>
          <div className="mt-6 flex gap-3">
            <Link to="/products" className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white shadow hover:bg-blue-700 transition-colors">Shop Now</Link>
            <Link to="/categories" className="rounded-xl border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-700 hover:bg-slate-50 transition-colors">Explore Categories</Link>
          </div>
        </section>
        
        <section>
          <h2 className="mb-5 text-2xl font-bold text-slate-900">Featured Products</h2>
          {error ? <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">{error}</div> : null}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {loading ? Array.from({ length: 8 }).map((_, idx) => <ProductSkeleton key={idx} />) : null}
            {!loading && products.length === 0 ? (
              <div className="col-span-full rounded-xl border border-slate-200 bg-white p-8 text-center text-slate-500">No products available yet.</div>
            ) : null}
            {!loading && products.map(renderProductCard)}
          </div>
        </section>

        {recommended.length > 0 && (
          <section>
            <h2 className="mb-5 text-2xl font-bold text-slate-900">Recommended For You</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {recommended.map(renderProductCard)}
            </div>
          </section>
        )}

        <section>
          <h2 className="mb-4 text-2xl font-bold text-slate-900">Coupons & Offers</h2>
          <div className="grid gap-3 md:grid-cols-3">
            {coupons.length === 0 ? (
              <div className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200 text-slate-500">No active offers</div>
            ) : (
              [...coupons].sort((a, b) => b.discountPercent - a.discountPercent).map((coupon) => (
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
  );
}