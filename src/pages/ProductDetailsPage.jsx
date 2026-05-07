import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ShoppingCart, Star, ShieldCheck, Tag, Heart, Store, ChevronLeft } from 'lucide-react';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import { ProductImage } from '../components/Shared';
import { request } from '../utils/api';
import { fallbackProducts } from '../config';

export default function ProductDetailsPage({ user, token, cartCount, onSearch, onAddToCart, onSponsorProduct, onLogout }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchProduct() {
      setLoading(true);
      try {
        const data = await request('/api/products');
        const allProducts = data.products || fallbackProducts;
        const foundProduct = allProducts.find(p => String(p._id) === String(id));
        
        if (foundProduct) {
          setProduct(foundProduct);
        } else {
          setProduct(fallbackProducts.find(p => String(p._id) === String(id)));
        }
      } catch (err) {
        setProduct(fallbackProducts.find(p => String(p._id) === String(id)));
      } finally {
        setLoading(false);
      }
    }
    fetchProduct();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar user={user} cartCount={cartCount} onSearch={onSearch} onLogout={onLogout} />
        <main className="mx-auto max-w-7xl px-4 py-8 animate-pulse">
          <div className="grid gap-8 md:grid-cols-2">
            <div className="h-[400px] rounded-2xl bg-slate-200"></div>
            <div className="space-y-4">
              <div className="h-8 w-3/4 rounded bg-slate-200"></div>
              <div className="h-6 w-1/4 rounded bg-slate-200"></div>
              <div className="h-24 w-full rounded bg-slate-200"></div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar user={user} cartCount={cartCount} onSearch={onSearch} onLogout={onLogout} />
        <main className="mx-auto flex max-w-7xl flex-col items-center justify-center px-4 py-20 text-center">
          <h1 className="text-3xl font-bold text-slate-900">Product Not Found</h1>
          <p className="mt-2 text-slate-500">The item you are looking for does not exist or has been removed.</p>
          <button onClick={() => navigate('/products')} className="mt-6 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white">Back to Shop</button>
        </main>
      </div>
    );
  }

  const sellerName = product.vendor?.shopName || product.vendor?.name || 'Saksham Official Store';
  const isApproved = product.isApproved !== false;

  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} cartCount={cartCount} onSearch={onSearch} onLogout={onLogout} />
      
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-3 text-sm text-slate-500">
          <button onClick={() => navigate(-1)} className="hover:text-blue-600 inline-flex items-center gap-1 font-medium">
            <ChevronLeft size={16} /> Back
          </button>
          <span className="mx-3 text-slate-300">|</span>
          <Link to="/" className="hover:text-blue-600">Home</Link>
          <span className="mx-2">/</span>
          <Link to={`/products?category=${product.category}`} className="hover:text-blue-600">{product.category}</Link>
        </div>
      </div>

      <main className="mx-auto max-w-7xl px-4 py-8">
        <div className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-slate-200 md:p-8 lg:p-10">
          <div className="grid gap-10 lg:grid-cols-2">
            
            {/* Left Side: Image */}
            <div className="flex justify-center">
              <div className="overflow-hidden rounded-2xl border border-slate-100 bg-slate-50 p-2 w-full">
                <ProductImage src={product.imageUrl} alt={product.name} className="w-full object-contain rounded-xl aspect-square" />
              </div>
            </div>

            {/* Right Side: Details */}
            <div className="flex flex-col justify-center">
              
              <div className="mb-2 flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700">
                  <Tag size={12} /> {product.category}
                </span>
                {isApproved && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                    <ShieldCheck size={12} /> Verified Quality
                  </span>
                )}
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">{product.name}</h1>
              
              <div className="mt-4 flex items-center gap-4">
                <div className="flex items-center gap-1 text-amber-500">
                  <Star size={18} className="fill-current" />
                  <Star size={18} className="fill-current" />
                  <Star size={18} className="fill-current" />
                  <Star size={18} className="fill-current" />
                  <Star size={18} className="fill-current text-slate-200" />
                  <span className="ml-2 text-sm font-medium text-slate-600">4.5 (24 reviews)</span>
                </div>
              </div>

              <div className="mt-6 border-y border-slate-100 py-6">
                <p className="text-4xl font-extrabold text-blue-700">Rs. {product.price}</p>
                <p className="mt-2 text-sm text-slate-500">Inclusive of all taxes.</p>
              </div>

              {/* Vendor Information Box */}
              <div className="mt-6 rounded-xl border border-blue-100 bg-blue-50/50 p-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-blue-700">
                    <Store size={20} />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Sold & Fulfilled by</p>
                    <p className="text-sm font-bold text-slate-900">{sellerName}</p>
                  </div>
                </div>
              </div>

              {/* Full Description */}
              <div className="mt-8">
                <h3 className="text-lg font-bold text-slate-900">About this product</h3>
                <div className="mt-3 text-slate-600 leading-relaxed whitespace-pre-wrap">
                  {product.description}
                </div>
              </div>

              {product.disabilityTags && product.disabilityTags.length > 0 && (
                <div className="mt-6">
                  <h4 className="text-sm font-bold text-slate-900 mb-2">Suitable For:</h4>
                  <div className="flex flex-wrap gap-2">
                    {product.disabilityTags.map((tag, idx) => (
                      <span key={idx} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-600">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="mt-10 flex flex-col sm:flex-row gap-4">
                <button 
                  onClick={() => onAddToCart(product._id)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-slate-900 px-8 py-4 text-base font-bold text-white shadow-sm hover:bg-slate-800 hover:-translate-y-0.5 transition-all"
                >
                  <ShoppingCart size={20} /> Add to Cart
                </button>

                {onSponsorProduct && (
                  <button 
                    onClick={() => onSponsorProduct(product._id)}
                    className="flex flex-1 items-center justify-center gap-2 rounded-xl border-2 border-emerald-600 bg-white px-8 py-4 text-base font-bold text-emerald-700 hover:bg-emerald-50 hover:-translate-y-0.5 transition-all"
                  >
                    <Heart size={20} className="fill-emerald-100" /> Sponsor Item
                  </button>
                )}
              </div>

              {product.stock < 5 && (
                <p className="mt-4 text-center text-sm font-medium text-rose-600">
                  Hurry! Only {product.stock} items left in stock.
                </p>
              )}

            </div>
          </div>
        </div>
      </main>
    </div>
  );
}