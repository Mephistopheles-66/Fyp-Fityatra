import React from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  CreditCard,
  FileText,
  Activity,
  Settings,
  CalendarCheck,
  Trophy,
  X
} from 'lucide-react';

const navigation = [
  { name: 'Dashboard', path: '/admin/dashboard', icon: LayoutDashboard },
  { name: 'Members', path: '/admin/members', icon: Users },
  { name: 'Subscriptions', path: '/admin/subscriptions', icon: CreditCard },
  { name: 'Attendance', path: '/admin/attendance', icon: CalendarCheck },
  { name: 'Gym Traffic', path: '/admin/traffic', icon: Activity },
  { name: 'Leaderboard', path: '/admin/leaderboard', icon: Trophy },
  { name: 'Articles', path: '/admin/articles', icon: FileText },
  { name: 'Settings', path: '/admin/settings', icon: Settings },
];

const Sidebar = ({ isOpen, isMobileOpen, onMobileClose }) => {
  const location = useLocation();

  return (
    <>
      {/* Desktop Sidebar */}
      <aside 
        className={`hidden lg:flex fixed top-0 left-0 h-full bg-white border-r border-secondary-200 flex-col z-30 transition-all duration-300 ${
          isOpen ? 'w-72' : 'w-20'
        }`}
      >
        {/* Logo */}
        <div className={`h-16 flex items-center border-b border-secondary-200 ${isOpen ? 'px-6' : 'px-4 justify-center'}`}>
          {isOpen ? (
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 bg-primary-600 rounded-xl flex items-center justify-center">
                <span className="text-white font-bold text-lg">F</span>
              </div>
              <div>
                <h1 className="text-lg font-bold text-secondary-900">
                  Fit<span className="text-primary-600">Yatra</span>
                </h1>
                <p className="text-[10px] text-secondary-500 -mt-0.5">Admin Portal</p>
              </div>
            </div>
          ) : (
            <div className="w-9 h-9 bg-primary-600 rounded-xl flex items-center justify-center">
              <span className="text-white font-bold text-lg">F</span>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-6 space-y-1.5 overflow-y-auto">
          {navigation.map((item) => {
            const isActive = location.pathname === item.path || 
              (item.path !== '/admin' && location.pathname.startsWith(item.path));
            
            return (
              <NavLink
                key={item.name}
                to={item.path}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive 
                    ? 'bg-primary-600 text-white shadow-sm' 
                    : 'text-secondary-600 hover:bg-secondary-100 hover:text-secondary-900'
                } ${!isOpen ? 'justify-center' : ''}`}
                title={!isOpen ? item.name : undefined}
              >
                <item.icon size={20} strokeWidth={isActive ? 2.5 : 2} />
                {isOpen && <span>{item.name}</span>}
              </NavLink>
            );
          })}
        </nav>

        {/* Footer */}
        {isOpen && (
          <div className="px-6 py-4 border-t border-secondary-200">
            <div className="text-xs text-secondary-400">
              © {new Date().getFullYear()} FitYatra
            </div>
            <div className="text-xs text-secondary-400 mt-0.5">
              Version 1.0.0
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Sidebar */}
      <aside 
        className={`lg:hidden fixed top-0 left-0 h-full w-72 bg-white border-r border-secondary-200 flex flex-col z-50 transform transition-transform duration-300 ${
          isMobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="h-16 flex items-center justify-between px-6 border-b border-secondary-200">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 bg-primary-600 rounded-xl flex items-center justify-center">
              <span className="text-white font-bold text-lg">F</span>
            </div>
            <div>
              <h1 className="text-lg font-bold text-secondary-900">
                Fit<span className="text-primary-600">Yatra</span>
              </h1>
              <p className="text-[10px] text-secondary-500 -mt-0.5">Admin Portal</p>
            </div>
          </div>
          <button
            onClick={onMobileClose}
            className="p-2 rounded-lg hover:bg-secondary-100 transition-colors"
          >
            <X size={20} className="text-secondary-500" />
          </button>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-3 py-6 space-y-1.5 overflow-y-auto">
          {navigation.map((item) => {
            const isActive = location.pathname === item.path || 
              (item.path !== '/admin' && location.pathname.startsWith(item.path));
            
            return (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={onMobileClose}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive 
                    ? 'bg-primary-600 text-white shadow-sm' 
                    : 'text-secondary-600 hover:bg-secondary-100 hover:text-secondary-900'
                }`}
              >
                <item.icon size={20} strokeWidth={isActive ? 2.5 : 2} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-secondary-200">
          <div className="text-xs text-secondary-400">
            © {new Date().getFullYear()} FitYatra
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
