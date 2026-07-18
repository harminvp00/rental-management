import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useSelector } from 'react-redux';
import {
  Package,
  LayoutDashboard,
  Layers,
  ShoppingBag,
  FileText,
  Truck,
  RotateCcw,
  Wrench,
  BarChart3,
  Settings,
  X,
  CreditCard,
  Building
} from 'lucide-react';

export function Sidebar({ isOpen, onClose }) {
  const location = useLocation();
  const { user } = useSelector((state) => state.auth);
  const userRole = user?.role || 'CUSTOMER';

  const rawNavGroups = [
    {
      title: 'POS & Operations',
      items: [
        { name: 'Dashboard Overview', path: '/admin/dashboard', icon: LayoutDashboard, adminOnly: false },
        { name: 'POS Quotations', path: '/admin/quotations', icon: FileText, adminOnly: false },
        { name: 'Rental Orders', path: '/admin/orders', icon: ShoppingBag, adminOnly: false },
        { name: 'Pickups (Check-out)', path: '/admin/pickups', icon: Truck, adminOnly: false },
        { name: 'Returns (Check-in)', path: '/admin/returns', icon: RotateCcw, adminOnly: false }
      ]
    },
    {
      title: 'Catalog & Assets',
      items: [
        { name: 'Products & SKUs', path: '/admin/products', icon: Package, adminOnly: false },
        { name: 'Asset Barcodes', path: '/admin/inventory', icon: Layers, adminOnly: false },
        { name: 'Pricelists & Rates', path: '/admin/pricelists', icon: CreditCard, adminOnly: true }
      ]
    },
    {
      title: 'Maintenance & Settings',
      items: [
        { name: 'Repairs & Damages', path: '/admin/repairs', icon: Wrench, adminOnly: false },
        { name: 'Business Reports', path: '/admin/reports', icon: BarChart3, adminOnly: true },
        { name: 'System Settings', path: '/admin/settings', icon: Settings, adminOnly: true }
      ]
    }
  ];

  // Filter menu items for EMPLOYEE role vs ADMIN super-user
  const navGroups = rawNavGroups
    .map(g => ({
      ...g,
      items: g.items.filter(i => userRole === 'ADMIN' || !i.adminOnly)
    }))
    .filter(g => g.items.length > 0);

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div
          onClick={onClose}
          className="fixed inset-0 bg-neutral-950/40 backdrop-blur-xs z-40 lg:hidden"
        />
      )}

      {/* Sidebar Panel */}
      <aside
        className={`fixed top-0 bottom-0 left-0 w-64 bg-white border-r border-neutral-200 z-50 flex flex-col justify-between transition-transform duration-200 ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div>
          {/* Header */}
          <div className="h-16 px-6 flex items-center justify-between border-b border-neutral-200">
            <Link to="/" className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-neutral-900 text-white flex items-center justify-center font-bold shadow-xs">
                <Building size={18} />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-extrabold text-neutral-900 leading-tight">RentPe ERP</span>
                <span className="text-[10px] text-neutral-500 font-semibold uppercase tracking-wider">
                  {userRole === 'ADMIN' ? 'System Administrator' : 'Staff Workspace'}
                </span>
              </div>
            </Link>
            <button
              onClick={onClose}
              className="lg:hidden p-1 text-neutral-500 hover:text-neutral-900 rounded-md"
            >
              <X size={20} />
            </button>
          </div>

          {/* Nav Items */}
          <div className="p-4 space-y-5 overflow-y-auto max-h-[calc(100vh-140px)]">
            {navGroups.map((group, gIdx) => (
              <div key={gIdx} className="space-y-1.5">
                <h3 className="px-3 text-[11px] font-semibold text-neutral-500 uppercase tracking-wider">
                  {group.title}
                </h3>
                <div className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const isActive = location.pathname === item.path;

                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        onClick={onClose}
                        className={`flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                          isActive
                            ? 'bg-neutral-900 text-white shadow-xs'
                            : 'text-neutral-700 hover:bg-neutral-100 hover:text-neutral-900'
                        }`}
                      >
                        <Icon size={18} className={isActive ? 'text-white' : 'text-neutral-500'} />
                        <span>{item.name}</span>
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom User Card */}
        <div className="p-4 border-t border-neutral-200 bg-neutral-50">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-neutral-900 text-white font-bold text-xs flex items-center justify-center shadow-xs">
              {user?.fullName?.charAt(0) || 'U'}
            </div>
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-xs font-bold text-neutral-900 truncate">
                {user?.fullName || 'User'}
              </span>
              <span className="text-[10px] text-neutral-500 uppercase font-semibold tracking-wider">
                {userRole}
              </span>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
