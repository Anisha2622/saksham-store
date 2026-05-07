import Navbar from '../components/Navbar';

export default function AboutPage({ user, cartCount, onSearch, onLogout }) {
  return (
    <div className="min-h-screen bg-slate-50">
      <Navbar user={user} cartCount={cartCount} onSearch={onSearch} onLogout={onLogout} />
      <main className="mx-auto max-w-5xl space-y-6 px-4 py-8">
        <section className="rounded-2xl bg-white p-8 shadow-sm ring-1 ring-slate-200">
          <h1 className="text-3xl font-bold text-slate-900">About Saksham Store</h1>
          <p className="mt-4 text-slate-600">Saksham Store is a disability-first marketplace that provides mobility, hearing, vision, therapy, and daily-living products for people affected by disability or accidents.</p>
        </section>
      </main>
    </div>
  )
}