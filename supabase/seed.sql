-- =============================================================================
-- LokaKarya E-Commerce — Seed Data (Categories, Brands, Products, Vouchers, Settings)
-- =============================================================================

INSERT INTO public.store_settings (id, store_name, tagline, email, phone, address, city_id, city_name, tax_rate)
VALUES (
  1,
  'LokaKarya',
  'Kurasi Karya & Gaya Hidup Nusantara',
  'halo@lokakarya.id',
  '+62 21 5088 9210',
  'Jl. Kemang Raya No. 48, Jakarta Selatan 12730',
  '153',
  'Jakarta Selatan',
  11.00
) ON CONFLICT (id) DO NOTHING;

-- Categories
INSERT INTO public.categories (id, name, slug, description, sort_order, is_active) VALUES
  ('11111111-1111-1111-1111-111111111101', 'Keramik & Kopi', 'keramik-kopi', 'Peralatan seduh manual dan tembikar stoneware buatan pengrajin lokal.', 1, TRUE),
  ('11111111-1111-1111-1111-111111111102', 'Tas & Kulit', 'tas-kulit', 'Tas kerja dan aksesori kulit sapi nabati yang dijahit tangan.', 2, TRUE),
  ('11111111-1111-1111-1111-111111111103', 'Pencahayaan', 'pencahayaan', 'Lampu meja dan lampu gantung arsitektural berbahan kuningan & kaca opal.', 3, TRUE),
  ('11111111-1111-1111-1111-111111111104', 'Busana Linen', 'busana-linen', 'Pakaian harian berbahan linen organik yang sejuk untuk iklim tropis.', 4, TRUE),
  ('11111111-1111-1111-1111-111111111105', 'Kriya Kayu', 'kriya-kayu', 'Peralatan saji dan dekorasi meja dari kayu jati perhutani.', 5, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- Brands
INSERT INTO public.brands (id, name, slug, description, sort_order, is_active) VALUES
  ('22222222-2222-2222-2222-222222222201', 'Tanah & Api Studio', 'tanah-api-studio', 'Studio keramik stoneware asal Ubud & Bandung.', 1, TRUE),
  ('22222222-2222-2222-2222-222222222202', 'Kulit Garut Atelier', 'kulit-garut-atelier', 'Karya kulit vegetable-tanned garapan pengrajin Jawa Barat.', 2, TRUE),
  ('22222222-2222-2222-2222-222222222203', 'Surya Loka Lighting', 'surya-loka-lighting', 'Pencahayaan arsitektural kuningan solid.', 3, TRUE),
  ('22222222-2222-2222-2222-222222222204', 'Tenun Tropis', 'tenun-tropis', 'Koleksi linen & katun organik berpotongan bersih.', 4, TRUE),
  ('22222222-2222-2222-2222-222222222205', 'Jati Jepara Collective', 'jati-jepara-collective', 'Kriya kayu jati solid bersertifikat SVLK.', 5, TRUE)
ON CONFLICT (slug) DO NOTHING;

-- Products
INSERT INTO public.products (
  id, category_id, brand_id, name, slug, short_description, description,
  base_price, discount_price, weight_grams, is_active, is_featured, is_flash_sale, flash_sale_end,
  rating_avg, review_count, sold_count, min_stock_alert
) VALUES
  (
    '33333333-3333-3333-3333-333333333301',
    '11111111-1111-1111-1111-111111111101',
    '22222222-2222-2222-2222-222222222201',
    'Set Seduh Keramik Stoneware Senja',
    'set-seduh-keramik-stoneware-senja',
    'Dripper V60 dan server kopi keramik bakar suhu tinggi 1260°C.',
    'Dibuat menggunakan teknik putar tangan dengan tanah liat stoneware pilihan. Alur spiral pada dinding dripper membantu ekstraksi kopi lebih merata dan mempertahankan suhu seduh stabil.',
    485000, 425000, 850, TRUE, TRUE, TRUE, NOW() + INTERVAL '5 days',
    4.90, 24, 142, 5
  ),
  (
    '33333333-3333-3333-3333-333333333302',
    '11111111-1111-1111-1111-111111111102',
    '22222222-2222-2222-2222-222222222202',
    'Tas Tote Kulit Nabati Garut Cognac',
    'tas-tote-kulit-nabati-garut-cognac',
    'Kulit sapi full-grain samak nabati dengan kompartemen laptop 14 inci.',
    'Dijahit dengan benang linen berlilin dan dilengkapi paku keling kuningan solid. Seiring pemakaian, kulit nabati akan membentuk patina hangat yang unik.',
    1450000, NULL, 950, TRUE, TRUE, FALSE, NULL,
    4.85, 18, 89, 4
  ),
  (
    '33333333-3333-3333-3333-333333333303',
    '11111111-1111-1111-1111-111111111103',
    '22222222-2222-2222-2222-222222222203',
    'Lampu Meja Kuningan Opal Pijar',
    'lampu-meja-kuningan-opal-pijar',
    'Kuningan brushed dengan kap bola kaca opal tiup tangan dan dimmer.',
    'Menghadirkan cahaya hangat 2700K yang lembut tanpa silau. Basis kuningan padat memberikan stabilitas sempurna untuk meja kerja atau nakas kamar tidur.',
    1290000, 1090000, 2100, TRUE, TRUE, TRUE, NOW() + INTERVAL '5 days',
    4.95, 31, 114, 3
  ),
  (
    '33333333-3333-3333-3333-333333333304',
    '11111111-1111-1111-1111-111111111104',
    '22222222-2222-2222-2222-222222222204',
    'Kemeja Overshirt Linen Organik Arang',
    'kemeja-overshirt-linen-organik-arang',
    'Linen 240gsm breathable dengan kancing corozo alami dan dua saku dada.',
    'Dirancang sebagai luaran serbaguna untuk cuaca tropis. Serat linen yang telah melalui proses stone-wash terasa lembut sejak pemakaian pertama.',
    645000, NULL, 420, TRUE, TRUE, FALSE, NULL,
    4.75, 15, 76, 6
  ),
  (
    '33333333-3333-3333-3333-333333333305',
    '11111111-1111-1111-1111-111111111105',
    '22222222-2222-2222-2222-222222222205',
    'Papan Saji Jati Solid & Mangkuk Keramik',
    'papan-saji-jati-solid-mangkuk-keramik',
    'Kayu jati perhutani finishing food-grade beeswax plus 2 mangkuk saji.',
    'Setiap papan saji memiliki pola serat kayu jati alami yang tidak pernah sama. Aman untuk menyajikan hidangan hangat maupun keju & artisan bread.',
    390000, 329000, 1100, TRUE, TRUE, TRUE, NOW() + INTERVAL '5 days',
    4.88, 22, 165, 5
  )
ON CONFLICT (slug) DO NOTHING;

-- Product Variants
INSERT INTO public.product_variants (product_id, sku, name, size, color, price, stock) VALUES
  ('33333333-3333-3333-3333-333333333301', 'LK-KRM-01-CRM', 'Krem Pasir (600ml)', '600ml', 'Krem Pasir', 425000, 28),
  ('33333333-3333-3333-3333-333333333301', 'LK-KRM-01-ABU', 'Abu Basalt (600ml)', '600ml', 'Abu Basalt', 425000, 14),
  ('33333333-3333-3333-3333-333333333302', 'LK-KLT-02-COG', 'Cognac Klasik', 'All Size', 'Cognac', 1450000, 11),
  ('33333333-3333-3333-3333-333333333302', 'LK-KLT-02-ESP', 'Espresso Gelap', 'All Size', 'Espresso', 1450000, 6),
  ('33333333-3333-3333-3333-333333333303', 'LK-LMP-03-BRS', 'Kuningan Hangat 2700K', 'Standard', 'Brushed Brass', 1090000, 9),
  ('33333333-3333-3333-3333-333333333304', 'LK-BSN-04-M', 'Ukuran M - Arang', 'M', 'Arang', 645000, 18),
  ('33333333-3333-3333-3333-333333333304', 'LK-BSN-04-L', 'Ukuran L - Arang', 'L', 'Arang', 645000, 12),
  ('33333333-3333-3333-3333-333333333304', 'LK-BSN-04-XL', 'Ukuran XL - Arang', 'XL', 'Arang', 645000, 4),
  ('33333333-3333-3333-3333-333333333305', 'LK-KYU-05-NAT', 'Jati Natural + 2 Mangkuk', '42x24cm', 'Jati Natural', 329000, 32)
ON CONFLICT (sku) DO NOTHING;

-- Vouchers
INSERT INTO public.vouchers (code, name, description, discount_type, discount_value, min_purchase, max_discount, quota, ends_at, is_active) VALUES
  ('LOKA10', 'Diskon Awal 10%', 'Potongan 10% untuk semua koleksi kurasi dengan minimal belanja Rp 300.000.', 'percentage', 10, 300000, 150000, 250, NOW() + INTERVAL '60 days', TRUE),
  ('HEMAT50K', 'Potongan Langsung Rp 50.000', 'Berlaku untuk minimal transaksi Rp 500.000.', 'fixed', 50000, 500000, 50000, 100, NOW() + INTERVAL '30 days', TRUE)
ON CONFLICT (code) DO NOTHING;

-- Note: Create your initial admin account via Supabase Auth Dashboard or Sign Up,
-- then promote in SQL Editor:
-- UPDATE public.profiles SET role = 'admin' WHERE email = 'admin@lokakarya.id';
