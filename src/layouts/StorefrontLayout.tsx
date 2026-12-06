import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Bell, Minus, Plus, ShoppingBag, Trash2, User, X } from 'lucide-react';
import { useState } from 'react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { SafeImage } from '../components/SafeImage';
import { isSupabaseConfigured } from '../lib/supabase';
import { cartService } from '../services/cartService';
import { notificationService } from '../services/notificationService';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';
import { useUiStore } from '../store/uiStore';
import { formatDateTimeID, formatRupiah } from '../utils/format';

export function StorefrontLayout() {
  const user = useAuthStore((s) => s.user);
  const { isCartDrawerOpen, setCartDrawerOpen } = useUiStore();
  const [notifOpen, setNotifOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const navigate = useNavigate();

  const { data: cartItems = [] } = useQuery({
    queryKey: ['cart', user?.id],
    queryFn: () => cartService.getCart(),
    enabled: Boolean(user),
  });

  const { data: notifications = [] } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: () => notificationService.list(),
    enabled: Boolean(user),
  });

  const unreadCount = notifications.filter((n) => !n.is_read).length;
  const totalCartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
  const selectedTotal = cartItems
    .filter((i) => i.is_selected)
    .reduce((sum, i) => sum + i.variant.price * i.quantity, 0);

  async function handleQty(itemId: string, nextQty: number) {
    try {
      await cartService.updateItem(itemId, { quantity: nextQty });
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    } catch (e) {
      pushToast({ type: 'error', title: 'Gagal mengubah jumlah', message: (e as Error).message });
    }
  }

  async function handleRemove(itemId: string) {
    try {
      await cartService.removeItem(itemId);
      queryClient.invalidateQueries({ queryKey: ['cart'] });
    } catch (e) {
      pushToast({ type: 'error', title: 'Gagal menghapus item', message: (e as Error).message });
    }
  }

  async function handleReadAll() {
    await notificationService.markAllRead();
    queryClient.invalidateQueries({ queryKey: ['notifications'] });
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-zinc-900">
      {!bannerDismissed && (
        <div className="bg-emerald-950 text-emerald-50 text-xs px-4 h-9 flex items-center justify-between">
          <span className="truncate mx-auto">
            Gratis konsultasi pengiriman Nusantara · Gunakan kode <strong className="font-mono">LOKA10</strong> untuk diskon 10%
            {!isSupabaseConfigured && ' · Mode Preview Lokal'}
          </span>
          <button
            type="button"
            onClick={() => setBannerDismissed(true)}
            aria-label="Tutup pengumuman"
            className="text-emerald-200 hover:text-white p-1 shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="sticky top-0 z-30 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-zinc-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <Link
            to="/"
            className="font-display text-xl font-semibold tracking-tight text-zinc-900 whitespace-nowrap shrink-0"
          >
            LokaKarya
          </Link>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600" aria-label="Navigasi Utama">
            <Link to="/" className="hover:text-zinc-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Beranda
            </Link>
            <Link to="/katalog" className="hover:text-zinc-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Katalog
            </Link>
            <Link
              to="/katalog?flash=1"
              className="hover:text-zinc-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0"
            >
              Flash Sale
            </Link>
            <Link to="/tentang" className="hover:text-zinc-900 hover:underline underline-offset-4 whitespace-nowrap shrink-0">
              Tentang
            </Link>
          </nav>

          {/* Zone 3: Primary Action & Bag/Account */}
          <div className="flex items-center gap-3 shrink-0">
            {user && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  aria-label="Notifikasi"
                  className="relative w-10 h-10 flex items-center justify-center rounded-lg text-zinc-700 hover:bg-zinc-200/60 transition-colors"
                >
                  <Bell className="w-4 h-4" />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-emerald-800 text-white text-[10px] font-mono-nums flex items-center justify-center">
                      {unreadCount}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white border border-zinc-200 rounded-lg shadow-xl z-40 p-3">
                    <div className="flex items-center justify-between pb-2 border-b border-zinc-100">
                      <span className="text-xs font-semibold text-zinc-900">Notifikasi</span>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleReadAll}
                          className="text-xs text-emerald-800 hover:underline"
                        >
                          Tandai dibaca
                        </button>
                      )}
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-zinc-100">
                      {notifications.length === 0 ? (
                        <p className="py-6 text-center text-xs text-zinc-500">Belum ada notifikasi.</p>
                      ) : (
                        notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              setNotifOpen(false);
                              if (n.link) navigate(n.link);
                            }}
                            className={`w-full text-left py-2.5 px-1.5 hover:bg-zinc-50 rounded ${
                              !n.is_read ? 'font-medium' : 'opacity-75'
                            }`}
                          >
                            <p className="text-xs text-zinc-900">{n.title}</p>
                            <p className="text-[11px] text-zinc-600 mt-0.5 line-clamp-2">{n.message}</p>
                            <p className="text-[10px] text-zinc-400 mt-1">{formatDateTimeID(n.created_at)}</p>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setCartDrawerOpen(true)}
              aria-label="Buka keranjang belanja"
              className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-zinc-300 bg-white text-sm font-medium text-zinc-900 hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-4 h-4" />
              <span className="font-mono-nums text-xs">{totalCartCount}</span>
            </button>

            {user ? (
              <Link
                to={user.role === 'customer' ? '/akun' : '/admin'}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-900 text-white text-sm font-medium hover:bg-emerald-950 transition-colors whitespace-nowrap shrink-0"
              >
                <User className="w-4 h-4" />
                <span className="max-w-[120px] truncate">{user.role === 'customer' ? user.full_name : 'Dashboard'}</span>
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex items-center px-4 py-2 rounded-lg bg-emerald-900 text-white text-sm font-medium hover:bg-emerald-950 transition-colors whitespace-nowrap shrink-0"
              >
                Masuk
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-zinc-200 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <p className="font-display text-lg font-semibold text-zinc-900">LokaKarya</p>
            <p className="text-sm text-zinc-600 mt-2 max-w-md leading-relaxed">
              Kurasi produk gaya hidup, keramik stoneware, pencahayaan kuningan, dan kriya kayu Nusantara karya pengrajin independen Indonesia.
            </p>
          </div>
          <div>
            <p className="text-xs font-semibold text-zinc-900 mb-3">Belanja &amp; Akun</p>
            <ul className="space-y-2 text-sm text-zinc-600">
              <li><Link to="/katalog" className="hover:text-zinc-900">Semua Produk</Link></li>
              <li><Link to="/keranjang" className="hover:text-zinc-900">Keranjang Belanja</Link></li>
              <li><Link to="/wishlist" className="hover:text-zinc-900">Wishlist Saya</Link></li>
              <li><Link to="/pesanan" className="hover:text-zinc-900">Lacak Pesanan</Link></li>
              <li><Link to="/admin" className="hover:text-emerald-900 font-medium">Portal Admin</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-semibold text-zinc-900 mb-3">Informasi</p>
            <ul className="space-y-2 text-sm text-zinc-600">
              <li><Link to="/tentang" className="hover:text-zinc-900">Tentang Kami</Link></li>
              <li><Link to="/kontak" className="hover:text-zinc-900">Hubungi Kami</Link></li>
              <li><Link to="/faq" className="hover:text-zinc-900">FAQ &amp; Pengiriman</Link></li>
              <li><Link to="/syarat-ketentuan" className="hover:text-zinc-900">Syarat &amp; Ketentuan</Link></li>
              <li><Link to="/privasi" className="hover:text-zinc-900">Kebijakan Privasi</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-zinc-100 py-4 px-4 sm:px-6 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-500">
          <span>© {new Date().getFullYear()} LokaKarya Nusantara. Seluruh hak cipta dilindungi.</span>
          <span>Jl. Kemang Raya No. 48, Jakarta Selatan</span>
        </div>
      </footer>

      {/* Cart Slide-over Drawer */}
      {isCartDrawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40" role="dialog" aria-modal="true" aria-label="Keranjang Belanja">
          <div className="w-full max-w-md bg-white h-full flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
              <h2 className="text-base font-semibold text-zinc-900">Keranjang Belanja ({totalCartCount})</h2>
              <button
                type="button"
                onClick={() => setCartDrawerOpen(false)}
                aria-label="Tutup keranjang"
                className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 divide-y divide-zinc-100">
              {!user ? (
                <div className="py-12 text-center">
                  <p className="text-sm text-zinc-600 mb-4">Masuk untuk menyimpan keranjang belanja Anda di akun.</p>
                  <Link
                    to="/login"
                    onClick={() => setCartDrawerOpen(false)}
                    className="inline-flex px-5 py-2.5 rounded-lg bg-emerald-900 text-white text-sm font-medium"
                  >
                    Masuk Sekarang
                  </Link>
                </div>
              ) : cartItems.length === 0 ? (
                <div className="py-12 text-center">
                  <p className="text-sm text-zinc-600 mb-4">Keranjang Anda masih kosong.</p>
                  <Link
                    to="/katalog"
                    onClick={() => setCartDrawerOpen(false)}
                    className="inline-flex px-5 py-2.5 rounded-lg bg-zinc-900 text-white text-sm font-medium"
                  >
                    Jelajahi Katalog
                  </Link>
                </div>
              ) : (
                cartItems.map((item) => (
                  <div key={item.id} className="py-4 flex gap-3.5">
                    <SafeImage
                      src={item.image_url}
                      alt={item.product.name}
                      className="w-20 h-20 rounded-md object-cover bg-[#F2EFE9] shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-zinc-900 truncate">{item.product.name}</p>
                      <p className="text-xs text-zinc-500 mt-0.5">{item.variant.name}</p>
                      <p className="font-mono-nums text-sm font-semibold text-zinc-900 mt-1">
                        {formatRupiah(item.variant.price)}
                      </p>
                      <div className="flex items-center justify-between mt-2.5">
                        <div className="inline-flex items-center border border-zinc-300 rounded-md">
                          <button
                            type="button"
                            onClick={() => handleQty(item.id, Math.max(1, item.quantity - 1))}
                            aria-label="Kurangi jumlah"
                            className="p-1.5 text-zinc-600 hover:bg-zinc-100"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-2.5 text-xs font-mono-nums">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => handleQty(item.id, Math.min(item.variant.stock, item.quantity + 1))}
                            aria-label="Tambah jumlah"
                            className="p-1.5 text-zinc-600 hover:bg-zinc-100"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemove(item.id)}
                          aria-label="Hapus item"
                          className="p-1.5 text-zinc-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {user && cartItems.length > 0 && (
              <div className="p-5 border-t border-zinc-200 space-y-3 bg-zinc-50">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-zinc-600">Subtotal Pilihan</span>
                  <span className="font-mono-nums text-base font-semibold text-zinc-900">
                    {formatRupiah(selectedTotal)}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <Link
                    to="/keranjang"
                    onClick={() => setCartDrawerOpen(false)}
                    className="text-center py-2.5 rounded-lg border border-zinc-300 bg-white text-sm font-medium text-zinc-900 hover:bg-zinc-100"
                  >
                    Lihat Keranjang
                  </Link>
                  <Link
                    to="/checkout"
                    onClick={() => setCartDrawerOpen(false)}
                    className="text-center py-2.5 rounded-lg bg-emerald-900 text-white text-sm font-medium hover:bg-emerald-950"
                  >
                    Checkout
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
