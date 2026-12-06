import type {
  Database,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ReturnStatus,
  ShipmentStatus,
  UserRole,
} from './database';

export type {
  Database,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  ReturnStatus,
  ShipmentStatus,
  UserRole,
};

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Address = Database['public']['Tables']['addresses']['Row'];
export type Category = Database['public']['Tables']['categories']['Row'];
export type Brand = Database['public']['Tables']['brands']['Row'];
export type Product = Database['public']['Tables']['products']['Row'];
export type ProductVariant = Database['public']['Tables']['product_variants']['Row'];
export type ProductImage = Database['public']['Tables']['product_images']['Row'];
export type Voucher = Database['public']['Tables']['vouchers']['Row'];
export type Banner = Database['public']['Tables']['banners']['Row'];
export type NotificationItem = Database['public']['Tables']['notifications']['Row'];
export type StockMovement = Database['public']['Tables']['stock_movements']['Row'];
export type StoreSettings = Database['public']['Tables']['store_settings']['Row'];
export type AuditLog = Database['public']['Tables']['audit_logs']['Row'];

export interface ProductWithRelations extends Product {
  category?: Category | null;
  brand?: Brand | null;
  variants: ProductVariant[];
  images: ProductImage[];
}

export interface CartItemDetailed {
  id: string;
  cart_id: string;
  product_id: string;
  variant_id: string;
  quantity: number;
  is_selected: boolean;
  product: Product;
  variant: ProductVariant;
  image_url: string | null;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string | null;
  variant_id: string | null;
  product_name: string;
  variant_name: string;
  sku: string;
  unit_price: number;
  quantity: number;
  subtotal: number;
  weight_grams: number;
  image_url: string | null;
}

export interface PaymentRecord {
  id: string;
  order_id: string;
  payment_method: PaymentMethod;
  provider: string;
  status: PaymentStatus;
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
}

export interface TrackingStep {
  timestamp: string;
  status: string;
  location: string;
  description: string;
}

export interface ShipmentRecord {
  id: string;
  order_id: string;
  courier_code: string;
  courier_name: string;
  service_name: string;
  tracking_number: string | null;
  shipping_cost: number;
  weight_grams: number;
  estimated_days: string | null;
  status: ShipmentStatus;
  tracking_history: TrackingStep[];
  shipped_at: string | null;
  delivered_at: string | null;
}

export interface OrderDetailed {
  id: string;
  order_number: string;
  user_id: string;
  status: OrderStatus;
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
  customer?: Pick<Profile, 'id' | 'full_name' | 'email' | 'phone'> | null;
  items: OrderItem[];
  payment?: PaymentRecord | null;
  shipment?: ShipmentRecord | null;
}

export interface ReviewWithUser {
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
  user?: { full_name: string; avatar_url: string | null } | null;
  product?: { name: string; slug: string } | null;
}

export interface ReturnWithOrder {
  id: string;
  order_id: string;
  user_id: string;
  reason: string;
  description: string;
  photo_urls: string[];
  refund_amount: number;
  status: ReturnStatus;
  admin_note: string | null;
  processed_at: string | null;
  created_at: string;
  order?: { order_number: string; total_amount: number } | null;
  user?: { full_name: string; email: string } | null;
}

export interface ShippingRate {
  code: string;
  name: string;
  service: string;
  description: string;
  cost: number;
  etd: string;
  source: 'rajaongkir' | 'fallback_table';
}

export interface DashboardSummary {
  daily_revenue: number;
  monthly_revenue: number;
  pending_payment_count: number;
  waiting_verification_count: number;
  processing_count: number;
  shipped_count: number;
  completed_count: number;
  cancelled_count: number;
  new_customers_30d: number;
  low_stock_variants_count: number;
  sales_chart: Array<{ day: string; revenue: number; order_count: number }>;
  best_selling: Array<{
    id: string;
    name: string;
    slug: string;
    sold_count: number;
    base_price: number;
    discount_price: number | null;
    total_stock: number;
    primary_image: string | null;
    category_name: string | null;
  }>;
  recent_orders: OrderDetailed[];
  low_stock_items: Array<{
    variant_id: string;
    product_id: string;
    product_name: string;
    variant_name: string;
    sku: string;
    stock: number;
    min_stock_alert: number;
  }>;
}

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: 'Menunggu Pembayaran',
  waiting_verification: 'Menunggu Verifikasi',
  processing: 'Diproses',
  shipped: 'Dikirim',
  delivered: 'Tiba di Tujuan',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
  refunded: 'Dana Dikembalikan',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  midtrans_va: 'Virtual Account (Midtrans)',
  midtrans_qris: 'QRIS Instan (Midtrans)',
  midtrans_ewallet: 'GoPay / OVO / DANA',
  xendit_va: 'Virtual Account (Xendit)',
  xendit_qris: 'QRIS (Xendit)',
  manual_transfer: 'Transfer Bank Manual',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  pending: 'Belum Dibayar',
  paid: 'Lunas',
  failed: 'Gagal',
  expired: 'Kedaluwarsa',
  refunded: 'Dikembalikan',
};

export const RETURN_STATUS_LABELS: Record<ReturnStatus, string> = {
  pending: 'Menunggu Tinjauan',
  approved: 'Disetujui',
  rejected: 'Ditolak',
  refunded: 'Dana Dikembalikan',
};

export const ROLE_LABELS: Record<UserRole, string> = {
  customer: 'Pelanggan',
  staff: 'Staf Operasional',
  admin: 'Administrator',
};
