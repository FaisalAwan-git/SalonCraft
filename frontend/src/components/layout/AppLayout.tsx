import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Scissors, LayoutDashboard, Calendar, Users, Briefcase,
  DollarSign, BarChart2, Settings, LogOut, Menu, X, ChevronRight, Shield,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import NotificationBell from '../notifications/NotificationBell';

interface NavItem {
  label: string;
  to:    string;
  icon:  React.ReactNode;
  roles: string[];
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard',    to: '/dashboard',      icon: <LayoutDashboard className="w-5 h-5" />, roles: ['OWNER', 'SALON_OWNER', 'STAFF'] },
  { label: 'Appointments', to: '/appointments',   icon: <Calendar className="w-5 h-5" />,        roles: ['OWNER', 'SALON_OWNER'] },
  { label: 'Staff',        to: '/staff',          icon: <Users className="w-5 h-5" />,           roles: ['OWNER', 'SALON_OWNER'] },
  { label: 'Services',     to: '/services',       icon: <Briefcase className="w-5 h-5" />,       roles: ['OWNER', 'SALON_OWNER'] },
  { label: 'Commissions',  to: '/commissions',    icon: <DollarSign className="w-5 h-5" />,      roles: ['OWNER', 'SALON_OWNER'] },
  { label: 'Analytics',    to: '/analytics',      icon: <BarChart2 className="w-5 h-5" />,       roles: ['OWNER', 'SALON_OWNER'] },
  // Customer
  { label: 'Dashboard',    to: '/dashboard',      icon: <LayoutDashboard className="w-5 h-5" />, roles: ['CUSTOMER'] },
  { label: 'Find Salons',  to: '/salons',         icon: <Scissors className="w-5 h-5" />,        roles: ['CUSTOMER'] },
  { label: 'My Bookings',  to: '/bookings',       icon: <Calendar className="w-5 h-5" />,        roles: ['CUSTOMER'] },
  // Admin
  { label: 'Admin Portal', to: '/admin',          icon: <Shield className="w-5 h-5" />,          roles: ['SUPER_ADMIN'] },
];

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const role = user?.role || '';
  const visibleNav = NAV_ITEMS.filter(item => item.roles.includes(role));
  // De-dupe by label+to
  const uniqueNav = visibleNav.filter((item, idx, arr) => arr.findIndex(x => x.to === item.to) === idx);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex">
      {/* Sidebar */}
      <>
        {/* Mobile overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-30 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        <aside className={`fixed inset-y-0 left-0 z-40 w-64 bg-white border-r border-gray-200 flex flex-col transition-transform duration-300 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}>
          {/* Logo */}
          <div className="flex items-center gap-3 px-5 py-5 border-b border-gray-100">
            <div className="w-9 h-9 bg-purple-700 rounded-xl flex items-center justify-center">
              <Scissors className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="font-bold text-gray-900 text-lg leading-none">SalonCraft</span>
              <p className="text-xs text-gray-400 mt-0.5">{role}</p>
            </div>
            <button className="ml-auto lg:hidden" onClick={() => setSidebarOpen(false)}>
              <X className="w-5 h-5 text-gray-400" />
            </button>
          </div>

          {/* Nav */}
          <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
            {uniqueNav.map(item => {
              const active = location.pathname === item.to || location.pathname.startsWith(item.to + '/');
              return (
                <Link
                  key={item.to + item.label}
                  to={item.to}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                    active
                      ? 'bg-purple-700 text-white shadow-sm'
                      : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                  }`}
                >
                  {item.icon}
                  {item.label}
                  {active && <ChevronRight className="w-4 h-4 ml-auto opacity-70" />}
                </Link>
              );
            })}
          </nav>

          {/* Profile + Settings at bottom */}
          <div className="px-3 py-4 border-t border-gray-100 space-y-1">
            <Link
              to="/profile"
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                location.pathname === '/profile' ? 'bg-purple-700 text-white' : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              <Settings className="w-5 h-5" />
              Profile & Settings
            </Link>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-red-600 hover:bg-red-50 transition-colors"
            >
              <LogOut className="w-5 h-5" />
              Sign Out
            </button>
          </div>

          {/* User summary */}
          <div className="px-4 pb-4">
            <div className="flex items-center gap-3 px-3 py-3 bg-gray-50 rounded-xl">
              <div className="w-8 h-8 rounded-full bg-purple-200 flex items-center justify-center flex-shrink-0 text-sm font-bold text-purple-700">
                {user?.firstName?.[0]?.toUpperCase()}{user?.lastName?.[0]?.toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">{user?.firstName} {user?.lastName}</p>
                <p className="text-xs text-gray-500 truncate">{user?.email}</p>
              </div>
            </div>
          </div>
        </aside>
      </>

      {/* Main content */}
      <div className="flex-1 lg:ml-64 flex flex-col min-w-0">
        {/* Top bar */}
        <header className="sticky top-0 z-20 bg-white border-b border-gray-200 px-4 py-3 flex items-center gap-3">
          <button
            onClick={() => setSidebarOpen(true)}
            className="lg:hidden p-2 rounded-xl text-gray-500 hover:bg-gray-100 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* Breadcrumb */}
          <div className="flex-1 min-w-0">
            <h2 className="text-sm font-medium text-gray-500 truncate">
              {uniqueNav.find(n => location.pathname === n.to || location.pathname.startsWith(n.to + '/'))?.label || 'SalonCraft'}
            </h2>
          </div>

          {/* Right side */}
          <div className="flex items-center gap-2">
            <NotificationBell />
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-gray-50 rounded-xl">
              <div className="w-6 h-6 rounded-full bg-purple-200 flex items-center justify-center text-xs font-bold text-purple-700">
                {user?.firstName?.[0]?.toUpperCase()}
              </div>
              <span className="text-sm font-medium text-gray-700">{user?.firstName}</span>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
