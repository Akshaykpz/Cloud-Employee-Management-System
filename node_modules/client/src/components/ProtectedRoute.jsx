import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { getHomePath, getStoredUser, isAuthenticated } from '../services/auth';

export default function ProtectedRoute({ allowedRoles = [] }) {
  const location = useLocation();
  const user = getStoredUser();

  if (!isAuthenticated()) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user?.role)) {
    return <Navigate to={getHomePath(user)} replace />;
  }

  return <Outlet />;
}
