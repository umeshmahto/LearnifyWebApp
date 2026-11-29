import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

export default function ProtectedRoute({ children, allowedRoles = [] }) {
  const { isAuthenticated, authReady, role } = useAuth();

  if (!authReady) {
    return (
      <div className="app-loading" role="status" aria-live="polite">
        <span className="loading-spinner" />
        <span>Preparing your workspace…</span>
      </div>
    );
  }

  if (!isAuthenticated) return <Navigate to="/login-panel" replace />;
  if (allowedRoles.length && !allowedRoles.includes(role)) return <Navigate to="/" replace />;
  return children;
}
