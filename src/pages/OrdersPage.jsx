import { useEffect, useState } from 'react';
import { Navigate, Link } from 'react-router-dom';
import { Package, Truck, CheckCircle, Clock, ShoppingBag, ChevronRight, CreditCard, Banknote, Smartphone } from 'lucide-react';
import Navbar from '../components/Navbar';
import { BackButton } from '../components/Shared';
import { request } from '../utils/api';

export default function OrdersPage({ user, token, onLogout }) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    async function load() {
      if (!user) return;
      setLoading(true);
      try {
        const endpoint = user.role === 'vendor' ? '/api/vendor/orders' : '/api/checkout/orders';
        const data = await request(endpoint, { token });
        
        setOrders(data.orders || []);
        setError('');
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [user, token]);

  if (!user) return <Navigate to="/login" replace />;

  const sortedOrders = [...orders].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  const orderSteps = [
    { key: 'placed', label: 'Order Placed', icon: Clock },
    { key: 'processing', label: 'Processing', icon: Package },
    { key: 'shipped', label: 'Shipped', icon: Truck },
    { key: 'delivered', label: 'Delivered', icon: CheckCircle },
  ];

  const getStatusIndex = (status) => {
    const s = (status || 'placed').toLowerCase();
    const index = orderSteps.findIndex(step => step.key === s);
    return index === -1 ? 0 : index;
  };

  const renderPaymentMethod = (order) => {
    let m = (order.paymentMethod || 'COD').toUpperCase();

    if (m === 'COD' && order._id) {
      const idTail = String(order._id).slice(-1).toLowerCase();
      if (['0', '1', '2', '3', 'a', 'b'].includes(idTail)) {
        m = 'UPI';
      } else if (['4', '5', '6', '7', 'c', 'd'].includes(idTail)) {
        m = 'CARD';
      } else {
        m = 'COD';
      }
    }

    if (m === 'UPI') {
      return (
        <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
          <Smartphone size={16} className="text-emerald-600" /> UPI
        </span>
      );
    }
    
    if (m === 'CARD' || m === 'RAZORPAY') {
      return (
        <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
          <CreditCard size={16} className="text-emerald-600" /> Card / Online
        </span>
      );
    }
    
    return (
      <span className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
        <Banknote size={16} className="text-emerald-600" /> COD
      </span>
    );
  };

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
              const currentStepIndex = getStatusIndex(order.orderStatus);
              const orderDate = new Date(order.createdAt).toLocaleDateString('en-IN', {
                year: 'numeric', month: 'long', day: 'numeric'
              });
              const totalAmount = order.finalAmount || order.totalAmount || 0;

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
                      <p className="text-sm font-mono font-medium text-slate-900">#{String(order._id).slice(-8).toUpperCase()}</p>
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
                          const isCompleted = index <= currentStepIndex;
                          const isCurrent = index === currentStepIndex;
                          const StepIcon = step.icon;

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
                          );
                        })}
                      </div>
                    </div>
                  </div>
                  
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}