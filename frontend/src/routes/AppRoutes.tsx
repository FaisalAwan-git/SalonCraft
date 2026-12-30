import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';
import ProtectedRoute from './ProtectedRoute';
import AppLayout from '../components/layout/AppLayout';
import { LoadingScreen } from '../components/common/LoadingScreen';
import { useAuth } from '../context/AuthContext';

// Public pages — eager loaded
import { LandingPage }  from '../pages/landing/LandingPage';
import { LoginPage }    from '../pages/auth/LoginPage';
import { RegisterPage } from '../pages/auth/RegisterPage';
import ForgotPasswordPage from '../pages/auth/ForgotPasswordPage';
import ResetPasswordPage from '../pages/auth/ResetPasswordPage';

// Lazy-loaded pages
const CustomerDashboard = lazy(() => import('../pages/customer/CustomerDashboard'));
const SalonDiscovery    = lazy(() => import('../pages/customer/SalonDiscovery'));
const SalonDetailPage   = lazy(() => import('../pages/customer/SalonDetailPage'));
const BookingPage       = lazy(() => import('../pages/customer/BookingPage'));
const OwnerDashboard    = lazy(() => import('../pages/owner/OwnerDashboard'));
const StaffDashboard    = lazy(() => import('../pages/staff/StaffDashboard'));
const StaffPage         = lazy(() => import('../pages/owner/StaffPage'));
const ServicesPage      = lazy(() => import('../pages/owner/ServicesPage'));
const AppointmentsPage  = lazy(() => import('../pages/owner/AppointmentsPage'));
const CommissionsPage   = lazy(() => import('../pages/owner/CommissionsPage'));
const AnalyticsPage     = lazy(() => import('../pages/owner/AnalyticsPage'));
const AdminPortal       = lazy(() => import('../pages/admin/AdminPortal'));
const ProfilePage       = lazy(() => import('../pages/ProfilePage'));
const CreateSalonPage   = lazy(() => import('../pages/owner/CreateSalonPage'));

const Lazy = ({ children }: { children: React.ReactNode }) => (
  <Suspense fallback={<LoadingScreen />}>{children}</Suspense>
);

/** Wraps protected pages in the sidebar shell */
function AppLayoutWrapper() {
  return (
    <AppLayout>
      <Outlet />
    </AppLayout>
  );
}

/** Role-aware dashboard selector */
function RoleDashboard() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === 'SUPER_ADMIN') return <Navigate to="/admin" replace />;
  if (user.role === 'STAFF') return <StaffDashboard />;
  if (user.role === 'SALON_OWNER' || user.role === 'OWNER') return <OwnerDashboard />;
  return <CustomerDashboard />;
}

export default function AppRoutes() {
  return (
    <Routes>
      {/* ─── Public ─────────────────────────────────────────────────────── */}
      <Route path="/"         element={<LandingPage />} />
      <Route path="/login"    element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      {/* Public salon pages (no login needed to browse) */}
      <Route path="/salons" element={<Lazy><SalonDiscovery /></Lazy>} />
      <Route path="/salons/:salonId" element={<Lazy><SalonDetailPage /></Lazy>} />

      {/* ─── Protected ──────────────────────────────────────────────────── */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayoutWrapper />}>

          {/* Role-aware dashboard */}
          <Route path="/dashboard" element={<Lazy><RoleDashboard /></Lazy>} />

          {/* Shared */}
          <Route path="/profile" element={<Lazy><ProfilePage /></Lazy>} />
          <Route path="/owner/create-salon" element={<ProtectedRoute roles={['SALON_OWNER']}><Lazy><CreateSalonPage /></Lazy></ProtectedRoute>} />
          <Route path="/appointments" element={<ProtectedRoute roles={['OWNER', 'SALON_OWNER', 'SUPER_ADMIN']}><Lazy><AppointmentsPage /></Lazy></ProtectedRoute>} />
          <Route path="/commissions"  element={<ProtectedRoute roles={['OWNER', 'SALON_OWNER', 'SUPER_ADMIN']}><Lazy><CommissionsPage /></Lazy></ProtectedRoute>} />

          {/* Customer */}
          <Route
            path="/salons/:salonId/book"
            element={
              <ProtectedRoute roles={['CUSTOMER']}>
                <Lazy><BookingPage /></Lazy>
              </ProtectedRoute>
            }
          />
          <Route
            path="/bookings"
            element={
              <ProtectedRoute roles={['CUSTOMER']}>
                <Lazy><CustomerDashboard /></Lazy>
              </ProtectedRoute>
            }
          />

          {/* Owner */}
          <Route
            path="/staff"
            element={
              <ProtectedRoute roles={['SALON_OWNER', 'OWNER', 'SUPER_ADMIN']}>
                <Lazy><StaffPage /></Lazy>
              </ProtectedRoute>
            }
          />
          <Route
            path="/services"
            element={
              <ProtectedRoute roles={['SALON_OWNER', 'OWNER', 'SUPER_ADMIN']}>
                <Lazy><ServicesPage /></Lazy>
              </ProtectedRoute>
            }
          />
          <Route
            path="/analytics"
            element={
              <ProtectedRoute roles={['SALON_OWNER', 'OWNER', 'SUPER_ADMIN']}>
                <Lazy><AnalyticsPage /></Lazy>
              </ProtectedRoute>
            }
          />

          {/* Admin */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute roles={['SUPER_ADMIN']}>
                <Lazy><AdminPortal /></Lazy>
              </ProtectedRoute>
            }
          />
        </Route>
      </Route>

      {/* Catch-all */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
