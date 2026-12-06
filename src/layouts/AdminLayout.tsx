import {
  BarChart3,
  Boxes,
  ClipboardList,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Package,
  RotateCcw,
  Settings,
  ShieldCheck,
  Tag,
  UserCog,
  Users,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { authService } from '../services/authService';
import { useAuthStore } from '../store/authStore';
import { ROLE_LABELS } from '../types';

const ADMIN_NAV = [
  { to: '/admin', label: 'Ringkasan', icon: LayoutDashboard, end: true },
  { to: '/admin/produk', label: 'Produk', icon: Package },
  { to: '/admin/kategori-brand', label: 'Kategori & Brand', icon: FolderTree },
  { to: '/admin/pesanan', label: 'Pesanan', icon: ClipboardList },
  { to: '/admin/retur', label: 'Retur & Refund', icon: RotateCcw },
  { to: '/admin/pelanggan', label: 'Pelanggan', icon: Users },
  { to: '/admin/promo', label: 'Promo & Banner', icon: Tag },
  { to: '/admin/inventaris', label: 'Inventaris', icon: Boxes },
  { to: '/admin/ulasan', label: 'Ulasan', icon: MessageSquareText },
  { to: '/admin/laporan', label: 'Laporan', icon: BarChart3 },
  { to: '/admin/staf', label: 'Staf & Role', icon: UserCog, adminOnly: true },
  { to: '/admin/pengaturan', label: 'Pengaturan Toko', icon: Settings, adminOnly: true },
  { to: '/admin/audit-log', label: 'Audit Log', icon: ShieldCheck, adminOnly: true },
];

export function AdminLayout() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const activeItem = ADMIN_NAV.find((item) =>
    item.end ? location.pathname === item.to : location.pathname.startsWith(item.to),
  );

  async function handleLogout() {
    await authService.logout();
    navigate('/admin/login');
  }

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-slate-900 text-slate-200 border-r border-slate-800">
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
          <Link to="/admin" className="text-base font-bold tracking-tight text-white whitespace-nowrap">
            LokaKarya Admin
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {ADMIN_NAV.filter((item) => !item.adminOnly || user?.role === 'admin').map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-emerald-700 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2.5">
          <div className="text-xs">
            <p className="font-semibold text-white truncate">{user?.full_name}</p>
            <p className="text-slate-400 truncate">{user ? ROLE_LABELS[user.role] : '-'}</p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              to="/"
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md bg-slate-800 text-xs text-slate-200 hover:bg-slate-700"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Storefront</span>
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md bg-slate-800 text-xs text-red-300 hover:bg-slate-700"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 bg-slate-900 text-slate-200 flex flex-col h-full">
            <div className="h-14 px-4 flex items-center justify-between border-b border-slate-800">
              <span className="font-bold text-white">LokaKarya Admin</span>
              <button type="button" onClick={() => setMobileOpen(false)} className="text-slate-400 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {ADMIN_NAV.filter((item) => !item.adminOnly || user?.role === 'admin').map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium ${
                        isActive ? 'bg-emerald-700 text-white' : 'text-slate-300 hover:bg-slate-800'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>
          <div className="flex-1 bg-black/40" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Buka menu admin"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 truncate">
              <span>Admin</span>
              <span className="mx-2">/</span>
              <span className="font-semibold text-slate-900">{activeItem?.label ?? 'Dashboard'}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <Link
              to="/"
              className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              Lihat Toko
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
