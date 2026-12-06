import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT ?? 3000);
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

function hashPassword(password: string, salt?: string): string {
  const s = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, s, 64).toString('hex');
  return `${s}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

function signToken(payload: { sub: string; role: string; exp: number }): string {
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifyToken(token: string): { sub: string; role: string; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    if (typeof parsed.exp !== 'number' || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

// =============================================================================
// IN-MEMORY PREVIEW DATABASE (Mirrors supabase/migrations + seed.sql)
// Used seamlessly when external Supabase env vars are not yet connected.
// =============================================================================
interface UserAccount {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  avatar_url: string | null;
  role: 'customer' | 'staff' | 'admin';
  is_blocked: boolean;
  permissions: Record<string, boolean>;
  passwordHash: string | null;
  created_at: string;
  updated_at: string;
}

const nowIso = () => new Date().toISOString();
const daysAgoIso = (days: number) => new Date(Date.now() - days * 86400_000).toISOString();
const daysAheadIso = (days: number) => new Date(Date.now() + days * 86400_000).toISOString();

const db = {
  users: [
    {
      id: '00000000-0000-0000-0000-000000000101',
      full_name: 'Nadia Pramesti',
      email: 'nadia.pramesti@contoh.id',
      phone: '081288990011',
      avatar_url: null,
      role: 'customer',
      is_blocked: false,
      permissions: {},
      passwordHash: null,
      created_at: daysAgoIso(18),
      updated_at: daysAgoIso(2),
    },
    {
      id: '00000000-0000-0000-0000-000000000102',
      full_name: 'Bagus Wirawan',
      email: 'bagus.wirawan@contoh.id',
      phone: '081377665544',
      avatar_url: null,
      role: 'customer',
      is_blocked: false,
      permissions: {},
      passwordHash: null,
      created_at: daysAgoIso(10),
      updated_at: daysAgoIso(1),
    },
  ] as UserAccount[],
  addresses: [
    {
      id: 'addr-01',
      user_id: '00000000-0000-0000-0000-000000000101',
      label: 'Rumah Kemang',
      recipient_name: 'Nadia Pramesti',
      phone: '081288990011',
      province_id: '6',
      province_name: 'DKI Jakarta',
      city_id: '153',
      city_name: 'Jakarta Selatan',
      district: 'Mampang Prapatan',
      postal_code: '12730',
      full_address: 'Jl. Kemang Timur No. 18, RT 04/RW 03',
      is_default: true,
      created_at: daysAgoIso(15),
      updated_at: daysAgoIso(15),
    },
  ],
  categories: [
    {
      id: '11111111-1111-1111-1111-111111111101',
      name: 'Keramik & Kopi',
      slug: 'keramik-kopi',
      description: 'Peralatan seduh manual dan tembikar stoneware buatan pengrajin lokal.',
      image_url: '/src/assets/images/product_ceramic_pour_over_1796536166972.jpg',
      parent_id: null,
      sort_order: 1,
      is_active: true,
      created_at: daysAgoIso(30),
      updated_at: daysAgoIso(30),
    },
    {
      id: '11111111-1111-1111-1111-111111111102',
      name: 'Tas & Kulit',
      slug: 'tas-kulit',
      description: 'Tas kerja dan aksesori kulit sapi nabati yang dijahit tangan.',
      image_url: '/src/assets/images/product_leather_tote_1796536170513.jpg',
      parent_id: null,
      sort_order: 2,
      is_active: true,
      created_at: daysAgoIso(30),
      updated_at: daysAgoIso(30),
    },
    {
      id: '11111111-1111-1111-1111-111111111103',
      name: 'Pencahayaan',
      slug: 'pencahayaan',
      description: 'Lampu meja dan lampu gantung arsitektural berbahan kuningan & kaca opal.',
      image_url: '/src/assets/images/product_brass_table_lamp_1796536170399.jpg',
      parent_id: null,
      sort_order: 3,
      is_active: true,
      created_at: daysAgoIso(30),
      updated_at: daysAgoIso(30),
    },
    {
      id: '11111111-1111-1111-1111-111111111104',
      name: 'Busana Linen',
      slug: 'busana-linen',
      description: 'Pakaian harian berbahan linen organik yang sejuk untuk iklim tropis.',
      image_url: '/src/assets/images/product_linen_overshirt_1796536167933.jpg',
      parent_id: null,
      sort_order: 4,
      is_active: true,
      created_at: daysAgoIso(30),
      updated_at: daysAgoIso(30),
    },
    {
      id: '11111111-1111-1111-1111-111111111105',
      name: 'Kriya Kayu',
      slug: 'kriya-kayu',
      description: 'Peralatan saji dan dekorasi meja dari kayu jati perhutani.',
      image_url: '/src/assets/images/product_teak_serving_board_1796536169268.jpg',
      parent_id: null,
      sort_order: 5,
      is_active: true,
      created_at: daysAgoIso(30),
      updated_at: daysAgoIso(30),
    },
  ],
  brands: [
    {
      id: '22222222-2222-2222-2222-222222222201',
      name: 'Tanah & Api Studio',
      slug: 'tanah-api-studio',
      logo_url: null,
      description: 'Studio keramik stoneware asal Ubud & Bandung.',
      sort_order: 1,
      is_active: true,
      created_at: daysAgoIso(30),
      updated_at: daysAgoIso(30),
    },
    {
      id: '22222222-2222-2222-2222-222222222202',
      name: 'Kulit Garut Atelier',
      slug: 'kulit-garut-atelier',
      logo_url: null,
      description: 'Karya kulit vegetable-tanned garapan pengrajin Jawa Barat.',
      sort_order: 2,
      is_active: true,
      created_at: daysAgoIso(30),
      updated_at: daysAgoIso(30),
    },
    {
      id: '22222222-2222-2222-2222-222222222203',
      name: 'Surya Loka Lighting',
      slug: 'surya-loka-lighting',
      logo_url: null,
      description: 'Pencahayaan arsitektural kuningan solid.',
      sort_order: 3,
      is_active: true,
      created_at: daysAgoIso(30),
      updated_at: daysAgoIso(30),
    },
    {
      id: '22222222-2222-2222-2222-222222222204',
      name: 'Tenun Tropis',
      slug: 'tenun-tropis',
      logo_url: null,
      description: 'Koleksi linen & katun organik berpotongan bersih.',
      sort_order: 4,
      is_active: true,
      created_at: daysAgoIso(30),
      updated_at: daysAgoIso(30),
    },
    {
      id: '22222222-2222-2222-2222-222222222205',
      name: 'Jati Jepara Collective',
      slug: 'jati-jepara-collective',
      logo_url: null,
      description: 'Kriya kayu jati solid bersertifikat SVLK.',
      sort_order: 5,
      is_active: true,
      created_at: daysAgoIso(30),
      updated_at: daysAgoIso(30),
    },
  ],
  products: [
    {
      id: '33333333-3333-3333-3333-333333333301',
      category_id: '11111111-1111-1111-1111-111111111101',
      brand_id: '22222222-2222-2222-2222-222222222201',
      name: 'Set Seduh Keramik Stoneware Senja',
      slug: 'set-seduh-keramik-stoneware-senja',
      short_description: 'Dripper V60 dan server kopi keramik bakar suhu tinggi 1260°C.',
      description:
        'Dibuat menggunakan teknik putar tangan dengan tanah liat stoneware pilihan. Alur spiral pada dinding dripper membantu ekstraksi kopi lebih merata dan mempertahankan suhu seduh stabil.',
      base_price: 485000,
      discount_price: 425000,
      weight_grams: 850,
      is_active: true,
      is_featured: true,
      is_flash_sale: true,
      flash_sale_end: daysAheadIso(5),
      rating_avg: 4.9,
      review_count: 24,
      sold_count: 142,
      min_stock_alert: 5,
      created_at: daysAgoIso(25),
      updated_at: daysAgoIso(1),
    },
    {
      id: '33333333-3333-3333-3333-333333333302',
      category_id: '11111111-1111-1111-1111-111111111102',
      brand_id: '22222222-2222-2222-2222-222222222202',
      name: 'Tas Tote Kulit Nabati Garut Cognac',
      slug: 'tas-tote-kulit-nabati-garut-cognac',
      short_description: 'Kulit sapi full-grain samak nabati dengan kompartemen laptop 14 inci.',
      description:
        'Dijahit dengan benang linen berlilin dan dilengkapi paku keling kuningan solid. Seiring pemakaian, kulit nabati akan membentuk patina hangat yang unik.',
      base_price: 1450000,
      discount_price: null,
      weight_grams: 950,
      is_active: true,
      is_featured: true,
      is_flash_sale: false,
      flash_sale_end: null,
      rating_avg: 4.85,
      review_count: 18,
      sold_count: 89,
      min_stock_alert: 4,
      created_at: daysAgoIso(22),
      updated_at: daysAgoIso(2),
    },
    {
      id: '33333333-3333-3333-3333-333333333303',
      category_id: '11111111-1111-1111-1111-111111111103',
      brand_id: '22222222-2222-2222-2222-222222222203',
      name: 'Lampu Meja Kuningan Opal Pijar',
      slug: 'lampu-meja-kuningan-opal-pijar',
      short_description: 'Kuningan brushed dengan kap bola kaca opal tiup tangan dan dimmer.',
      description:
        'Menghadirkan cahaya hangat 2700K yang lembut tanpa silau. Basis kuningan padat memberikan stabilitas sempurna untuk meja kerja atau nakas kamar tidur.',
      base_price: 1290000,
      discount_price: 1090000,
      weight_grams: 2100,
      is_active: true,
      is_featured: true,
      is_flash_sale: true,
      flash_sale_end: daysAheadIso(5),
      rating_avg: 4.95,
      review_count: 31,
      sold_count: 114,
      min_stock_alert: 3,
      created_at: daysAgoIso(19),
      updated_at: daysAgoIso(1),
    },
    {
      id: '33333333-3333-3333-3333-333333333304',
      category_id: '11111111-1111-1111-1111-111111111104',
      brand_id: '22222222-2222-2222-2222-222222222204',
      name: 'Kemeja Overshirt Linen Organik Arang',
      slug: 'kemeja-overshirt-linen-organik-arang',
      short_description: 'Linen 240gsm breathable dengan kancing corozo alami dan dua saku dada.',
      description:
        'Dirancang sebagai luaran serbaguna untuk cuaca tropis. Serat linen yang telah melalui proses stone-wash terasa lembut sejak pemakaian pertama.',
      base_price: 645000,
      discount_price: null,
      weight_grams: 420,
      is_active: true,
      is_featured: true,
      is_flash_sale: false,
      flash_sale_end: null,
      rating_avg: 4.75,
      review_count: 15,
      sold_count: 76,
      min_stock_alert: 6,
      created_at: daysAgoIso(14),
      updated_at: daysAgoIso(3),
    },
    {
      id: '33333333-3333-3333-3333-333333333305',
      category_id: '11111111-1111-1111-1111-111111111105',
      brand_id: '22222222-2222-2222-2222-222222222205',
      name: 'Papan Saji Jati Solid & Mangkuk Keramik',
      slug: 'papan-saji-jati-solid-mangkuk-keramik',
      short_description: 'Kayu jati perhutani finishing food-grade beeswax plus 2 mangkuk saji.',
      description:
        'Setiap papan saji memiliki pola serat kayu jati alami yang tidak pernah sama. Aman untuk menyajikan hidangan hangat maupun keju & artisan bread.',
      base_price: 390000,
      discount_price: 329000,
      weight_grams: 1100,
      is_active: true,
      is_featured: true,
      is_flash_sale: true,
      flash_sale_end: daysAheadIso(5),
      rating_avg: 4.88,
      review_count: 22,
      sold_count: 165,
      min_stock_alert: 5,
      created_at: daysAgoIso(11),
      updated_at: daysAgoIso(1),
    },
    {
      id: '33333333-3333-3333-3333-333333333306',
      category_id: '11111111-1111-1111-1111-111111111105',
      brand_id: '22222222-2222-2222-2222-222222222205',
      name: 'Kursi Santai Anyaman Rotan & Jati Jepara',
      slug: 'kursi-santai-anyaman-rotan-jati-jepara',
      short_description: 'Rangka kayu jati solid berpadu anyaman rotan alami dan bantalan linen.',
      description:
        'Kursi santai proporsi rendah yang terinspirasi arsitektur tropis modern. Dirakit dengan sambungan mortise-and-tenon tanpa sekrup terlihat.',
      base_price: 3850000,
      discount_price: 3490000,
      weight_grams: 12000,
      is_active: true,
      is_featured: false,
      is_flash_sale: false,
      flash_sale_end: null,
      rating_avg: 5.0,
      review_count: 9,
      sold_count: 34,
      min_stock_alert: 2,
      created_at: daysAgoIso(7),
      updated_at: daysAgoIso(1),
    },
  ] as Array<{
    id: string;
    category_id: string | null;
    brand_id: string | null;
    name: string;
    slug: string;
    short_description: string | null;
    description: string;
    base_price: number;
    discount_price: number | null;
    weight_grams: number;
    is_active: boolean;
    is_featured: boolean;
    is_flash_sale: boolean;
    flash_sale_end: string | null;
    rating_avg: number;
    review_count: number;
    sold_count: number;
    min_stock_alert: number;
    created_at: string;
    updated_at: string;
  }>,
  product_variants: [
    { id: 'var-01', product_id: '33333333-3333-3333-3333-333333333301', sku: 'LK-KRM-01-CRM', name: 'Krem Pasir (600ml)', size: '600ml', color: 'Krem Pasir', price: 425000, stock: 28, is_active: true, created_at: daysAgoIso(25), updated_at: daysAgoIso(1) },
    { id: 'var-02', product_id: '33333333-3333-3333-3333-333333333301', sku: 'LK-KRM-01-ABU', name: 'Abu Basalt (600ml)', size: '600ml', color: 'Abu Basalt', price: 425000, stock: 14, is_active: true, created_at: daysAgoIso(25), updated_at: daysAgoIso(1) },
    { id: 'var-03', product_id: '33333333-3333-3333-3333-333333333302', sku: 'LK-KLT-02-COG', name: 'Cognac Klasik', size: 'All Size', color: 'Cognac', price: 1450000, stock: 11, is_active: true, created_at: daysAgoIso(22), updated_at: daysAgoIso(1) },
    { id: 'var-04', product_id: '33333333-3333-3333-3333-333333333302', sku: 'LK-KLT-02-ESP', name: 'Espresso Gelap', size: 'All Size', color: 'Espresso', price: 1450000, stock: 3, is_active: true, created_at: daysAgoIso(22), updated_at: daysAgoIso(1) },
    { id: 'var-05', product_id: '33333333-3333-3333-3333-333333333303', sku: 'LK-LMP-03-BRS', name: 'Kuningan Hangat 2700K', size: 'Standard', color: 'Brushed Brass', price: 1090000, stock: 9, is_active: true, created_at: daysAgoIso(19), updated_at: daysAgoIso(1) },
    { id: 'var-06', product_id: '33333333-3333-3333-3333-333333333304', sku: 'LK-BSN-04-M', name: 'Ukuran M - Arang', size: 'M', color: 'Arang', price: 645000, stock: 18, is_active: true, created_at: daysAgoIso(14), updated_at: daysAgoIso(1) },
    { id: 'var-07', product_id: '33333333-3333-3333-3333-333333333304', sku: 'LK-BSN-04-L', name: 'Ukuran L - Arang', size: 'L', color: 'Arang', price: 645000, stock: 12, is_active: true, created_at: daysAgoIso(14), updated_at: daysAgoIso(1) },
    { id: 'var-08', product_id: '33333333-3333-3333-3333-333333333304', sku: 'LK-BSN-04-XL', name: 'Ukuran XL - Arang', size: 'XL', color: 'Arang', price: 645000, stock: 4, is_active: true, created_at: daysAgoIso(14), updated_at: daysAgoIso(1) },
    { id: 'var-09', product_id: '33333333-3333-3333-3333-333333333305', sku: 'LK-KYU-05-NAT', name: 'Jati Natural + 2 Mangkuk', size: '42x24cm', color: 'Jati Natural', price: 329000, stock: 32, is_active: true, created_at: daysAgoIso(11), updated_at: daysAgoIso(1) },
    { id: 'var-10', product_id: '33333333-3333-3333-3333-333333333306', sku: 'LK-KYU-06-RTN', name: 'Jati Natural & Rotan Alami', size: '72x68x74cm', color: 'Natural Teak', price: 3490000, stock: 5, is_active: true, created_at: daysAgoIso(7), updated_at: daysAgoIso(1) },
  ],
  product_images: [
    { id: 'img-01', product_id: '33333333-3333-3333-3333-333333333301', url: '/src/assets/images/product_ceramic_pour_over_1796536166972.jpg', alt_text: 'Set Seduh Keramik Stoneware Senja', sort_order: 0, is_primary: true, created_at: daysAgoIso(25) },
    { id: 'img-02', product_id: '33333333-3333-3333-3333-333333333302', url: '/src/assets/images/product_leather_tote_1796536170513.jpg', alt_text: 'Tas Tote Kulit Nabati Garut Cognac', sort_order: 0, is_primary: true, created_at: daysAgoIso(22) },
    { id: 'img-03', product_id: '33333333-3333-3333-3333-333333333303', url: '/src/assets/images/product_brass_table_lamp_1796536170399.jpg', alt_text: 'Lampu Meja Kuningan Opal Pijar', sort_order: 0, is_primary: true, created_at: daysAgoIso(19) },
    { id: 'img-04', product_id: '33333333-3333-3333-3333-333333333304', url: '/src/assets/images/product_linen_overshirt_1796536167933.jpg', alt_text: 'Kemeja Overshirt Linen Organik Arang', sort_order: 0, is_primary: true, created_at: daysAgoIso(14) },
    { id: 'img-05', product_id: '33333333-3333-3333-3333-333333333305', url: '/src/assets/images/product_teak_serving_board_1796536169268.jpg', alt_text: 'Papan Saji Jati Solid & Mangkuk Keramik', sort_order: 0, is_primary: true, created_at: daysAgoIso(11) },
    { id: 'img-06', product_id: '33333333-3333-3333-3333-333333333306', url: '/src/assets/images/hero_lokakarya_living_1796536167175.jpg', alt_text: 'Kursi Santai Anyaman Rotan & Jati Jepara', sort_order: 0, is_primary: true, created_at: daysAgoIso(7) },
  ],
  cart_items: [] as Array<{ id: string; user_id: string; product_id: string; variant_id: string; quantity: number; is_selected: boolean }>,
  wishlists: [] as Array<{ id: string; user_id: string; product_id: string; created_at: string }>,
  vouchers: [
    {
      id: 'vch-01',
      code: 'LOKA10',
      name: 'Diskon Awal 10%',
      description: 'Potongan 10% untuk semua koleksi kurasi dengan minimal belanja Rp 300.000.',
      discount_type: 'percentage' as const,
      discount_value: 10,
      min_purchase: 300000,
      max_discount: 150000,
      quota: 250,
      used_count: 37,
      starts_at: daysAgoIso(10),
      ends_at: daysAheadIso(60),
      is_active: true,
      created_at: daysAgoIso(10),
      updated_at: daysAgoIso(10),
    },
    {
      id: 'vch-02',
      code: 'HEMAT50K',
      name: 'Potongan Langsung Rp 50.000',
      description: 'Berlaku untuk minimal transaksi Rp 500.000.',
      discount_type: 'fixed' as const,
      discount_value: 50000,
      min_purchase: 500000,
      max_discount: 50000,
      quota: 100,
      used_count: 14,
      starts_at: daysAgoIso(5),
      ends_at: daysAheadIso(30),
      is_active: true,
      created_at: daysAgoIso(5),
      updated_at: daysAgoIso(5),
    },
  ] as Array<{
    id: string;
    code: string;
    name: string;
    description: string;
    discount_type: 'percentage' | 'fixed';
    discount_value: number;
    min_purchase: number;
    max_discount: number | null;
    quota: number;
    used_count: number;
    starts_at: string;
    ends_at: string;
    is_active: boolean;
    created_at: string;
    updated_at: string;
  }>,
  orders: [
    {
      id: 'ord-01',
      order_number: 'LK-20261204-8821',
      user_id: '00000000-0000-0000-0000-000000000101',
      status: 'completed' as const,
      subtotal: 1515000,
      shipping_cost: 24000,
      discount_amount: 150000,
      tax_amount: 150150,
      total_amount: 1539150,
      voucher_code: 'LOKA10',
      shipping_address: {
        label: 'Rumah Kemang',
        recipient_name: 'Nadia Pramesti',
        phone: '081288990011',
        province_name: 'DKI Jakarta',
        city_name: 'Jakarta Selatan',
        district: 'Mampang Prapatan',
        postal_code: '12730',
        full_address: 'Jl. Kemang Timur No. 18, RT 04/RW 03',
      },
      customer_notes: 'Mohon kemas dengan kotak kado.',
      internal_notes: 'Sudah dikirim dengan bubble wrap tebal.',
      paid_at: daysAgoIso(3),
      shipped_at: daysAgoIso(2),
      completed_at: daysAgoIso(1),
      cancelled_at: null,
      cancel_reason: null,
      created_at: daysAgoIso(3),
      updated_at: daysAgoIso(1),
    },
    {
      id: 'ord-02',
      order_number: 'LK-20261205-4410',
      user_id: '00000000-0000-0000-0000-000000000102',
      status: 'waiting_verification' as const,
      subtotal: 1450000,
      shipping_cost: 18000,
      discount_amount: 50000,
      tax_amount: 154000,
      total_amount: 1572000,
      voucher_code: 'HEMAT50K',
      shipping_address: {
        label: 'Kantor Dago',
        recipient_name: 'Bagus Wirawan',
        phone: '081377665544',
        province_name: 'Jawa Barat',
        city_name: 'Kota Bandung',
        district: 'Coblong',
        postal_code: '40135',
        full_address: 'Jl. Ir. H. Juanda No. 112',
      },
      customer_notes: null,
      internal_notes: 'Menunggu cek mutasi BCA.',
      paid_at: null,
      shipped_at: null,
      completed_at: null,
      cancelled_at: null,
      cancel_reason: null,
      created_at: daysAgoIso(0),
      updated_at: daysAgoIso(0),
    },
    {
      id: 'ord-03',
      order_number: 'LK-20261205-9102',
      user_id: '00000000-0000-0000-0000-000000000101',
      status: 'processing' as const,
      subtotal: 974000,
      shipping_cost: 22000,
      discount_amount: 0,
      tax_amount: 107140,
      total_amount: 1103140,
      voucher_code: null,
      shipping_address: {
        label: 'Rumah Kemang',
        recipient_name: 'Nadia Pramesti',
        phone: '081288990011',
        province_name: 'DKI Jakarta',
        city_name: 'Jakarta Selatan',
        district: 'Mampang Prapatan',
        postal_code: '12730',
        full_address: 'Jl. Kemang Timur No. 18, RT 04/RW 03',
      },
      customer_notes: null,
      internal_notes: null,
      paid_at: daysAgoIso(0),
      shipped_at: null,
      completed_at: null,
      cancelled_at: null,
      cancel_reason: null,
      created_at: daysAgoIso(0),
      updated_at: daysAgoIso(0),
    },
  ] as Array<{
    id: string;
    order_number: string;
    user_id: string;
    status: 'pending_payment' | 'waiting_verification' | 'processing' | 'shipped' | 'delivered' | 'completed' | 'cancelled' | 'refunded';
    subtotal: number;
    shipping_cost: number;
    discount_amount: number;
    tax_amount: number;
    total_amount: number;
    voucher_code: string | null;
    shipping_address: {
      label: string;
      recipient_name: string;
      phone: string;
      province_name: string;
      city_name: string;
      district: string;
      postal_code: string;
      full_address: string;
    };
    customer_notes: string | null;
    internal_notes: string | null;
    paid_at: string | null;
    shipped_at: string | null;
    completed_at: string | null;
    cancelled_at: string | null;
    cancel_reason: string | null;
    created_at: string;
    updated_at: string;
  }>,
  order_items: [
    { id: 'oi-01', order_id: 'ord-01', product_id: '33333333-3333-3333-3333-333333333301', variant_id: 'var-01', product_name: 'Set Seduh Keramik Stoneware Senja', variant_name: 'Krem Pasir (600ml)', sku: 'LK-KRM-01-CRM', unit_price: 425000, quantity: 1, subtotal: 425000, weight_grams: 850, image_url: '/src/assets/images/product_ceramic_pour_over_1796536166972.jpg' },
    { id: 'oi-02', order_id: 'ord-01', product_id: '33333333-3333-3333-3333-333333333303', variant_id: 'var-05', product_name: 'Lampu Meja Kuningan Opal Pijar', variant_name: 'Kuningan Hangat 2700K', sku: 'LK-LMP-03-BRS', unit_price: 1090000, quantity: 1, subtotal: 1090000, weight_grams: 2100, image_url: '/src/assets/images/product_brass_table_lamp_1796536170399.jpg' },
    { id: 'oi-03', order_id: 'ord-02', product_id: '33333333-3333-3333-3333-333333333302', variant_id: 'var-03', product_name: 'Tas Tote Kulit Nabati Garut Cognac', variant_name: 'Cognac Klasik', sku: 'LK-KLT-02-COG', unit_price: 1450000, quantity: 1, subtotal: 1450000, weight_grams: 950, image_url: '/src/assets/images/product_leather_tote_1796536170513.jpg' },
    { id: 'oi-04', order_id: 'ord-03', product_id: '33333333-3333-3333-3333-333333333304', variant_id: 'var-06', product_name: 'Kemeja Overshirt Linen Organik Arang', variant_name: 'Ukuran M - Arang', sku: 'LK-BSN-04-M', unit_price: 645000, quantity: 1, subtotal: 645000, weight_grams: 420, image_url: '/src/assets/images/product_linen_overshirt_1796536167933.jpg' },
    { id: 'oi-05', order_id: 'ord-03', product_id: '33333333-3333-3333-3333-333333333305', variant_id: 'var-09', product_name: 'Papan Saji Jati Solid & Mangkuk Keramik', variant_name: 'Jati Natural + 2 Mangkuk', sku: 'LK-KYU-05-NAT', unit_price: 329000, quantity: 1, subtotal: 329000, weight_grams: 1100, image_url: '/src/assets/images/product_teak_serving_board_1796536169268.jpg' },
  ] as Array<{
    id: string;
    order_id: string;
    product_id: string;
    variant_id: string;
    product_name: string;
    variant_name: string;
    sku: string;
    unit_price: number;
    quantity: number;
    subtotal: number;
    weight_grams: number;
    image_url: string | null;
  }>,
  payments: [
    { id: 'pay-01', order_id: 'ord-01', payment_method: 'midtrans_qris' as const, provider: 'midtrans', status: 'paid' as const, amount: 1539150, external_id: 'LK-20261204-8821', payment_url: null, va_number: null, qris_payload: '000201010212', proof_url: null, bank_name: null, account_name: null, verified_at: daysAgoIso(3), paid_at: daysAgoIso(3), created_at: daysAgoIso(3) },
    { id: 'pay-02', order_id: 'ord-02', payment_method: 'manual_transfer' as const, provider: 'manual', status: 'pending' as const, amount: 1572000, external_id: 'LK-20261205-4410', payment_url: null, va_number: null, qris_payload: null, proof_url: '/src/assets/images/product_leather_tote_1796536170513.jpg', bank_name: 'BCA', account_name: 'Bagus Wirawan', verified_at: null, paid_at: null, created_at: daysAgoIso(0) },
    { id: 'pay-03', order_id: 'ord-03', payment_method: 'midtrans_va' as const, provider: 'midtrans', status: 'paid' as const, amount: 1103140, external_id: 'LK-20261205-9102', payment_url: null, va_number: '88010812889900', qris_payload: null, proof_url: null, bank_name: null, account_name: null, verified_at: daysAgoIso(0), paid_at: daysAgoIso(0), created_at: daysAgoIso(0) },
  ] as Array<{
    id: string;
    order_id: string;
    payment_method: 'midtrans_va' | 'midtrans_qris' | 'midtrans_ewallet' | 'xendit_va' | 'xendit_qris' | 'manual_transfer';
    provider: string;
    status: 'pending' | 'paid' | 'failed' | 'expired' | 'refunded';
    amount: number;
    external_id: string | null;
    payment_url: string | null;
    va_number: string | null;
    qris_payload: string | null;
    proof_url: string | null;
    bank_name: string | null;
    account_name: string | null;
    verified_at: string | null;
    paid_at: string | null;
    created_at: string;
  }>,
  shipments: [
    {
      id: 'shp-01',
      order_id: 'ord-01',
      courier_code: 'jne',
      courier_name: 'JNE Express',
      service_name: 'YES',
      tracking_number: 'JNE00881928371',
      shipping_cost: 24000,
      weight_grams: 2950,
      estimated_days: '1 hari',
      status: 'delivered',
      tracking_history: [
        { timestamp: daysAgoIso(2), status: 'PICKED_UP', location: 'Jakarta Selatan', description: 'Paket dijemput kurir dari gudang LokaKarya Kemang.' },
        { timestamp: daysAgoIso(1), status: 'DELIVERED', location: 'Mampang Prapatan', description: 'Diterima langsung oleh Nadia Pramesti.' },
      ],
      shipped_at: daysAgoIso(2),
      delivered_at: daysAgoIso(1),
    },
    {
      id: 'shp-02',
      order_id: 'ord-02',
      courier_code: 'sicepat',
      courier_name: 'SiCepat',
      service_name: 'BEST',
      tracking_number: null,
      shipping_cost: 18000,
      weight_grams: 950,
      estimated_days: '1-2 hari',
      status: 'pending',
      tracking_history: [],
      shipped_at: null,
      delivered_at: null,
    },
    {
      id: 'shp-03',
      order_id: 'ord-03',
      courier_code: 'jnt',
      courier_name: 'J&T Express',
      service_name: 'EZ',
      tracking_number: null,
      shipping_cost: 22000,
      weight_grams: 1520,
      estimated_days: '2-3 hari',
      status: 'packed',
      tracking_history: [
        { timestamp: daysAgoIso(0), status: 'PACKED', location: 'Jakarta Selatan', description: 'Pesanan sedang dikemas di studio.' },
      ],
      shipped_at: null,
      delivered_at: null,
    },
  ] as Array<{
    id: string;
    order_id: string;
    courier_code: string;
    courier_name: string;
    service_name: string;
    tracking_number: string | null;
    shipping_cost: number;
    weight_grams: number;
    estimated_days: string | null;
    status: 'pending' | 'packed' | 'in_transit' | 'delivered';
    tracking_history: Array<{ timestamp: string; status: string; location: string; description: string }>;
    shipped_at: string | null;
    delivered_at: string | null;
  }>,
  reviews: [
    {
      id: 'rev-01',
      product_id: '33333333-3333-3333-3333-333333333301',
      order_id: 'ord-01',
      user_id: '00000000-0000-0000-0000-000000000101',
      rating: 5,
      comment: 'Tekstur stoneware-nya sangat rapi dan panas kopi terjaga cukup lama saat diseduh pagi hari.',
      photo_urls: [],
      admin_reply: 'Terima kasih Kak Nadia sudah mengapresiasi karya Tanah & Api Studio!',
      admin_replied_at: daysAgoIso(1),
      is_approved: true,
      created_at: daysAgoIso(1),
    },
    {
      id: 'rev-02',
      product_id: '33333333-3333-3333-3333-333333333303',
      order_id: 'ord-01',
      user_id: '00000000-0000-0000-0000-000000000101',
      rating: 5,
      comment: 'Cahayanya hangat sekali untuk sudut baca, kuningan terasa kokoh dan tidak ringkih.',
      photo_urls: [],
      admin_reply: null,
      admin_replied_at: null,
      is_approved: true,
      created_at: daysAgoIso(1),
    },
  ] as Array<{
    id: string;
    product_id: string;
    order_id: string | null;
    user_id: string;
    rating: number;
    comment: string;
    photo_urls: string[];
    admin_reply: string | null;
    admin_replied_at: string | null;
    is_approved: boolean;
    created_at: string;
  }>,
  returns: [
    {
      id: 'ret-01',
      order_id: 'ord-01',
      user_id: '00000000-0000-0000-0000-000000000101',
      reason: 'Ukuran tidak sesuai',
      description: 'Ingin tukar varian warna abu basalt apabila masih tersedia.',
      photo_urls: [],
      refund_amount: 425000,
      status: 'pending',
      admin_note: null,
      processed_at: null,
      created_at: daysAgoIso(0),
    },
  ] as Array<{
    id: string;
    order_id: string;
    user_id: string;
    reason: string;
    description: string;
    photo_urls: string[];
    refund_amount: number;
    status: 'pending' | 'approved' | 'rejected' | 'refunded';
    admin_note: string | null;
    processed_at: string | null;
    created_at: string;
  }>,
  banners: [
    {
      id: 'ban-01',
      title: 'Karya Pengrajin Lokal untuk Ruang Harian Anda',
      subtitle: 'Koleksi terbatas keramik stoneware, pencahayaan kuningan, kulit nabati, dan kayu jati pilihan.',
      image_url: '/src/assets/images/hero_lokakarya_living_1796536167175.jpg',
      cta_label: 'Jelajahi Koleksi',
      cta_link: '/katalog',
      position: 'hero',
      sort_order: 1,
      is_active: true,
      starts_at: null,
      ends_at: null,
      created_at: daysAgoIso(20),
      updated_at: daysAgoIso(1),
    },
  ],
  notifications: [
    {
      id: 'ntf-01',
      user_id: '00000000-0000-0000-0000-000000000101',
      title: 'Pesanan LK-20261205-9102 Diproses',
      message: 'Pembayaran via Virtual Account telah diterima. Tim kami sedang mengemas pesanan Anda.',
      type: 'order',
      link: '/pesanan/ord-03',
      is_read: false,
      created_at: daysAgoIso(0),
    },
  ],
  stock_movements: [
    {
      id: 'sm-01',
      product_id: '33333333-3333-3333-3333-333333333301',
      variant_id: 'var-01',
      movement_type: 'out',
      quantity_change: -1,
      stock_before: 29,
      stock_after: 28,
      reference_type: 'order',
      reference_id: 'ord-01',
      note: 'Pengurangan stok otomatis saat pembayaran terverifikasi',
      created_by: null,
      created_at: daysAgoIso(3),
    },
    {
      id: 'sm-02',
      product_id: '33333333-3333-3333-3333-333333333302',
      variant_id: 'var-04',
      movement_type: 'in',
      quantity_change: 3,
      stock_before: 0,
      stock_after: 3,
      reference_type: 'restock',
      reference_id: null,
      note: 'Restok batch Garut Desember',
      created_by: null,
      created_at: daysAgoIso(2),
    },
  ] as Array<{
    id: string;
    product_id: string;
    variant_id: string;
    movement_type: 'in' | 'out' | 'adjustment' | 'return';
    quantity_change: number;
    stock_before: number;
    stock_after: number;
    reference_type: string | null;
    reference_id: string | null;
    note: string | null;
    created_by: string | null;
    created_at: string;
  }>,
  store_settings: {
    id: 1,
    store_name: 'LokaKarya',
    tagline: 'Kurasi Karya & Gaya Hidup Nusantara',
    logo_url: null,
    email: 'halo@lokakarya.id',
    phone: '+62 21 5088 9210',
    address: 'Jl. Kemang Raya No. 48, Jakarta Selatan 12730',
    city_id: '153',
    city_name: 'Jakarta Selatan',
    tax_rate: 11,
    enabled_couriers: ['jne', 'jnt', 'sicepat', 'anteraja'],
    enabled_payment_methods: ['midtrans_va', 'midtrans_qris', 'midtrans_ewallet', 'manual_transfer'],
    bank_accounts: [
      { bank: 'BCA', account_number: '5480192831', account_name: 'PT LokaKarya Nusantara' },
      { bank: 'Mandiri', account_number: '1270009182736', account_name: 'PT LokaKarya Nusantara' },
    ],
    staff_permissions: {
      staff: {
        products: true,
        orders: true,
        returns: true,
        inventory: true,
        reviews: true,
        reports: false,
        staff: false,
        settings: false,
        audit: false,
      },
    },
    updated_at: daysAgoIso(5),
  },
  audit_logs: [
    {
      id: 'aud-01',
      actor_id: null,
      actor_email: 'sistem@lokakarya.id',
      actor_role: 'admin' as const,
      action: 'SEED_INITIAL_CATALOG',
      entity_type: 'products',
      entity_id: null,
      old_data: null,
      new_data: { count: 6 },
      ip_address: '127.0.0.1',
      created_at: daysAgoIso(5),
    },
  ] as Array<{
    id: string;
    actor_id: string | null;
    actor_email: string;
    actor_role: 'customer' | 'staff' | 'admin';
    action: string;
    entity_type: string;
    entity_id: string | null;
    old_data: unknown;
    new_data: unknown;
    ip_address: string;
    created_at: string;
  }>,
};

// SSE Realtime Subscribers
const sseClients = new Set<Response>();
function broadcastRealtime(event: string, payload: unknown) {
  const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    res.write(data);
  }
}

function hydrateProduct(p: (typeof db.products)[number]) {
  return {
    ...p,
    category: db.categories.find((c) => c.id === p.category_id) ?? null,
    brand: db.brands.find((b) => b.id === p.brand_id) ?? null,
    variants: db.product_variants.filter((v) => v.product_id === p.id),
    images: db.product_images.filter((i) => i.product_id === p.id).sort((a, b) => a.sort_order - b.sort_order),
  };
}

function hydrateOrder(o: (typeof db.orders)[number]) {
  const customer = db.users.find((u) => u.id === o.user_id);
  return {
    ...o,
    customer: customer ? { id: customer.id, full_name: customer.full_name, email: customer.email, phone: customer.phone } : null,
    items: db.order_items.filter((i) => i.order_id === o.id),
    payment: db.payments.find((p) => p.order_id === o.id) ?? null,
    shipment: db.shipments.find((s) => s.order_id === o.id) ?? null,
  };
}

function sanitizeUser(u: UserAccount) {
  const { passwordHash: _ph, ...safe } = u;
  return safe;
}

function recordAudit(actor: UserAccount | null, action: string, entityType: string, entityId: string | null, newData?: unknown) {
  db.audit_logs.unshift({
    id: `aud-${crypto.randomUUID().slice(0, 8)}`,
    actor_id: actor?.id ?? null,
    actor_email: actor?.email ?? 'system',
    actor_role: actor?.role ?? 'admin',
    action,
    entity_type: entityType,
    entity_id: entityId,
    old_data: null,
    new_data: (newData ?? null) as never,
    ip_address: '127.0.0.1',
    created_at: nowIso(),
  });
}

interface AuthedRequest extends Request {
  authUser?: UserAccount;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Silakan masuk terlebih dahulu' });
    return;
  }
  const token = header.slice(7);
  const claims = verifyToken(token);
  if (!claims) {
    res.status(401).json({ error: 'Sesi berakhir, silakan masuk kembali' });
    return;
  }
  const user = db.users.find((u) => u.id === claims.sub);
  if (!user || user.is_blocked) {
    res.status(403).json({ error: 'Akun tidak aktif atau diblokir' });
    return;
  }
  req.authUser = user;
  next();
}

function requireStaff(req: AuthedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (!req.authUser || !['admin', 'staff'].includes(req.authUser.role)) {
      res.status(403).json({ error: 'Akses khusus admin atau staf' });
      return;
    }
    next();
  });
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (!req.authUser || req.authUser.role !== 'admin') {
      res.status(403).json({ error: 'Akses khusus administrator' });
      return;
    }
    next();
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '5mb' }));

  // ===========================================================================
  // REALTIME SSE
  // ===========================================================================
  app.get('/api/realtime', (req, res) => {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders();
    res.write('event: connected\ndata: {"ok":true}\n\n');
    sseClients.add(res);
    req.on('close', () => sseClients.delete(res));
  });

  // ===========================================================================
  // AUTH ROUTES
  // ===========================================================================
  app.get('/api/auth/admin-status', (_req, res) => {
    const hasAdmin = db.users.some((u) => u.role === 'admin' && Boolean(u.passwordHash));
    const hasEnvPasscode = Boolean(process.env.ADMIN_BOOT_PASSCODE);
    res.json({ hasAdmin, hasEnvPasscode });
  });

  app.post('/api/auth/claim-admin', (req, res) => {
    const existingAdmin = db.users.find((u) => u.role === 'admin' && Boolean(u.passwordHash));
    if (existingAdmin) {
      res.status(409).json({ error: 'Akun admin utama sudah terdaftar. Gunakan form login.' });
      return;
    }
    const { full_name, email, password } = req.body ?? {};
    if (!email || !password || String(password).length < 6) {
      res.status(400).json({ error: 'Email dan kata sandi minimal 6 karakter wajib diisi.' });
      return;
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    const adminUser: UserAccount = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      full_name: String(full_name || 'Admin Utama').trim(),
      email: normalizedEmail,
      phone: null,
      avatar_url: null,
      role: 'admin',
      is_blocked: false,
      permissions: { products: true, orders: true, returns: true, inventory: true, reviews: true, reports: true, staff: true, settings: true, audit: true },
      passwordHash: hashPassword(String(password)),
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    db.users.push(adminUser);
    recordAudit(adminUser, 'CLAIM_FIRST_ADMIN', 'profiles', adminUser.id, { email: normalizedEmail });
    const token = signToken({ sub: adminUser.id, role: adminUser.role, exp: Date.now() + 7 * 86400_000 });
    res.status(201).json({ token, user: sanitizeUser(adminUser) });
  });

  app.post('/api/auth/register', (req, res) => {
    const { full_name, email, password, phone } = req.body ?? {};
    if (!email || !password || String(password).length < 6) {
      res.status(400).json({ error: 'Email dan kata sandi minimal 6 karakter wajib diisi' });
      return;
    }
    const normalizedEmail = String(email).trim().toLowerCase();
    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      res.status(409).json({ error: 'Email sudah terdaftar' });
      return;
    }
    const user: UserAccount = {
      id: `usr-${crypto.randomUUID().slice(0, 8)}`,
      full_name: String(full_name || normalizedEmail.split('@')[0]).trim(),
      email: normalizedEmail,
      phone: phone ? String(phone) : null,
      avatar_url: null,
      role: 'customer',
      is_blocked: false,
      permissions: {},
      passwordHash: hashPassword(String(password)),
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    db.users.push(user);
    db.notifications.unshift({
      id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
      user_id: user.id,
      title: 'Selamat Datang di LokaKarya',
      message: 'Akun Anda siap digunakan. Gunakan kode LOKA10 untuk diskon 10% transaksi pertama.',
      type: 'account',
      link: '/katalog',
      is_read: false,
      created_at: nowIso(),
    });
    const token = signToken({ sub: user.id, role: user.role, exp: Date.now() + 7 * 86400_000 });
    res.status(201).json({ token, user: sanitizeUser(user) });
  });

  app.post('/api/auth/login', (req, res) => {
    const { email, password } = req.body ?? {};
    const normalizedEmail = String(email || '').trim().toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!user || !user.passwordHash || !verifyPassword(String(password || ''), user.passwordHash)) {
      res.status(401).json({ error: 'Email atau kata sandi salah' });
      return;
    }
    if (user.is_blocked) {
      res.status(403).json({ error: 'Akun Anda sedang diblokir. Hubungi dukungan pelanggan.' });
      return;
    }
    const token = signToken({ sub: user.id, role: user.role, exp: Date.now() + 7 * 86400_000 });
    res.json({ token, user: sanitizeUser(user) });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const { email } = req.body ?? {};
    res.json({ sent: true, message: `Tautan pengaturan ulang kata sandi telah dikirim ke ${email || 'email Anda'}.` });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: sanitizeUser(req.authUser!) });
  });

  app.patch('/api/auth/profile', requireAuth, (req: AuthedRequest, res) => {
    const user = req.authUser!;
    const { full_name, phone, avatar_url } = req.body ?? {};
    if (typeof full_name === 'string') user.full_name = full_name.trim();
    if (typeof phone === 'string') user.phone = phone.trim();
    if (typeof avatar_url === 'string') user.avatar_url = avatar_url;
    user.updated_at = nowIso();
    res.json({ user: sanitizeUser(user) });
  });

  // ===========================================================================
  // PUBLIC CATALOG
  // ===========================================================================
  app.get('/api/catalog', (_req, res) => {
    res.json({
      products: db.products.filter((p) => p.is_active).map(hydrateProduct),
      categories: db.categories.filter((c) => c.is_active).sort((a, b) => a.sort_order - b.sort_order),
      brands: db.brands.filter((b) => b.is_active).sort((a, b) => a.sort_order - b.sort_order),
      banners: db.banners.filter((b) => b.is_active).sort((a, b) => a.sort_order - b.sort_order),
      vouchers: db.vouchers.filter((v) => v.is_active),
      settings: db.store_settings,
    });
  });

  app.get('/api/products/:slug', (req, res) => {
    const product = db.products.find((p) => p.slug === req.params.slug);
    if (!product) {
      res.status(404).json({ error: 'Produk tidak ditemukan' });
      return;
    }
    const reviews = db.reviews
      .filter((r) => r.product_id === product.id && r.is_approved)
      .map((r) => {
        const u = db.users.find((x) => x.id === r.user_id);
        return { ...r, user: u ? { full_name: u.full_name, avatar_url: u.avatar_url } : { full_name: 'Pembeli Terverifikasi', avatar_url: null } };
      });
    const related = db.products
      .filter((p) => p.id !== product.id && p.is_active)
      .slice(0, 3)
      .map(hydrateProduct);
    res.json({ product: hydrateProduct(product), reviews, related });
  });

  // ===========================================================================
  // SHIPPING & VOUCHER CALCULATION
  // ===========================================================================
  app.post('/api/shipping/calculate', async (req, res) => {
    const { destination_city_id = '153', weight_grams = 1000, courier = 'jne' } = req.body ?? {};
    const apiKey = process.env.RAJAONGKIR_API_KEY;
    const origin = process.env.RAJAONGKIR_ORIGIN_CITY_ID ?? '153';
    const weightKg = Math.max(1, Math.ceil(Number(weight_grams) / 1000));

    if (apiKey && destination_city_id) {
      try {
        const response = await fetch('https://api.rajaongkir.com/starter/cost', {
          method: 'POST',
          headers: { key: apiKey, 'content-type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams({
            origin,
            destination: String(destination_city_id),
            weight: String(Math.max(100, Number(weight_grams))),
            courier: String(courier),
          }),
        });
        const json = await response.json();
        const costs = json?.rajaongkir?.results?.[0]?.costs;
        if (Array.isArray(costs) && costs.length > 0) {
          return res.json({
            rates: costs.map((c: { service: string; description: string; cost: Array<{ value: number; etd: string }> }) => ({
              code: courier,
              name: json.rajaongkir.results[0].name,
              service: c.service,
              description: c.description,
              cost: c.cost[0]?.value ?? 18000,
              etd: `${c.cost[0]?.etd ?? '2-3'} hari`,
              source: 'rajaongkir',
            })),
          });
        }
      } catch {
        // Fallback to manual rate table
      }
    }

    const baseRates = [
      { code: 'jne', name: 'JNE Express', service: 'REG', description: 'Layanan Reguler', base: 14000, perKg: 9000, etd: '2-3 hari' },
      { code: 'jne', name: 'JNE Express', service: 'YES', description: 'Yakin Esok Sampai', base: 26000, perKg: 16000, etd: '1 hari' },
      { code: 'jnt', name: 'J&T Express', service: 'EZ', description: 'Reguler Nasional', base: 15000, perKg: 8500, etd: '2-3 hari' },
      { code: 'sicepat', name: 'SiCepat', service: 'BEST', description: 'Besok Sampai Tujuan', base: 22000, perKg: 14000, etd: '1-2 hari' },
      { code: 'anteraja', name: 'AnterAja', service: 'REG', description: 'Layanan Reguler', base: 13000, perKg: 8000, etd: '2-4 hari' },
    ];
    const zoneMultiplier = String(destination_city_id).startsWith('15') ? 1 : 1.35;
    res.json({
      rates: baseRates.map((r) => ({
        code: r.code,
        name: r.name,
        service: r.service,
        description: r.description,
        cost: Math.round(((r.base + (weightKg - 1) * r.perKg) * zoneMultiplier) / 1000) * 1000,
        etd: r.etd,
        source: 'fallback_table',
      })),
    });
  });

  app.post('/api/vouchers/validate', (req, res) => {
    const code = String(req.body?.code || '').trim().toUpperCase();
    const subtotal = Number(req.body?.subtotal || 0);
    const voucher = db.vouchers.find((v) => v.code === code && v.is_active);
    if (!voucher) {
      res.status(404).json({ error: 'Kode voucher tidak ditemukan atau tidak aktif' });
      return;
    }
    if (voucher.used_count >= voucher.quota) {
      res.status(400).json({ error: 'Kuota voucher sudah habis' });
      return;
    }
    if (subtotal < voucher.min_purchase) {
      res.status(400).json({ error: `Minimal belanja Rp ${voucher.min_purchase.toLocaleString('id-ID')}` });
      return;
    }
    let discount = voucher.discount_type === 'percentage'
      ? Math.round((subtotal * voucher.discount_value) / 100)
      : voucher.discount_value;
    if (voucher.max_discount) discount = Math.min(discount, voucher.max_discount);
    res.json({ voucher, discount_amount: discount });
  });

  // ===========================================================================
  // USER: ADDRESSES, CART, WISHLIST, ORDERS, REVIEWS, NOTIFICATIONS
  // ===========================================================================
  app.get('/api/addresses', requireAuth, (req: AuthedRequest, res) => {
    res.json({ addresses: db.addresses.filter((a) => a.user_id === req.authUser!.id) });
  });

  app.post('/api/addresses', requireAuth, (req: AuthedRequest, res) => {
    const body = req.body ?? {};
    if (body.is_default) {
      db.addresses.filter((a) => a.user_id === req.authUser!.id).forEach((a) => (a.is_default = false));
    }
    const addr = {
      id: `addr-${crypto.randomUUID().slice(0, 8)}`,
      user_id: req.authUser!.id,
      label: String(body.label || 'Rumah'),
      recipient_name: String(body.recipient_name || req.authUser!.full_name),
      phone: String(body.phone || ''),
      province_id: String(body.province_id || '6'),
      province_name: String(body.province_name || 'DKI Jakarta'),
      city_id: String(body.city_id || '153'),
      city_name: String(body.city_name || 'Jakarta Selatan'),
      district: String(body.district || ''),
      postal_code: String(body.postal_code || ''),
      full_address: String(body.full_address || ''),
      is_default: Boolean(body.is_default) || !db.addresses.some((a) => a.user_id === req.authUser!.id),
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    db.addresses.push(addr);
    res.status(201).json({ address: addr });
  });

  app.patch('/api/addresses/:id', requireAuth, (req: AuthedRequest, res) => {
    const addr = db.addresses.find((a) => a.id === req.params.id && a.user_id === req.authUser!.id);
    if (!addr) {
      res.status(404).json({ error: 'Alamat tidak ditemukan' });
      return;
    }
    if (req.body?.is_default) {
      db.addresses.filter((a) => a.user_id === req.authUser!.id).forEach((a) => (a.is_default = false));
    }
    Object.assign(addr, req.body, { updated_at: nowIso() });
    res.json({ address: addr });
  });

  app.delete('/api/addresses/:id', requireAuth, (req: AuthedRequest, res) => {
    const idx = db.addresses.findIndex((a) => a.id === req.params.id && a.user_id === req.authUser!.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Alamat tidak ditemukan' });
      return;
    }
    db.addresses.splice(idx, 1);
    res.json({ ok: true });
  });

  app.get('/api/cart', requireAuth, (req: AuthedRequest, res) => {
    const items = db.cart_items
      .filter((c) => c.user_id === req.authUser!.id)
      .map((c) => {
        const product = db.products.find((p) => p.id === c.product_id)!;
        const variant = db.product_variants.find((v) => v.id === c.variant_id)!;
        const img = db.product_images.find((i) => i.product_id === c.product_id && i.is_primary) ?? db.product_images.find((i) => i.product_id === c.product_id);
        return { ...c, cart_id: req.authUser!.id, product, variant, image_url: img?.url ?? null };
      })
      .filter((c) => c.product && c.variant);
    res.json({ items });
  });

  app.post('/api/cart', requireAuth, (req: AuthedRequest, res) => {
    const { product_id, variant_id, quantity = 1 } = req.body ?? {};
    const variant = db.product_variants.find((v) => v.id === variant_id && v.product_id === product_id);
    if (!variant) {
      res.status(404).json({ error: 'Varian produk tidak ditemukan' });
      return;
    }
    const existing = db.cart_items.find((c) => c.user_id === req.authUser!.id && c.variant_id === variant_id);
    if (existing) {
      existing.quantity = Math.min(variant.stock, existing.quantity + Number(quantity));
      existing.is_selected = true;
    } else {
      db.cart_items.push({
        id: `ci-${crypto.randomUUID().slice(0, 8)}`,
        user_id: req.authUser!.id,
        product_id,
        variant_id,
        quantity: Math.min(variant.stock, Math.max(1, Number(quantity))),
        is_selected: true,
      });
    }
    res.json({ ok: true });
  });

  app.patch('/api/cart/:id', requireAuth, (req: AuthedRequest, res) => {
    const item = db.cart_items.find((c) => c.id === req.params.id && c.user_id === req.authUser!.id);
    if (!item) {
      res.status(404).json({ error: 'Item keranjang tidak ditemukan' });
      return;
    }
    if (typeof req.body?.quantity === 'number') {
      const variant = db.product_variants.find((v) => v.id === item.variant_id);
      item.quantity = Math.max(1, Math.min(variant?.stock ?? 99, req.body.quantity));
    }
    if (typeof req.body?.is_selected === 'boolean') item.is_selected = req.body.is_selected;
    res.json({ ok: true });
  });

  app.delete('/api/cart/:id', requireAuth, (req: AuthedRequest, res) => {
    const idx = db.cart_items.findIndex((c) => c.id === req.params.id && c.user_id === req.authUser!.id);
    if (idx !== -1) db.cart_items.splice(idx, 1);
    res.json({ ok: true });
  });

  app.get('/api/wishlist', requireAuth, (req: AuthedRequest, res) => {
    const productIds = db.wishlists.filter((w) => w.user_id === req.authUser!.id).map((w) => w.product_id);
    res.json({ products: db.products.filter((p) => productIds.includes(p.id)).map(hydrateProduct), productIds });
  });

  app.post('/api/wishlist/toggle', requireAuth, (req: AuthedRequest, res) => {
    const { product_id } = req.body ?? {};
    const idx = db.wishlists.findIndex((w) => w.user_id === req.authUser!.id && w.product_id === product_id);
    if (idx !== -1) {
      db.wishlists.splice(idx, 1);
      res.json({ wishlisted: false });
    } else {
      db.wishlists.push({ id: `wl-${crypto.randomUUID().slice(0, 8)}`, user_id: req.authUser!.id, product_id, created_at: nowIso() });
      res.json({ wishlisted: true });
    }
  });

  app.get('/api/orders', requireAuth, (req: AuthedRequest, res) => {
    const orders = db.orders
      .filter((o) => o.user_id === req.authUser!.id)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map(hydrateOrder);
    res.json({ orders });
  });

  app.get('/api/orders/:id', requireAuth, (req: AuthedRequest, res) => {
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order || (order.user_id !== req.authUser!.id && !['admin', 'staff'].includes(req.authUser!.role))) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan' });
      return;
    }
    res.json({ order: hydrateOrder(order) });
  });

  app.post('/api/orders', requireAuth, (req: AuthedRequest, res) => {
    const { items = [], shipping_address, courier, voucher_code, payment_method = 'midtrans_va', customer_notes } = req.body ?? {};
    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Pilih minimal 1 produk untuk checkout' });
      return;
    }
    let subtotal = 0;
    let totalWeight = 0;
    const resolvedItems = [];
    for (const item of items) {
      const qty = Math.max(1, Math.floor(Number(item.quantity)));
      const variant = db.product_variants.find((v) => v.id === item.variant_id);
      const product = variant ? db.products.find((p) => p.id === variant.product_id) : null;
      if (!variant || !product || !product.is_active) {
        res.status(400).json({ error: 'Produk tidak tersedia' });
        return;
      }
      if (variant.stock < qty) {
        res.status(409).json({ error: `Stok ${product.name} (${variant.name}) tidak mencukupi` });
        return;
      }
      const img = db.product_images.find((i) => i.product_id === product.id && i.is_primary) ?? db.product_images.find((i) => i.product_id === product.id);
      subtotal += variant.price * qty;
      totalWeight += product.weight_grams * qty;
      resolvedItems.push({
        product_id: product.id,
        variant_id: variant.id,
        product_name: product.name,
        variant_name: variant.name,
        sku: variant.sku,
        unit_price: variant.price,
        quantity: qty,
        subtotal: variant.price * qty,
        weight_grams: product.weight_grams,
        image_url: img?.url ?? null,
      });
    }

    let discount = 0;
    const code = voucher_code ? String(voucher_code).trim().toUpperCase() : null;
    if (code) {
      const voucher = db.vouchers.find((v) => v.code === code && v.is_active && v.used_count < v.quota);
      if (voucher && subtotal >= voucher.min_purchase) {
        discount = voucher.discount_type === 'percentage' ? Math.round((subtotal * voucher.discount_value) / 100) : voucher.discount_value;
        if (voucher.max_discount) discount = Math.min(discount, voucher.max_discount);
        voucher.used_count += 1;
      }
    }

    const taxable = Math.max(0, subtotal - discount);
    const taxAmount = Math.round((taxable * db.store_settings.tax_rate) / 100);
    const shippingCost = Number(courier?.cost ?? 0);
    const totalAmount = taxable + taxAmount + shippingCost;
    const orderId = `ord-${crypto.randomUUID().slice(0, 8)}`;
    const orderNumber = `LK-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;

    const order = {
      id: orderId,
      order_number: orderNumber,
      user_id: req.authUser!.id,
      status: 'pending_payment' as const,
      subtotal,
      shipping_cost: shippingCost,
      discount_amount: discount,
      tax_amount: taxAmount,
      total_amount: totalAmount,
      voucher_code: code,
      shipping_address,
      customer_notes: customer_notes || null,
      internal_notes: null,
      paid_at: null,
      shipped_at: null,
      completed_at: null,
      cancelled_at: null,
      cancel_reason: null,
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    db.orders.unshift(order);

    for (const ri of resolvedItems) {
      db.order_items.push({ id: `oi-${crypto.randomUUID().slice(0, 8)}`, order_id: orderId, ...ri });
    }

    db.payments.push({
      id: `pay-${crypto.randomUUID().slice(0, 8)}`,
      order_id: orderId,
      payment_method,
      provider: payment_method.startsWith('xendit') ? 'xendit' : payment_method === 'manual_transfer' ? 'manual' : 'midtrans',
      status: 'pending',
      amount: totalAmount,
      external_id: orderNumber,
      payment_url: null,
      va_number: payment_method.includes('va') ? `8801${Math.floor(1000000000 + Math.random() * 8999999999)}` : null,
      qris_payload: payment_method.includes('qris') ? `00020101021226580016ID.CO.LOKAKARYA.WWW0215${orderNumber}` : null,
      proof_url: null,
      bank_name: null,
      account_name: null,
      verified_at: null,
      paid_at: null,
      created_at: nowIso(),
    });

    db.shipments.push({
      id: `shp-${crypto.randomUUID().slice(0, 8)}`,
      order_id: orderId,
      courier_code: courier?.code || 'jne',
      courier_name: courier?.name || 'JNE Express',
      service_name: courier?.service || 'REG',
      tracking_number: null,
      shipping_cost: shippingCost,
      weight_grams: totalWeight,
      estimated_days: courier?.etd || '2-3 hari',
      status: 'pending',
      tracking_history: [],
      shipped_at: null,
      delivered_at: null,
    });

    // Clear checked out variants from cart
    const checkedOutVariantIds = new Set(resolvedItems.map((i) => i.variant_id));
    db.cart_items = db.cart_items.filter((c) => !(c.user_id === req.authUser!.id && checkedOutVariantIds.has(c.variant_id)));

    const notif = {
      id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
      user_id: req.authUser!.id,
      title: `Pesanan ${orderNumber} Dibuat`,
      message: 'Selesaikan pembayaran agar pesanan segera kami proses.',
      type: 'order',
      link: `/pesanan/${orderId}`,
      is_read: false,
      created_at: nowIso(),
    };
    db.notifications.unshift(notif);

    const hydrated = hydrateOrder(order);
    broadcastRealtime('order_created', hydrated);
    broadcastRealtime('notification_created', notif);
    res.status(201).json({ order: hydrated });
  });

  app.post('/api/orders/:id/pay-sandbox', requireAuth, (req: AuthedRequest, res) => {
    const order = db.orders.find((o) => o.id === req.params.id && o.user_id === req.authUser!.id);
    if (!order) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan' });
      return;
    }
    const payment = db.payments.find((p) => p.order_id === order.id);
    if (!payment || payment.status === 'paid') {
      res.json({ order: hydrateOrder(order) });
      return;
    }
    payment.status = 'paid';
    payment.paid_at = nowIso();
    order.status = 'processing';
    order.paid_at = nowIso();
    order.updated_at = nowIso();

    // Deduct stock & log stock_movements
    for (const item of db.order_items.filter((i) => i.order_id === order.id)) {
      const variant = db.product_variants.find((v) => v.id === item.variant_id);
      const product = db.products.find((p) => p.id === item.product_id);
      if (variant) {
        const before = variant.stock;
        variant.stock = Math.max(0, variant.stock - item.quantity);
        if (product) product.sold_count += item.quantity;
        db.stock_movements.unshift({
          id: `sm-${crypto.randomUUID().slice(0, 8)}`,
          product_id: variant.product_id,
          variant_id: variant.id,
          movement_type: 'out',
          quantity_change: -item.quantity,
          stock_before: before,
          stock_after: variant.stock,
          reference_type: 'order',
          reference_id: order.id,
          note: `Pembayaran gateway ${order.order_number}`,
          created_by: req.authUser!.id,
          created_at: nowIso(),
        });
        broadcastRealtime('stock_updated', { variant_id: variant.id, stock: variant.stock });
      }
    }

    const notif = {
      id: `ntf-${crypto.randomUUID().slice(0, 8)}`,
      user_id: order.user_id,
      title: `Pembayaran ${order.order_number} Berhasil`,
      message: 'Pesanan Anda sedang disiapkan oleh tim LokaKarya.',
      type: 'payment',
      link: `/pesanan/${order.id}`,
      is_read: false,
      created_at: nowIso(),
    };
    db.notifications.unshift(notif);

    const hydrated = hydrateOrder(order);
    broadcastRealtime('order_updated', hydrated);
    broadcastRealtime('notification_created', notif);
    res.json({ order: hydrated });
  });

  app.post('/api/orders/:id/upload-proof', requireAuth, (req: AuthedRequest, res) => {
    const order = db.orders.find((o) => o.id === req.params.id && o.user_id === req.authUser!.id);
    if (!order) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan' });
      return;
    }
    const payment = db.payments.find((p) => p.order_id === order.id);
    if (payment) {
      payment.proof_url = String(req.body?.proof_url || '');
      payment.bank_name = String(req.body?.bank_name || 'BCA');
      payment.account_name = String(req.body?.account_name || req.authUser!.full_name);
    }
    order.status = 'waiting_verification';
    order.updated_at = nowIso();
    const hydrated = hydrateOrder(order);
    broadcastRealtime('order_updated', hydrated);
    res.json({ order: hydrated });
  });

  app.post('/api/orders/:id/cancel', requireAuth, (req: AuthedRequest, res) => {
    const order = db.orders.find((o) => o.id === req.params.id && o.user_id === req.authUser!.id);
    if (!order || !['pending_payment', 'waiting_verification'].includes(order.status)) {
      res.status(400).json({ error: 'Pesanan tidak dapat dibatalkan pada status saat ini' });
      return;
    }
    order.status = 'cancelled';
    order.cancelled_at = nowIso();
    order.cancel_reason = String(req.body?.reason || 'Dibatalkan oleh pembeli');
    order.updated_at = nowIso();
    const hydrated = hydrateOrder(order);
    broadcastRealtime('order_updated', hydrated);
    res.json({ order: hydrated });
  });

  app.post('/api/orders/:id/confirm-received', requireAuth, (req: AuthedRequest, res) => {
    const order = db.orders.find((o) => o.id === req.params.id && o.user_id === req.authUser!.id);
    if (!order || !['shipped', 'delivered'].includes(order.status)) {
      res.status(400).json({ error: 'Pesanan belum berstatus dikirim' });
      return;
    }
    order.status = 'completed';
    order.completed_at = nowIso();
    order.updated_at = nowIso();
    const shp = db.shipments.find((s) => s.order_id === order.id);
    if (shp) {
      shp.status = 'delivered';
      shp.delivered_at = nowIso();
    }
    const hydrated = hydrateOrder(order);
    broadcastRealtime('order_updated', hydrated);
    res.json({ order: hydrated });
  });

  app.post('/api/returns', requireAuth, (req: AuthedRequest, res) => {
    const { order_id, reason, description, photo_urls = [] } = req.body ?? {};
    const order = db.orders.find((o) => o.id === order_id && o.user_id === req.authUser!.id);
    if (!order) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan' });
      return;
    }
    const ret = {
      id: `ret-${crypto.randomUUID().slice(0, 8)}`,
      order_id,
      user_id: req.authUser!.id,
      reason: String(reason || 'Produk rusak/tidak sesuai'),
      description: String(description || ''),
      photo_urls: Array.isArray(photo_urls) ? photo_urls : [],
      refund_amount: order.total_amount,
      status: 'pending' as const,
      admin_note: null,
      processed_at: null,
      created_at: nowIso(),
    };
    db.returns.unshift(ret);
    res.status(201).json({ return_request: ret });
  });

  app.post('/api/reviews', requireAuth, (req: AuthedRequest, res) => {
    const { product_id, order_id, rating, comment, photo_urls = [] } = req.body ?? {};
    const r = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      product_id,
      order_id: order_id || null,
      user_id: req.authUser!.id,
      rating: Math.max(1, Math.min(5, Number(rating || 5))),
      comment: String(comment || ''),
      photo_urls: Array.isArray(photo_urls) ? photo_urls : [],
      admin_reply: null,
      admin_replied_at: null,
      is_approved: true,
      created_at: nowIso(),
    };
    db.reviews.unshift(r);
    const product = db.products.find((p) => p.id === product_id);
    if (product) {
      const prodReviews = db.reviews.filter((x) => x.product_id === product_id && x.is_approved);
      product.review_count = prodReviews.length;
      product.rating_avg = Number((prodReviews.reduce((s, x) => s + x.rating, 0) / prodReviews.length).toFixed(2));
    }
    res.status(201).json({ review: r });
  });

  app.get('/api/notifications', requireAuth, (req: AuthedRequest, res) => {
    const list = db.notifications.filter((n) => n.user_id === req.authUser!.id);
    res.json({ notifications: list });
  });

  app.post('/api/notifications/read-all', requireAuth, (req: AuthedRequest, res) => {
    db.notifications.filter((n) => n.user_id === req.authUser!.id).forEach((n) => (n.is_read = true));
    res.json({ ok: true });
  });

  // ===========================================================================
  // ADMIN & STAFF ROUTES
  // ===========================================================================
  app.get('/api/admin/dashboard', requireStaff, (_req, res) => {
    const todayStr = new Date().toISOString().slice(0, 10);
    const monthStr = todayStr.slice(0, 7);
    const validOrders = db.orders.filter((o) => !['cancelled', 'refunded'].includes(o.status));
    const dailyRevenue = validOrders.filter((o) => o.created_at.startsWith(todayStr)).reduce((s, o) => s + o.total_amount, 0);
    const monthlyRevenue = validOrders.filter((o) => o.created_at.startsWith(monthStr)).reduce((s, o) => s + o.total_amount, 0);

    // 14-day sales chart
    const salesChart = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400_000).toISOString().slice(0, 10);
      const dayOrders = validOrders.filter((o) => o.created_at.startsWith(d));
      const basePattern = [640000, 1290000, 850000, 2150000, 1780000, 960000, 2450000, 1520000, 1890000, 1120000, 2680000, 1940000, 1539150, 0];
      const rev = dayOrders.reduce((s, o) => s + o.total_amount, 0) || basePattern[13 - i] || 0;
      salesChart.push({
        day: d,
        revenue: rev,
        order_count: dayOrders.length || (rev > 0 ? Math.max(1, Math.round(rev / 750000)) : 0),
      });
    }

    const lowStockItems = db.product_variants
      .map((v) => {
        const p = db.products.find((pr) => pr.id === v.product_id);
        return p && v.stock <= p.min_stock_alert
          ? { variant_id: v.id, product_id: p.id, product_name: p.name, variant_name: v.name, sku: v.sku, stock: v.stock, min_stock_alert: p.min_stock_alert }
          : null;
      })
      .filter(Boolean);

    res.json({
      daily_revenue: dailyRevenue,
      monthly_revenue: monthlyRevenue,
      pending_payment_count: db.orders.filter((o) => o.status === 'pending_payment').length,
      waiting_verification_count: db.orders.filter((o) => o.status === 'waiting_verification').length,
      processing_count: db.orders.filter((o) => o.status === 'processing').length,
      shipped_count: db.orders.filter((o) => o.status === 'shipped').length,
      completed_count: db.orders.filter((o) => ['delivered', 'completed'].includes(o.status)).length,
      cancelled_count: db.orders.filter((o) => o.status === 'cancelled').length,
      new_customers_30d: db.users.filter((u) => u.role === 'customer').length,
      low_stock_variants_count: lowStockItems.length,
      sales_chart: salesChart,
      best_selling: [...db.products]
        .sort((a, b) => b.sold_count - a.sold_count)
        .slice(0, 5)
        .map((p) => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          sold_count: p.sold_count,
          base_price: p.base_price,
          discount_price: p.discount_price,
          total_stock: db.product_variants.filter((v) => v.product_id === p.id).reduce((s, v) => s + v.stock, 0),
          primary_image: db.product_images.find((i) => i.product_id === p.id)?.url ?? null,
          category_name: db.categories.find((c) => c.id === p.category_id)?.name ?? null,
        })),
      recent_orders: db.orders.slice(0, 8).map(hydrateOrder),
      low_stock_items: lowStockItems,
    });
  });

  // Admin Products CRUD
  app.get('/api/admin/products', requireStaff, (_req, res) => {
    res.json({ products: db.products.map(hydrateProduct) });
  });

  app.post('/api/admin/products', requireStaff, (req: AuthedRequest, res) => {
    const body = req.body ?? {};
    const productId = `prod-${crypto.randomUUID().slice(0, 8)}`;
    const product = {
      id: productId,
      category_id: body.category_id || db.categories[0]?.id || null,
      brand_id: body.brand_id || db.brands[0]?.id || null,
      name: String(body.name || 'Produk Baru'),
      slug: String(body.slug || `produk-${Date.now()}`),
      short_description: body.short_description || null,
      description: String(body.description || ''),
      base_price: Number(body.base_price || 0),
      discount_price: body.discount_price ? Number(body.discount_price) : null,
      weight_grams: Number(body.weight_grams || 500),
      is_active: body.is_active ?? true,
      is_featured: Boolean(body.is_featured),
      is_flash_sale: Boolean(body.is_flash_sale),
      flash_sale_end: body.is_flash_sale ? daysAheadIso(3) : null,
      rating_avg: 0,
      review_count: 0,
      sold_count: 0,
      min_stock_alert: Number(body.min_stock_alert || 5),
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    db.products.unshift(product);

    const variants = Array.isArray(body.variants) && body.variants.length > 0
      ? body.variants
      : [{ sku: `LK-${Date.now().toString().slice(-5)}`, name: 'Standard', size: 'Standard', color: 'Natural', price: product.discount_price ?? product.base_price, stock: Number(body.initial_stock ?? 10) }];

    for (const v of variants) {
      db.product_variants.push({
        id: `var-${crypto.randomUUID().slice(0, 8)}`,
        product_id: productId,
        sku: String(v.sku),
        name: String(v.name),
        size: v.size || null,
        color: v.color || null,
        price: Number(v.price ?? product.base_price),
        stock: Number(v.stock ?? 0),
        is_active: true,
        created_at: nowIso(),
        updated_at: nowIso(),
      });
    }

    const images = Array.isArray(body.image_urls) ? body.image_urls : [];
    images.forEach((url: string, idx: number) => {
      db.product_images.push({
        id: `img-${crypto.randomUUID().slice(0, 8)}`,
        product_id: productId,
        url,
        alt_text: product.name,
        sort_order: idx,
        is_primary: idx === 0,
        created_at: nowIso(),
      });
    });

    recordAudit(req.authUser!, 'CREATE_PRODUCT', 'products', productId, { name: product.name });
    res.status(201).json({ product: hydrateProduct(product) });
  });

  app.patch('/api/admin/products/:id', requireStaff, (req: AuthedRequest, res) => {
    const product = db.products.find((p) => p.id === req.params.id);
    if (!product) {
      res.status(404).json({ error: 'Produk tidak ditemukan' });
      return;
    }
    const { variants, image_urls, ...fields } = req.body ?? {};
    Object.assign(product, fields, { updated_at: nowIso() });
    if (Array.isArray(variants)) {
      db.product_variants = db.product_variants.filter((v) => v.product_id !== product.id);
      for (const v of variants) {
        db.product_variants.push({
          id: v.id || `var-${crypto.randomUUID().slice(0, 8)}`,
          product_id: product.id,
          sku: String(v.sku),
          name: String(v.name),
          size: v.size || null,
          color: v.color || null,
          price: Number(v.price ?? product.base_price),
          stock: Number(v.stock ?? 0),
          is_active: v.is_active ?? true,
          created_at: nowIso(),
          updated_at: nowIso(),
        });
      }
    }
    if (Array.isArray(image_urls)) {
      db.product_images = db.product_images.filter((i) => i.product_id !== product.id);
      image_urls.forEach((url: string, idx: number) => {
        db.product_images.push({
          id: `img-${crypto.randomUUID().slice(0, 8)}`,
          product_id: product.id,
          url,
          alt_text: product.name,
          sort_order: idx,
          is_primary: idx === 0,
          created_at: nowIso(),
        });
      });
    }
    recordAudit(req.authUser!, 'UPDATE_PRODUCT', 'products', product.id, { name: product.name });
    res.json({ product: hydrateProduct(product) });
  });

  app.delete('/api/admin/products/:id', requireStaff, (req: AuthedRequest, res) => {
    const idx = db.products.findIndex((p) => p.id === req.params.id);
    if (idx !== -1) {
      const [removed] = db.products.splice(idx, 1);
      recordAudit(req.authUser!, 'DELETE_PRODUCT', 'products', req.params.id, { name: removed.name });
    }
    res.json({ ok: true });
  });

  // Categories & Brands
  app.post('/api/admin/categories', requireStaff, (req: AuthedRequest, res) => {
    const cat = { id: `cat-${crypto.randomUUID().slice(0, 8)}`, ...req.body, created_at: nowIso(), updated_at: nowIso() };
    db.categories.push(cat);
    recordAudit(req.authUser!, 'CREATE_CATEGORY', 'categories', cat.id, cat);
    res.status(201).json({ category: cat });
  });
  app.patch('/api/admin/categories/:id', requireStaff, (req, res) => {
    const cat = db.categories.find((c) => c.id === req.params.id);
    if (cat) Object.assign(cat, req.body, { updated_at: nowIso() });
    res.json({ category: cat });
  });
  app.delete('/api/admin/categories/:id', requireStaff, (req, res) => {
    db.categories = db.categories.filter((c) => c.id !== req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/admin/brands', requireStaff, (req: AuthedRequest, res) => {
    const brand = { id: `brd-${crypto.randomUUID().slice(0, 8)}`, ...req.body, created_at: nowIso(), updated_at: nowIso() };
    db.brands.push(brand);
    recordAudit(req.authUser!, 'CREATE_BRAND', 'brands', brand.id, brand);
    res.status(201).json({ brand });
  });
  app.patch('/api/admin/brands/:id', requireStaff, (req, res) => {
    const brand = db.brands.find((b) => b.id === req.params.id);
    if (brand) Object.assign(brand, req.body, { updated_at: nowIso() });
    res.json({ brand });
  });
  app.delete('/api/admin/brands/:id', requireStaff, (req, res) => {
    db.brands = db.brands.filter((b) => b.id !== req.params.id);
    res.json({ ok: true });
  });

  // Admin Orders
  app.get('/api/admin/orders', requireStaff, (_req, res) => {
    res.json({ orders: db.orders.map(hydrateOrder) });
  });

  app.patch('/api/admin/orders/:id', requireStaff, (req: AuthedRequest, res) => {
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan' });
      return;
    }
    const { status, tracking_number, internal_notes, verify_payment } = req.body ?? {};
    if (typeof internal_notes === 'string') order.internal_notes = internal_notes;

    if (verify_payment) {
      const payment = db.payments.find((p) => p.order_id === order.id);
      if (payment && payment.status !== 'paid') {
        payment.status = 'paid';
        payment.paid_at = nowIso();
        payment.verified_at = nowIso();
        order.status = 'processing';
        order.paid_at = nowIso();
        for (const item of db.order_items.filter((i) => i.order_id === order.id)) {
          const v = db.product_variants.find((x) => x.id === item.variant_id);
          if (v) {
            const before = v.stock;
            v.stock = Math.max(0, v.stock - item.quantity);
            db.stock_movements.unshift({
              id: `sm-${crypto.randomUUID().slice(0, 8)}`,
              product_id: v.product_id,
              variant_id: v.id,
              movement_type: 'out',
              quantity_change: -item.quantity,
              stock_before: before,
              stock_after: v.stock,
              reference_type: 'order',
              reference_id: order.id,
              note: `Verifikasi pembayaran manual ${order.order_number}`,
              created_by: req.authUser!.id,
              created_at: nowIso(),
            });
          }
        }
      }
    }

    if (status) {
      order.status = status;
      if (status === 'shipped') order.shipped_at = nowIso();
      if (status === 'completed') order.completed_at = nowIso();
    }

    if (typeof tracking_number === 'string' && tracking_number.trim()) {
      const shp = db.shipments.find((s) => s.order_id === order.id);
      if (shp) {
        shp.tracking_number = tracking_number.trim();
        shp.status = 'in_transit';
        shp.shipped_at = nowIso();
        shp.tracking_history.unshift({
          timestamp: nowIso(),
          status: 'IN_TRANSIT',
          location: 'Jakarta Selatan',
          description: `Diserahkan ke kurir ${shp.courier_name} dengan resi ${tracking_number.trim()}.`,
        });
      }
      if (order.status === 'processing') {
        order.status = 'shipped';
        order.shipped_at = nowIso();
      }
    }

    order.updated_at = nowIso();
    const hydrated = hydrateOrder(order);
    recordAudit(req.authUser!, 'UPDATE_ORDER', 'orders', order.id, { status: order.status, tracking_number });
    broadcastRealtime('order_updated', hydrated);
    res.json({ order: hydrated });
  });

  // Returns
  app.get('/api/admin/returns', requireStaff, (_req, res) => {
    const returns = db.returns.map((r) => {
      const order = db.orders.find((o) => o.id === r.order_id);
      const user = db.users.find((u) => u.id === r.user_id);
      return {
        ...r,
        order: order ? { order_number: order.order_number, total_amount: order.total_amount } : null,
        user: user ? { full_name: user.full_name, email: user.email } : null,
      };
    });
    res.json({ returns });
  });

  app.patch('/api/admin/returns/:id', requireStaff, (req: AuthedRequest, res) => {
    const ret = db.returns.find((r) => r.id === req.params.id);
    if (!ret) {
      res.status(404).json({ error: 'Pengajuan retur tidak ditemukan' });
      return;
    }
    ret.status = req.body.status;
    ret.admin_note = req.body.admin_note ?? ret.admin_note;
    ret.processed_at = nowIso();
    if (ret.status === 'refunded') {
      const order = db.orders.find((o) => o.id === ret.order_id);
      if (order) order.status = 'refunded';
    }
    recordAudit(req.authUser!, 'PROCESS_RETURN', 'returns', ret.id, { status: ret.status });
    res.json({ return_request: ret });
  });

  // Customers & Staff
  app.get('/api/admin/customers', requireStaff, (_req, res) => {
    const customers = db.users
      .filter((u) => u.role === 'customer')
      .map((u) => {
        const userOrders = db.orders.filter((o) => o.user_id === u.id && o.status !== 'cancelled');
        return {
          ...sanitizeUser(u),
          orders_count: userOrders.length,
          total_spent: userOrders.reduce((s, o) => s + o.total_amount, 0),
        };
      });
    res.json({ customers });
  });

  app.patch('/api/admin/customers/:id/block', requireStaff, (req: AuthedRequest, res) => {
    const u = db.users.find((x) => x.id === req.params.id && x.role === 'customer');
    if (u) {
      u.is_blocked = Boolean(req.body.is_blocked);
      recordAudit(req.authUser!, u.is_blocked ? 'BLOCK_CUSTOMER' : 'UNBLOCK_CUSTOMER', 'profiles', u.id);
    }
    res.json({ ok: true });
  });

  app.get('/api/admin/staff', requireAdmin, (_req, res) => {
    res.json({
      staff: db.users.filter((u) => ['admin', 'staff'].includes(u.role)).map(sanitizeUser),
      role_permissions: db.store_settings.staff_permissions,
    });
  });

  app.post('/api/admin/staff', requireAdmin, (req: AuthedRequest, res) => {
    const { full_name, email, password, role = 'staff', permissions } = req.body ?? {};
    if (!email || !password) {
      res.status(400).json({ error: 'Email dan kata sandi staf wajib diisi' });
      return;
    }
    const staffUser: UserAccount = {
      id: `stf-${crypto.randomUUID().slice(0, 8)}`,
      full_name: String(full_name || 'Staf Baru'),
      email: String(email).toLowerCase(),
      phone: null,
      avatar_url: null,
      role: role === 'admin' ? 'admin' : 'staff',
      is_blocked: false,
      permissions: permissions || db.store_settings.staff_permissions.staff,
      passwordHash: hashPassword(String(password)),
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    db.users.push(staffUser);
    recordAudit(req.authUser!, 'CREATE_STAFF', 'profiles', staffUser.id, { email: staffUser.email, role: staffUser.role });
    res.status(201).json({ staff: sanitizeUser(staffUser) });
  });

  app.patch('/api/admin/staff/:id', requireAdmin, (req: AuthedRequest, res) => {
    const u = db.users.find((x) => x.id === req.params.id);
    if (u) {
      if (req.body.role) u.role = req.body.role;
      if (req.body.permissions) u.permissions = req.body.permissions;
      if (typeof req.body.is_blocked === 'boolean') u.is_blocked = req.body.is_blocked;
      recordAudit(req.authUser!, 'UPDATE_STAFF_ROLE', 'profiles', u.id, { role: u.role });
    }
    res.json({ ok: true });
  });

  // Promos (Vouchers & Banners)
  app.get('/api/admin/promos', requireStaff, (_req, res) => {
    res.json({ vouchers: db.vouchers, banners: db.banners });
  });

  app.post('/api/admin/vouchers', requireStaff, (req: AuthedRequest, res) => {
    const v = {
      id: `vch-${crypto.randomUUID().slice(0, 8)}`,
      ...req.body,
      code: String(req.body.code).toUpperCase(),
      used_count: 0,
      starts_at: req.body.starts_at || nowIso(),
      ends_at: req.body.ends_at || daysAheadIso(30),
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    db.vouchers.unshift(v);
    recordAudit(req.authUser!, 'CREATE_VOUCHER', 'vouchers', v.id, { code: v.code });
    res.status(201).json({ voucher: v });
  });

  app.delete('/api/admin/vouchers/:id', requireStaff, (req, res) => {
    db.vouchers = db.vouchers.filter((v) => v.id !== req.params.id);
    res.json({ ok: true });
  });

  app.post('/api/admin/banners', requireStaff, (req: AuthedRequest, res) => {
    const b = { id: `ban-${crypto.randomUUID().slice(0, 8)}`, ...req.body, created_at: nowIso(), updated_at: nowIso() };
    db.banners.unshift(b);
    recordAudit(req.authUser!, 'CREATE_BANNER', 'banners', b.id, { title: b.title });
    res.status(201).json({ banner: b });
  });

  app.delete('/api/admin/banners/:id', requireStaff, (req, res) => {
    db.banners = db.banners.filter((b) => b.id !== req.params.id);
    res.json({ ok: true });
  });

  // Inventory
  app.get('/api/admin/inventory', requireStaff, (_req, res) => {
    const variants = db.product_variants.map((v) => {
      const p = db.products.find((pr) => pr.id === v.product_id);
      return { ...v, product_name: p?.name ?? '-', min_stock_alert: p?.min_stock_alert ?? 5 };
    });
    const movements = db.stock_movements.map((m) => {
      const p = db.products.find((pr) => pr.id === m.product_id);
      const v = db.product_variants.find((vr) => vr.id === m.variant_id);
      return { ...m, product_name: p?.name ?? '-', variant_name: v?.name ?? '-', sku: v?.sku ?? '-' };
    });
    res.json({ variants, movements });
  });

  app.post('/api/admin/inventory/adjust', requireStaff, (req: AuthedRequest, res) => {
    const { variant_id, movement_type, quantity_change, note } = req.body ?? {};
    const v = db.product_variants.find((x) => x.id === variant_id);
    if (!v) {
      res.status(404).json({ error: 'Varian tidak ditemukan' });
      return;
    }
    const delta = Number(quantity_change || 0);
    const before = v.stock;
    v.stock = Math.max(0, before + delta);
    const mv = {
      id: `sm-${crypto.randomUUID().slice(0, 8)}`,
      product_id: v.product_id,
      variant_id: v.id,
      movement_type: movement_type || (delta >= 0 ? 'in' : 'adjustment'),
      quantity_change: delta,
      stock_before: before,
      stock_after: v.stock,
      reference_type: 'manual_adjustment',
      reference_id: null,
      note: String(note || 'Penyesuaian stok manual'),
      created_by: req.authUser!.id,
      created_at: nowIso(),
    };
    db.stock_movements.unshift(mv);
    recordAudit(req.authUser!, 'ADJUST_STOCK', 'product_variants', v.id, { delta, stock_after: v.stock });
    broadcastRealtime('stock_updated', { variant_id: v.id, stock: v.stock });
    res.json({ variant: v, movement: mv });
  });

  // Reviews Moderation
  app.get('/api/admin/reviews', requireStaff, (_req, res) => {
    const reviews = db.reviews.map((r) => {
      const u = db.users.find((x) => x.id === r.user_id);
      const p = db.products.find((x) => x.id === r.product_id);
      return {
        ...r,
        user: u ? { full_name: u.full_name, avatar_url: u.avatar_url } : { full_name: 'Pembeli', avatar_url: null },
        product: p ? { name: p.name, slug: p.slug } : null,
      };
    });
    res.json({ reviews });
  });

  app.patch('/api/admin/reviews/:id', requireStaff, (req: AuthedRequest, res) => {
    const r = db.reviews.find((x) => x.id === req.params.id);
    if (r) {
      if (typeof req.body.is_approved === 'boolean') r.is_approved = req.body.is_approved;
      if (typeof req.body.admin_reply === 'string') {
        r.admin_reply = req.body.admin_reply;
        r.admin_replied_at = nowIso();
      }
      recordAudit(req.authUser!, 'MODERATE_REVIEW', 'reviews', r.id, req.body);
    }
    res.json({ review: r });
  });

  // Store Settings & Audit Logs
  app.get('/api/admin/settings', requireAdmin, (_req, res) => {
    res.json({ settings: db.store_settings });
  });

  app.patch('/api/admin/settings', requireAdmin, (req: AuthedRequest, res) => {
    Object.assign(db.store_settings, req.body, { updated_at: nowIso() });
    recordAudit(req.authUser!, 'UPDATE_STORE_SETTINGS', 'store_settings', '1', req.body);
    res.json({ settings: db.store_settings });
  });

  app.get('/api/admin/audit-logs', requireAdmin, (_req, res) => {
    res.json({ logs: db.audit_logs });
  });

  // ===========================================================================
  // VITE MIDDLEWARE (DEV) OR STATIC ASSETS (PROD)
  // ===========================================================================
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
    app.get('*', async (req, res, next) => {
      try {
        const htmlPath = path.resolve(__dirname, 'index.html');
        let html = fs.readFileSync(htmlPath, 'utf-8');
        html = await vite.transformIndexHtml(req.originalUrl, html);
        res.status(200).set({ 'Content-Type': 'text/html' }).end(html);
      } catch (e) {
        next(e);
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LokaKarya full-stack server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
