import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * ProtectedRoute – Wraps routes that require authentication.
 * Optional `allowedRoles` array restricts access to specific user roles.
 */
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <p className="loading-text">Checking authentication…</p>;
  }

  if (!isAuthenticated) {
    // Redirect to login, preserving the intended destination
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user?.role)) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem' }}>
        <h2 style={{ color: 'var(--danger)' }}>403 – Access Denied</h2>
        <p style={{ color: 'var(--muted)', marginTop: '0.5rem' }}>
          You do not have permission to view this page.
        </p>
      </div>
    );
  }

  return children;
};

export default ProtectedRoute;
