import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import Navbar from '../components/Navbar';
import { BackButton } from '../components/Shared';
import { request } from '../utils/api';

export default function ProfilePage({ user, token, onLogout }) {
  const [form, setForm] = useState({
    name: user?.name || '',
    disabilityType: user?.disabilityType || '',
    userType: user?.userType || 'individual',
    shopName: user?.shopName || '',
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  if (!user) return <Navigate to="/login" replace />;

  const save = async (event) => {
    event.preventDefault();
    setLoading(true);
    try {
      await request('/api/user/profile', {
        method: 'PATCH',
        token,
        body: JSON.stringify(form),
      });
      toast.success('Profile updated');
    } catch (error) {
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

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
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" placeholder="Name" />
            {user.role === 'customer' ? (
              <>
                <select value={form.userType} onChange={(e) => setForm({ ...form, userType: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500">
                  <option value="individual">Individual</option>
                  <option value="family">Family</option>
                  <option value="ngo">NGO</option>
                </select>
                <select value={form.disabilityType} onChange={(e) => setForm({ ...form, disabilityType: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500">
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
              <input value={form.shopName} onChange={(e) => setForm({ ...form, shopName: e.target.value })} className="rounded-xl border border-slate-200 px-3 py-3 text-base outline-none focus:ring-2 focus:ring-blue-500" placeholder="Shop Name" />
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