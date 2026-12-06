import { Navigate, Route, Routes } from 'react-router-dom';
import { AdminLayout } from '../layouts/AdminLayout';
import { StorefrontLayout } from '../layouts/StorefrontLayout';
import { AdminAuditLogsPage } from '../pages/admin/AdminAuditLogsPage';
import { AdminCategoriesBrandsPage } from '../pages/admin/AdminCategoriesBrandsPage';
import { AdminCustomersPage } from '../pages/admin/AdminCustomersPage';
import { AdminDashboardPage } from '../pages/admin/AdminDashboardPage';
import { AdminInventoryPage } from '../pages/admin/AdminInventoryPage';
import { AdminLoginPage } from '../pages/admin/AdminLoginPage';
import { AdminOrdersPage } from '../pages/admin/AdminOrdersPage';
import { AdminProductsPage } from '../pages/admin/AdminProductsPage';
import { AdminPromosPage } from '../pages/admin/AdminPromosPage';
import { AdminReportsPage } from '../pages/admin/AdminReportsPage';
import { AdminReturnsPage } from '../pages/admin/AdminReturnsPage';
import { AdminReviewsPage } from '../pages/admin/AdminReviewsPage';
import { AdminSettingsPage } from '../pages/admin/AdminSettingsPage';
import { AdminStaffPage } from '../pages/admin/AdminStaffPage';
import { AccountPage } from '../pages/storefront/AccountPage';
import { LoginPage, RegisterPage, ResetPasswordPage } from '../pages/storefront/AuthPages';
import { CartPage } from '../pages/storefront/CartPage';
import { CatalogPage } from '../pages/storefront/CatalogPage';
import { CheckoutPage } from '../pages/storefront/CheckoutPage';
import { HomePage } from '../pages/storefront/HomePage';
import { OrderDetailPage } from '../pages/storefront/OrderDetailPage';
import { OrdersPage } from '../pages/storefront/OrdersPage';
import { PaymentPage } from '../pages/storefront/PaymentPage';
import { ProductDetailPage } from '../pages/storefront/ProductDetailPage';
import { AboutPage, ContactPage, FaqPage, PrivacyPage, TermsPage } from '../pages/storefront/StaticPages';
import { WishlistPage } from '../pages/storefront/WishlistPage';
import { useAuthStore } from '../store/authStore';

function AdminGuard({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const { user, isLoading } = useAuthStore();
  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50 text-sm text-slate-600">Memuat sesi...</div>;
  }
  if (!user || !['admin', 'staff'].includes(user.role)) {
    return <Navigate to="/admin/login" replace />;
  }
  if (adminOnly && user.role !== 'admin') {
    return <Navigate to="/admin" replace />;
  }
  return <>{children}</>;
}

export function AppRoutes() {
  return (
    <Routes>
      {/* Storefront Routes */}
      <Route element={<StorefrontLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/katalog" element={<CatalogPage />} />
        <Route path="/produk/:slug" element={<ProductDetailPage />} />
        <Route path="/keranjang" element={<CartPage />} />
        <Route path="/wishlist" element={<WishlistPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/pembayaran/:orderId" element={<PaymentPage />} />
        <Route path="/pesanan" element={<OrdersPage />} />
        <Route path="/pesanan/:id" element={<OrderDetailPage />} />
        <Route path="/akun" element={<AccountPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/daftar" element={<RegisterPage />} />
        <Route path="/reset-password" element={<ResetPasswordPage />} />
        <Route path="/tentang" element={<AboutPage />} />
        <Route path="/kontak" element={<ContactPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/syarat-ketentuan" element={<TermsPage />} />
        <Route path="/privasi" element={<PrivacyPage />} />
      </Route>

      {/* Admin Auth */}
      <Route path="/admin/login" element={<AdminLoginPage />} />

      {/* Admin Dashboard Routes */}
      <Route
        path="/admin"
        element={
          <AdminGuard>
            <AdminLayout />
          </AdminGuard>
        }
      >
        <Route index element={<AdminDashboardPage />} />
        <Route path="produk" element={<AdminProductsPage />} />
        <Route path="kategori-brand" element={<AdminCategoriesBrandsPage />} />
        <Route path="pesanan" element={<AdminOrdersPage />} />
        <Route path="retur" element={<AdminReturnsPage />} />
        <Route path="pelanggan" element={<AdminCustomersPage />} />
        <Route path="promo" element={<AdminPromosPage />} />
        <Route path="inventaris" element={<AdminInventoryPage />} />
        <Route path="ulasan" element={<AdminReviewsPage />} />
        <Route path="laporan" element={<AdminReportsPage />} />
        <Route
          path="staf"
          element={
            <AdminGuard adminOnly>
              <AdminStaffPage />
            </AdminGuard>
          }
        />
        <Route
          path="pengaturan"
          element={
            <AdminGuard adminOnly>
              <AdminSettingsPage />
            </AdminGuard>
          }
        />
        <Route
          path="audit-log"
          element={
            <AdminGuard adminOnly>
              <AdminAuditLogsPage />
            </AdminGuard>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
