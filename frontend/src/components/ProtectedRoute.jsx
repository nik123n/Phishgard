import { Navigate } from 'react-router-dom';
import { jwtDecode } from 'jwt-decode';
import { useState } from 'react';

const getRouteAccess = (requiredRole) => {
  const user = JSON.parse(localStorage.getItem('user') || 'null');

  if (!user?.token) {
    return { redirectTo: '/login', isAllowed: false };
  }

  try {
    const decoded = jwtDecode(user.token);
    const now = Date.now() / 1000;

    if (decoded.exp && decoded.exp < now) {
      localStorage.removeItem('user');
      return { redirectTo: '/login', isAllowed: false };
    }

    if (requiredRole && decoded.role !== requiredRole) {
      return {
        redirectTo: decoded.role === 'Security Analyst' ? '/admin-dashboard' : '/user-portal',
        isAllowed: false,
      };
    }

    return { redirectTo: null, isAllowed: true };
  } catch {
    localStorage.removeItem('user');
    return { redirectTo: '/login', isAllowed: false };
  }
};

const ProtectedRoute = ({ children, requiredRole }) => {
  const [{ redirectTo, isAllowed }] = useState(() => getRouteAccess(requiredRole));

  if (redirectTo) {
    return <Navigate to={redirectTo} replace />;
  }

  return isAllowed ? children : null;
};

export default ProtectedRoute;
