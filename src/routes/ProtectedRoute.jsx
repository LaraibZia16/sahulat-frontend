import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function getHomePathForRole(role) {
  if (role === 'Admin') return '/admin/dashboard';
  if (role === 'Provider') return '/provider/dashboard';
  return '/dashboard';
}

export function ProtectedRoute({ children, allowedRoles = [] }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC]">
        <div className="w-full max-w-md space-y-3 p-6">
          <div className="h-8 w-40 animate-pulse rounded-lg bg-slate-200" />
          <div className="h-32 w-full animate-pulse rounded-xl bg-slate-200" />
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }

  return children;
}
