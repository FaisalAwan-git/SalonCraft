import React from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';

interface ProtectedRouteProps {
  children?: React.ReactNode;
  roles?: UserRole[];
}

/**
 * ProtectedRoute — works in two modes:
 *   1. As a layout wrapper (no children): renders <Outlet /> if authenticated
 *   2. As a guard wrapper (with children): renders children if role passes
 */
export default function ProtectedRoute({ children, roles }: ProtectedRouteProps) {
  const { isAuthenticated, user, loading } = useAuth();
  const location = useLocation();

  // Show nothing while auth is being restored from localStorage
  if (loading) return null;

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (roles && user && !roles.includes(user.role)) {
    // Redirect to appropriate home based on role
    const roleHome: Record<string, string> = {
      SUPER_ADMIN: '/admin',
      OWNER:       '/dashboard',
      SALON_OWNER: '/dashboard',
      STAFF:       '/dashboard',
      CUSTOMER:    '/dashboard',
    };
    return <Navigate to={roleHome[user.role] || '/dashboard'} replace />;
  }

  // Layout mode (Outlet) or guard mode (children)
  return children ? <>{children}</> : <Outlet />;
}
