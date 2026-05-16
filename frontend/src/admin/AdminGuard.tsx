import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../store/authStore';

function AdminGuard() {
  const { isAuthenticated, user } = useAuthStore();
  const token = localStorage.getItem('access_token');

  if (!isAuthenticated || !token) {
    return <Navigate to="/login" replace />;
  }

  if (!user || user.role !== 'admin') {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export default AdminGuard;
