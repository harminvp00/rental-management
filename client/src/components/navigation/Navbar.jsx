import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { logoutUser } from '../../features/auth/store/authSlice';
import {
  Package,
  Search,
  Heart,
  ShoppingBag,
  User,
  LogOut,
  ChevronDown,
  Menu,
  Bell,
  ShieldCheck,
  ClipboardList
} from 'lucide-react';

export function Navbar({ onMenuToggle, onSearchChange, searchTerm = '' }) {
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    dispatch(logoutUser());
    setIsProfileOpen(false);
    navigate('/login');
  };

  const isCustomerPortal = !location.pathname.startsWith('/admin');

  return (
    <header className="h-16 bg-white border-b border-neutral-200 sticky top-0 z-40">
      <div className="h-full px-4 lg:px-6 flex items-center justify-between gap-4">
        
        {/* Left Toggle / Breadcrumb */}
        <div className="flex items-center gap-3">
          {onMenuToggle && (
            <button
              onClick={onMenuToggle}
              className="lg:hidden p-2 text-neutral-600 hover:text-neutral-900 rounded-lg hover:bg-neutral-100"
            >
              <Menu size={20} />
            </button>
          )}

          {isCustomerPortal ? (
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-neutral-900 text-white flex items-center justify-center font-bold">
                <Package size={18} />
              </div>
              <span className="text-base font-extrabold text-neutral-900 tracking-tight">
                RentPe <span className="text-neutral-500 font-normal text-xs">Portal</span>
              </span>
            </Link>
          ) : (
            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-500">
              <span className="text-neutral-900 font-bold">Enterprise Hub</span>
              <span>/</span>
              <span className="capitalize text-neutral-700">{location.pathname.replace('/admin/', '') || 'Dashboard'}</span>
            </div>
          )}
        </div>

        {/* Customer Nav Links */}
        {isCustomerPortal && (
          <nav className="hidden md:flex items-center gap-1">
            <Link to="/products" className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${location.pathname === '/products' ? 'bg-neutral-900 text-white' : 'text-neutral-600 hover:bg-neutral-100'}`}>
              Products Catalog
            </Link>
            <Link to="/terms" className="px-3 py-1.5 rounded-lg text-xs font-semibold text-neutral-600 hover:bg-neutral-100">
              Terms & Conditions
            </Link>
            <Link to="/about" className="px-3 py-1.5 rounded-lg text-xs font-semibold text-neutral-600 hover:bg-neutral-100">
              About Us
            </Link>
          </nav>
        )}

        {/* Search Bar */}
        {isCustomerPortal && location.pathname !== '/checkout' && (
          <div className="hidden sm:flex flex-1 max-w-xs mx-2">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => onSearchChange && onSearchChange(e.target.value)}
                placeholder="Search equipment, orders, SKUs..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-neutral-50 border border-neutral-200 rounded-lg text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-neutral-900"
              />
            </div>
          </div>
        )}

        {/* Right Controls */}
        <div className="flex items-center gap-3">
          
          <button className="relative p-2 rounded-lg text-neutral-600 hover:bg-neutral-100 transition-colors">
            <Bell size={18} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white"></span>
          </button>

          {isCustomerPortal && (
            <>
              <button className="relative p-2 rounded-lg text-neutral-600 hover:bg-neutral-100" onClick={() => navigate('/products')}>
                <Heart size={18} />
              </button>
              <button className="relative p-2 rounded-lg text-neutral-600 hover:bg-neutral-100" onClick={() => navigate('/cart')}>
                <ShoppingBag size={18} />
                <span className="absolute -top-1 -right-1 px-1.5 py-0.2 rounded-full bg-neutral-900 text-white text-[10px] font-bold">
                  1
                </span>
              </button>
            </>
          )}

          {/* User Profile */}
          {isAuthenticated ? (
            <div className="relative">
              <button
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                className="flex items-center gap-2 p-1 pl-2.5 rounded-lg border border-neutral-200 hover:bg-neutral-50 transition-all"
              >
                <div className="w-7 h-7 rounded-md bg-neutral-900 text-white font-bold text-xs flex items-center justify-center">
                  {user?.fullName?.charAt(0) || 'A'}
                </div>
                <span className="hidden md:inline text-xs font-semibold text-neutral-900 max-w-[100px] truncate">
                  {user?.fullName}
                </span>
                <ChevronDown size={14} className="text-neutral-500" />
              </button>

              {/* Profile Dropdown */}
              {isProfileOpen && (
                <div className="absolute right-0 mt-2 w-52 rounded-xl bg-white border border-neutral-200 shadow-lg py-1.5 z-50">
                  <div className="px-4 py-2 border-b border-neutral-100">
                    <p className="text-xs font-bold text-neutral-900">{user?.fullName}</p>
                    <p className="text-[11px] text-neutral-500 truncate">{user?.email}</p>
                  </div>

                  <Link to="/profile" onClick={() => setIsProfileOpen(false)} className="flex items-center gap-2 px-4 py-2 text-xs text-neutral-700 hover:bg-neutral-50 font-medium">
                    <User size={14} className="text-neutral-500" /> My Profile
                  </Link>
                  <Link to="/addresses" onClick={() => setIsProfileOpen(false)} className="flex items-center gap-2 px-4 py-2 text-xs text-neutral-700 hover:bg-neutral-50 font-medium">
                    <ClipboardList size={14} className="text-neutral-500" /> Address Book
                  </Link>
                  <Link to="/admin/products" onClick={() => setIsProfileOpen(false)} className="flex items-center gap-2 px-4 py-2 text-xs text-neutral-700 hover:bg-neutral-50 font-medium">
                    <ShieldCheck size={14} className="text-neutral-500" /> Enterprise Workspace
                  </Link>

                  <div className="border-t border-neutral-100 my-1"></div>

                  <button onClick={handleLogout} className="w-full flex items-center gap-2 px-4 py-2 text-xs text-red-600 hover:bg-red-50 text-left font-semibold">
                    <LogOut size={14} /> Logout
                  </button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="bg-neutral-900 text-white hover:bg-neutral-800 text-xs font-semibold px-3.5 py-1.5 rounded-lg transition-all shadow-xs">
              Sign In
            </Link>
          )}

        </div>

      </div>
    </header>
  );
}
