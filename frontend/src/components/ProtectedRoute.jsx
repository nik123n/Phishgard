import { Navigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';

const ProtectedRoute = ({ children, requiredRole }) => {
  const user = JSON.parse(localStorage.getItem('user') || 'null');
  
  // Check token exists
  if (!user?.token) {
    return <Navigate to="/login" replace />;
  }
  
  // Decode and validate token
  let decoded;
  try {
    decoded = jwtDecode(user.token);
  } catch {
    // Invalid token
    localStorage.removeItem('user');
    return <Navigate to="/login" replace />;
  }

  const now = new Date().getTime() / 1000;

  // Check expiration
  if (decoded.exp && decoded.exp < now) {
    localStorage.removeItem('user');
    return <Navigate to="/login" replace />;
  }

  // Check role-based access
  if (requiredRole && decoded.role !== requiredRole) {
    // Redirect based on actual role
    if (decoded.role === 'Security Analyst') {
      return <Navigate to="/admin-dashboard" replace />;
    }
    return <Navigate to="/user-portal" replace />;
  }

  return children;
};

export default ProtectedRoute;
