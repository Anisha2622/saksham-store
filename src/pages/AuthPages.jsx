import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { roleHomePath } from '../components/Shared';

export function LoginPage({ onLogin }) {
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventDefault();
    if (!form.email || !form.password) return toast.error('Email and password are required');
    setLoading(true);
    try {
      const loggedInUser = await onLogin(form);
      toast.success('Welcome back!');
      navigate(roleHomePath(loggedInUser.role), { replace: true });
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-md items-center px-4">
      <form onSubmit={submit} className="w-full rounded-2xl bg-white p-8 shadow-lg ring-1 ring-slate-200">
        <button type="button" onClick={() => navigate('/')} className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-700">← Back</button>
        <h1 className="text-3xl font-bold text-slate-900">Login</h1>
        <p className="mt-1 text-slate-500">Access your Saksham Store account</p>
        <div className="mt-6 space-y-3">
          <input required type="email" value={form.email} placeholder="Email" className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input required type="password" value={form.password} placeholder="Password" className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <button disabled={loading} className="mt-5 w-full rounded-xl bg-slate-900 px-4 py-3 text-base font-semibold text-white hover:bg-slate-800">{loading ? 'Signing in...' : 'Login'}</button>
        <p className="mt-4 text-sm text-slate-600">New user? <Link to="/register" className="font-semibold text-blue-600">Register</Link></p>
      </form>
    </div>
  );
}

export function RegisterPage({ onRegister }) {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', role: 'customer', userType: 'individual', disabilityType: '', shopName: '' });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const submit = async (event) => {
    event.preventDefault();
    if (!form.name || !form.email || !form.password || !form.confirmPassword) {
      return toast.error('Please fill all required fields');
    }
    if (form.password !== form.confirmPassword) {
      return toast.error('Password and confirm password must match');
    }
    if (form.role === 'vendor' && !form.shopName.trim()) {
      return toast.error('Shop name is required for vendor');
    }
    setLoading(true);
    try {
      const payload = { ...form };
      delete payload.confirmPassword;
      const registered = await onRegister(payload);
      toast.success('Registration complete');
      navigate(roleHomePath(registered.role), { replace: true });
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-lg items-center px-4">
      <form onSubmit={submit} className="w-full rounded-2xl bg-white p-8 shadow-lg ring-1 ring-slate-200">
        <button type="button" onClick={() => navigate('/login')} className="mb-4 inline-flex items-center gap-2 text-sm font-semibold text-blue-700">← Back to Login</button>
        <h1 className="text-3xl font-bold text-slate-900">Register</h1>
        <p className="mt-1 text-slate-500">Customers and vendors can create an account.</p>
        <div className="mt-6 space-y-3">
          <input required placeholder="Full name" className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input required type="email" placeholder="Email" className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input required type="password" placeholder="Password" className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <input required type="password" placeholder="Confirm Password" className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} />
          
          <select className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="customer">Customer</option>
            <option value="vendor">Vendor</option>
          </select>
          
          {form.role === 'customer' ? (
            <select className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" onChange={(e) => setForm({ ...form, userType: e.target.value })}>
              <option value="individual">Individual</option>
              <option value="family">Family</option>
              <option value="ngo">NGO</option>
            </select>
          ) : null}
          
          {form.role === 'vendor' ? (
            <input placeholder="Shop Name" className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" onChange={(e) => setForm({ ...form, shopName: e.target.value })} />
          ) : null}
          
          <select className="w-full rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" onChange={(e) => setForm({ ...form, disabilityType: e.target.value })}>
            <option value="">Disability Type (optional)</option>
            <option value="legs">Legs</option>
            <option value="hands">Hands</option>
            <option value="eyes">Eyes</option>
            <option value="ears">Ears</option>
            <option value="accident">Accident</option>
          </select>
        </div>
        <button disabled={loading} className="mt-5 w-full rounded-xl bg-slate-900 px-4 py-3 text-base font-semibold text-white">{loading ? 'Creating...' : 'Register'}</button>
      </form>
    </div>
  );
}