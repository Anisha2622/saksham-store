import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';

export function roleHomePath(role) {
  if (role === 'admin') return '/admin/dashboard';
  if (role === 'vendor') return '/vendor/dashboard';
  return '/home';
}

export function PrivateRoute({ user, children }) {
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

export function RoleRoute({ user, role, children }) {
  if (!user) return <Navigate to="/login" replace />;
  if (user.role !== role) return <Navigate to={roleHomePath(user.role)} replace />;
  return children;
}

export function ProductSkeleton() {
  return (
    <div className="animate-pulse rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="h-36 rounded-lg bg-slate-200" />
      <div className="mt-3 h-4 w-3/4 rounded bg-slate-200" />
      <div className="mt-2 h-4 w-1/3 rounded bg-slate-200" />
      <div className="mt-4 h-9 rounded-lg bg-slate-200" />
    </div>
  );
}

export function BackButton() {
  const navigate = useNavigate();
  return (
    <button
      onClick={() => navigate(-1)}
      className="mb-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold hover:bg-slate-50"
    >
      ← Back
    </button>
  );
}

export function ProductImage({ src, alt, className = "h-36 w-full rounded-lg object-cover" }) {
  const [error, setError] = useState(false);
  
  const safeSrc = String(src || '');
  const isValidUrl = safeSrc.startsWith('http://') || safeSrc.startsWith('https://') || safeSrc.startsWith('data:image');
  
  const safeText = String(alt || 'Product').substring(0, 22).replace(/[^a-zA-Z0-9 ]/g, '');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" viewBox="0 0 400 240"><rect width="100%" height="100%" fill="#f1f5f9"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="system-ui, sans-serif" font-size="18" font-weight="600" fill="#64748b">${safeText}</text></svg>`;
  const fallbackSrc = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

  return (
    <img
      src={isValidUrl && !error ? safeSrc : fallbackSrc}
      alt={safeText}
      className={className}
      onError={() => setError(true)} 
    />
  );
}

// Error Boundary to prevent blank white screens
export class GlobalError extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
          <div className="w-full max-w-xl rounded-2xl bg-white p-8 shadow-lg ring-1 ring-red-100">
            <h2 className="text-2xl font-bold text-red-600 mb-4">UI Rendering Error</h2>
            <p className="text-slate-600 mb-4">The application encountered a rendering issue.</p>
            <div className="bg-red-50 text-red-800 p-4 rounded-lg font-mono text-sm overflow-auto">
              {this.state.error?.toString()}
            </div>
            <button onClick={() => window.location.reload()} className="mt-6 bg-slate-900 text-white px-5 py-2.5 rounded-lg text-sm font-semibold hover:bg-slate-800">
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}