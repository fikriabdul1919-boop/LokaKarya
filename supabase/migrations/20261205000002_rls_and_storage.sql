-- =============================================================================
-- LokaKarya E-Commerce — Row Level Security (RLS) & Storage Policies
-- =============================================================================

-- Helper SECURITY DEFINER functions
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin' AND is_blocked = FALSE
  );
$$;

CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role IN ('admin', 'staff') AND is_blocked = FALSE
  );
$$;

-- Enable RLS on ALL tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.carts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vouchers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voucher_usages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.returns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- 1. PROFILES
CREATE POLICY "profiles_select_own_or_staff" ON public.profiles
  FOR SELECT USING (id = auth.uid() OR public.is_staff());

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

CREATE POLICY "profiles_admin_all" ON public.profiles
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 2. ADDRESSES
CREATE POLICY "addresses_owner_all" ON public.addresses
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "addresses_staff_read" ON public.addresses
  FOR SELECT USING (public.is_staff());

-- 3. CATALOG (Categories, Brands, Products, Variants, Images, Banners, Store Settings)
CREATE POLICY "categories_public_read" ON public.categories
  FOR SELECT USING (is_active = TRUE OR public.is_staff());
CREATE POLICY "categories_staff_write" ON public.categories
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY "brands_public_read" ON public.brands
  FOR SELECT USING (is_active = TRUE OR public.is_staff());
CREATE POLICY "brands_staff_write" ON public.brands
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY "products_public_read" ON public.products
  FOR SELECT USING (is_active = TRUE OR public.is_staff());
CREATE POLICY "products_staff_write" ON public.products
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY "product_variants_public_read" ON public.product_variants
  FOR SELECT USING (TRUE);
CREATE POLICY "product_variants_staff_write" ON public.product_variants
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY "product_images_public_read" ON public.product_images
  FOR SELECT USING (TRUE);
CREATE POLICY "product_images_staff_write" ON public.product_images
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY "banners_public_read" ON public.banners
  FOR SELECT USING (is_active = TRUE OR public.is_staff());
CREATE POLICY "banners_staff_write" ON public.banners
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY "store_settings_public_read" ON public.store_settings
  FOR SELECT USING (TRUE);
CREATE POLICY "store_settings_admin_write" ON public.store_settings
  FOR ALL USING (public.is_admin()) WITH CHECK (public.is_admin());

-- 4. CARTS & CART ITEMS
CREATE POLICY "carts_owner_all" ON public.carts
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE POLICY "cart_items_owner_all" ON public.cart_items
  FOR ALL
  USING (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid()))
  WITH CHECK (EXISTS (SELECT 1 FROM public.carts c WHERE c.id = cart_id AND c.user_id = auth.uid()));

-- 5. WISHLISTS
CREATE POLICY "wishlists_owner_all" ON public.wishlists
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- 6. VOUCHERS & VOUCHER USAGES
CREATE POLICY "vouchers_public_read_active" ON public.vouchers
  FOR SELECT USING (is_active = TRUE OR public.is_staff());
CREATE POLICY "vouchers_staff_write" ON public.vouchers
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY "voucher_usages_owner_or_staff" ON public.voucher_usages
  FOR SELECT USING (user_id = auth.uid() OR public.is_staff());

-- 7. ORDERS, ORDER ITEMS, PAYMENTS, SHIPMENTS
CREATE POLICY "orders_owner_read" ON public.orders
  FOR SELECT USING (user_id = auth.uid() OR public.is_staff());
CREATE POLICY "orders_owner_cancel" ON public.orders
  FOR UPDATE USING (user_id = auth.uid() AND status IN ('pending_payment', 'waiting_verification'))
  WITH CHECK (user_id = auth.uid());
CREATE POLICY "orders_staff_all" ON public.orders
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY "order_items_owner_or_staff_read" ON public.order_items
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_staff()))
  );

CREATE POLICY "payments_owner_read" ON public.payments
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_staff()))
  );
CREATE POLICY "payments_owner_upload_proof" ON public.payments
  FOR UPDATE USING (
    EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND o.user_id = auth.uid())
  );
CREATE POLICY "payments_staff_all" ON public.payments
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY "shipments_owner_or_staff_read" ON public.shipments
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_id AND (o.user_id = auth.uid() OR public.is_staff()))
  );
CREATE POLICY "shipments_staff_all" ON public.shipments
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

-- 8. REVIEWS
CREATE POLICY "reviews_public_read" ON public.reviews
  FOR SELECT USING (is_approved = TRUE OR user_id = auth.uid() OR public.is_staff());
CREATE POLICY "reviews_owner_insert" ON public.reviews
  FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "reviews_staff_all" ON public.reviews
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

-- 9. RETURNS
CREATE POLICY "returns_owner_read" ON public.returns
  FOR SELECT USING (user_id = auth.uid() OR public.is_staff());
CREATE POLICY "returns_owner_insert" ON public.returns
  FOR INSERT WITH CHECK (user_id = auth.uid());
CREATE POLICY "returns_staff_all" ON public.returns
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

-- 10. NOTIFICATIONS
CREATE POLICY "notifications_owner_all" ON public.notifications
  FOR ALL USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());
CREATE POLICY "notifications_staff_insert" ON public.notifications
  FOR INSERT WITH CHECK (public.is_staff());

-- 11. STOCK MOVEMENTS & AUDIT LOGS
CREATE POLICY "stock_movements_staff_all" ON public.stock_movements
  FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

CREATE POLICY "audit_logs_admin_read" ON public.audit_logs
  FOR SELECT USING (public.is_admin());
CREATE POLICY "audit_logs_staff_insert" ON public.audit_logs
  FOR INSERT WITH CHECK (public.is_staff());

-- =============================================================================
-- STORAGE BUCKETS & POLICIES
-- =============================================================================
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('product-images', 'product-images', TRUE),
  ('payment-proofs', 'payment-proofs', FALSE),
  ('avatars', 'avatars', TRUE)
ON CONFLICT (id) DO NOTHING;

-- product-images: public read, staff/admin write
CREATE POLICY "product_images_bucket_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'product-images');
CREATE POLICY "product_images_bucket_staff_insert" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'product-images' AND public.is_staff());
CREATE POLICY "product_images_bucket_staff_delete" ON storage.objects
  FOR DELETE USING (bucket_id = 'product-images' AND public.is_staff());

-- payment-proofs: private, owner folder & staff read
CREATE POLICY "payment_proofs_bucket_owner_read" ON storage.objects
  FOR SELECT USING (
    bucket_id = 'payment-proofs' AND
    ((storage.foldername(name))[1] = auth.uid()::text OR public.is_staff())
  );
CREATE POLICY "payment_proofs_bucket_owner_upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'payment-proofs' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );

-- avatars: public read, owner upload
CREATE POLICY "avatars_bucket_read" ON storage.objects
  FOR SELECT USING (bucket_id = 'avatars');
CREATE POLICY "avatars_bucket_owner_upload" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'avatars' AND
    (storage.foldername(name))[1] = auth.uid()::text
  );
