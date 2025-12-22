import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Menu, 
  Bell, 
  ChevronDown, 
  LogOut, 
  User,
  Settings,
  Search,
  Calendar
} from 'lucide-react';
import { logout, getCurrentUser } from '../utils/auth';

const Navbar = ({ onToggleSidebar, onMobileMenuClick }) => {
  const navigate = useNavigate();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const profileRef = useRef(null);
  const notificationRef = useRef(null);
  
  const user = getCurrentUser();

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfileMenu(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const today = new Date().toLocaleDateString('en-US', { 
    weekday: 'long', 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });

  return (
    <header className="sticky top-0 z-20 bg-white/80 backdrop-blur-lg border-b border-secondary-200">
      <div className="px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Left Section */}
        <div className="flex items-center gap-4">
          {/* Mobile Menu Button */}
          <button
            onClick={onMobileMenuClick}
            className="lg:hidden p-2 rounded-xl hover:bg-secondary-100 transition-colors"
          >
            <Menu size={22} className="text-secondary-700" />
          </button>

          {/* Desktop Sidebar Toggle */}
          <button
            onClick={onToggleSidebar}
            className="hidden lg:flex p-2 rounded-xl hover:bg-secondary-100 transition-colors"
          >
            <Menu size={22} className="text-secondary-700" />
          </button>

          {/* Search Bar */}
          <div className="hidden md:flex items-center relative">
            <Search size={18} className="absolute left-3 text-secondary-400" />
            <input
              type="text"
              placeholder="Search members, transactions..."
              className="w-72 pl-10 pr-4 py-2 rounded-xl border border-secondary-200 bg-secondary-50 text-sm text-secondary-700 placeholder-secondary-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all"
            />
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-3">
          {/* Date Display */}
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-lg bg-secondary-50 text-sm text-secondary-600">
            <Calendar size={16} />
            <span>{today}</span>
          </div>

          {/* Notifications */}
          <div ref={notificationRef} className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="relative p-2 rounded-xl hover:bg-secondary-100 transition-colors"
            >
              <Bell size={20} className="text-secondary-600" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-error rounded-full"></span>
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 bg-white rounded-xl shadow-lg border border-secondary-200 overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-secondary-200 bg-secondary-50">
                  <h3 className="font-semibold text-secondary-900">Notifications</h3>
                </div>
                <div className="max-h-80 overflow-y-auto">
                  <div className="px-4 py-3 hover:bg-secondary-50 cursor-pointer border-b border-secondary-100">
                    <p className="text-sm text-secondary-700">New member registration</p>
                    <p className="text-xs text-secondary-400 mt-1">2 minutes ago</p>
                  </div>
                  <div className="px-4 py-3 hover:bg-secondary-50 cursor-pointer border-b border-secondary-100">
                    <p className="text-sm text-secondary-700">Subscription expired for 3 members</p>
                    <p className="text-xs text-secondary-400 mt-1">1 hour ago</p>
                  </div>
                  <div className="px-4 py-3 hover:bg-secondary-50 cursor-pointer">
                    <p className="text-sm text-secondary-700">Monthly report is ready</p>
                    <p className="text-xs text-secondary-400 mt-1">Yesterday</p>
                  </div>
                </div>
                <div className="px-4 py-3 border-t border-secondary-200 bg-secondary-50">
                  <button className="text-sm text-primary-600 font-medium hover:text-primary-700">
                    View all notifications
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Profile Dropdown */}
          <div ref={profileRef} className="relative">
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center gap-3 pl-3 pr-2 py-1.5 rounded-xl hover:bg-secondary-100 transition-colors"
            >
              <div className="hidden sm:block text-right">
                <p className="text-sm font-medium text-secondary-900">
                  {user?.name || 'Admin User'}
                </p>
                <p className="text-xs text-secondary-500">Administrator</p>
              </div>
              <div className="w-9 h-9 bg-primary-100 rounded-xl flex items-center justify-center">
                <span className="text-primary-700 font-semibold text-sm">
                  {(user?.name || 'A').charAt(0).toUpperCase()}
                </span>
              </div>
              <ChevronDown size={16} className="text-secondary-400" />
            </button>

            {showProfileMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-secondary-200 overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-secondary-200 bg-secondary-50">
                  <p className="text-sm font-medium text-secondary-900">
                    {user?.name || 'Admin User'}
                  </p>
                  <p className="text-xs text-secondary-500">{user?.email || 'admin@fityatra.com'}</p>
                </div>
                <div className="py-2">
                  <button className="w-full flex items-center gap-3 px-4 py-2 text-sm text-secondary-700 hover:bg-secondary-50 transition-colors">
                    <User size={16} />
                    <span>My Profile</span>
                  </button>
                  <button className="w-full flex items-center gap-3 px-4 py-2 text-sm text-secondary-700 hover:bg-secondary-50 transition-colors">
                    <Settings size={16} />
                    <span>Settings</span>
                  </button>
                </div>
                <div className="border-t border-secondary-200 py-2">
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-2 text-sm text-error hover:bg-error-light transition-colors"
                  >
                    <LogOut size={16} />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
