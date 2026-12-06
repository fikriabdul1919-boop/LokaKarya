export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type UserRole = 'customer' | 'staff' | 'admin';
export type OrderStatus =
  | 'pending_payment'
  | 'waiting_verification'
  | 'processing'
  | 'shipped'
  | 'delivered'
  | 'completed'
  | 'cancelled'
  | 'refunded';
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'expired' | 'refunded';
export type PaymentMethod =
  | 'midtrans_va'
  | 'midtrans_qris'
  | 'midtrans_ewallet'
  | 'xendit_va'
  | 'xendit_qris'
  | 'manual_transfer';
export type ShipmentStatus = 'pending' | 'packed' | 'in_transit' | 'delivered';
export type VoucherDiscountType = 'percentage' | 'fixed';
export type ReturnStatus = 'pending' | 'approved' | 'rejected' | 'refunded';
export type StockMovementType = 'in' | 'out' | 'adjustment' | 'return';

export interface Database {
  public: {
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      user_role: UserRole;
      order_status: OrderStatus;
      payment_status: PaymentStatus;
      payment_method: PaymentMethod;
      shipment_status: ShipmentStatus;
      voucher_discount_type: VoucherDiscountType;
      return_status: ReturnStatus;
      stock_movement_type: StockMovementType;
    };
    CompositeTypes: Record<string, never>;
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          email: string;
          phone: string | null;
          avatar_url: string | null;
          role: UserRole;
          is_blocked: boolean;
          permissions: Record<string, boolean>;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string;
          email: string;
          phone?: string | null;
          avatar_url?: string | null;
          role?: UserRole;
          is_blocked?: boolean;
          permissions?: Record<string, boolean>;
        };
        Update: {
          full_name?: string;
          phone?: string | null;
          avatar_url?: string | null;
          role?: UserRole;
          is_blocked?: boolean;
          permissions?: Record<string, boolean>;
        };
        Relationships: [];
      };
      addresses: {
        Row: {
          id: string;
          user_id: string;
          label: string;
          recipient_name: string;
          phone: string;
          province_id: string;
          province_name: string;
          city_id: string;
          city_name: string;
          district: string;
          postal_code: string;
          full_address: string;
          is_default: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['addresses']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
        };
        Update: Partial<Database['public']['Tables']['addresses']['Insert']>;
        Relationships: [];
      };
      categories: {
        Row: {
          id: string;
          name: string;
          slug: string;
          description: string | null;
          image_url: string | null;
          parent_id: string | null;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['categories']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
        };
        Update: Partial<Database['public']['Tables']['categories']['Insert']>;
        Relationships: [];
      };
      brands: {
        Row: {
          id: string;
          name: string;
          slug: string;
          logo_url: string | null;
          description: string | null;
          sort_order: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['brands']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
        };
        Update: Partial<Database['public']['Tables']['brands']['Insert']>;
        Relationships: [];
      };
      products: {
        Row: {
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
        };
        Insert: Omit<
          Database['public']['Tables']['products']['Row'],
          'id' | 'rating_avg' | 'review_count' | 'sold_count' | 'created_at' | 'updated_at'
        > & { id?: string };
        Update: Partial<Database['public']['Tables']['products']['Insert']>;
        Relationships: [];
      };
      product_variants: {
        Row: {
          id: string;
          product_id: string;
          sku: string;
          name: string;
          size: string | null;
          color: string | null;
          price: number;
          stock: number;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['product_variants']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
        };
        Update: Partial<Database['public']['Tables']['product_variants']['Insert']>;
        Relationships: [];
      };
      product_images: {
        Row: {
          id: string;
          product_id: string;
          url: string;
          alt_text: string | null;
          sort_order: number;
          is_primary: boolean;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['product_images']['Row'], 'id' | 'created_at'> & { id?: string };
        Update: Partial<Database['public']['Tables']['product_images']['Insert']>;
        Relationships: [];
      };
      carts: {
        Row: { id: string; user_id: string; created_at: string; updated_at: string };
        Insert: { id?: string; user_id: string };
        Update: { user_id?: string };
        Relationships: [];
      };
      cart_items: {
        Row: {
          id: string;
          cart_id: string;
          product_id: string;
          variant_id: string;
          quantity: number;
          is_selected: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['cart_items']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
        };
        Update: Partial<Database['public']['Tables']['cart_items']['Insert']>;
        Relationships: [];
      };
      wishlists: {
        Row: { id: string; user_id: string; product_id: string; created_at: string };
        Insert: { id?: string; user_id: string; product_id: string };
        Update: never;
        Relationships: [];
      };
      vouchers: {
        Row: {
          id: string;
          code: string;
          name: string;
          description: string | null;
          discount_type: VoucherDiscountType;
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
        };
        Insert: Omit<Database['public']['Tables']['vouchers']['Row'], 'id' | 'used_count' | 'created_at' | 'updated_at'> & {
          id?: string;
          used_count?: number;
        };
        Update: Partial<Database['public']['Tables']['vouchers']['Insert']>;
        Relationships: [];
      };
      orders: {
        Row: {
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
          shipping_address: Json;
          customer_notes: string | null;
          internal_notes: string | null;
          paid_at: string | null;
          shipped_at: string | null;
          completed_at: string | null;
          cancelled_at: string | null;
          cancel_reason: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['orders']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
        };
        Update: Partial<Database['public']['Tables']['orders']['Insert']>;
        Relationships: [];
      };
      order_items: {
        Row: {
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
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['order_items']['Row'], 'id' | 'created_at'> & { id?: string };
        Update: Partial<Database['public']['Tables']['order_items']['Insert']>;
        Relationships: [];
      };
      payments: {
        Row: {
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
          verified_by: string | null;
          verified_at: string | null;
          paid_at: string | null;
          raw_webhook: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['payments']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
        };
        Update: Partial<Database['public']['Tables']['payments']['Insert']>;
        Relationships: [];
      };
      shipments: {
        Row: {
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
          tracking_history: Json;
          shipped_at: string | null;
          delivered_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['shipments']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
        };
        Update: Partial<Database['public']['Tables']['shipments']['Insert']>;
        Relationships: [];
      };
      reviews: {
        Row: {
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
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['reviews']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
        };
        Update: Partial<Database['public']['Tables']['reviews']['Insert']>;
        Relationships: [];
      };
      returns: {
        Row: {
          id: string;
          order_id: string;
          user_id: string;
          reason: string;
          description: string;
          photo_urls: string[];
          refund_amount: number;
          status: ReturnStatus;
          admin_note: string | null;
          processed_by: string | null;
          processed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['returns']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
        };
        Update: Partial<Database['public']['Tables']['returns']['Insert']>;
        Relationships: [];
      };
      banners: {
        Row: {
          id: string;
          title: string;
          subtitle: string | null;
          image_url: string;
          cta_label: string | null;
          cta_link: string | null;
          position: string;
          sort_order: number;
          is_active: boolean;
          starts_at: string | null;
          ends_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Omit<Database['public']['Tables']['banners']['Row'], 'id' | 'created_at' | 'updated_at'> & {
          id?: string;
        };
        Update: Partial<Database['public']['Tables']['banners']['Insert']>;
        Relationships: [];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          message: string;
          type: string;
          link: string | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['notifications']['Row'], 'id' | 'created_at'> & { id?: string };
        Update: Partial<Database['public']['Tables']['notifications']['Insert']>;
        Relationships: [];
      };
      stock_movements: {
        Row: {
          id: string;
          product_id: string;
          variant_id: string;
          movement_type: StockMovementType;
          quantity_change: number;
          stock_before: number;
          stock_after: number;
          reference_type: string | null;
          reference_id: string | null;
          note: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['stock_movements']['Row'], 'id' | 'created_at'> & { id?: string };
        Update: never;
        Relationships: [];
      };
      store_settings: {
        Row: {
          id: number;
          store_name: string;
          tagline: string;
          logo_url: string | null;
          email: string;
          phone: string;
          address: string;
          city_id: string;
          city_name: string;
          tax_rate: number;
          enabled_couriers: string[];
          enabled_payment_methods: string[];
          bank_accounts: Array<{ bank: string; account_number: string; account_name: string }>;
          staff_permissions: Record<string, Record<string, boolean>>;
          updated_at: string;
        };
        Insert: Partial<Database['public']['Tables']['store_settings']['Row']>;
        Update: Partial<Database['public']['Tables']['store_settings']['Row']>;
        Relationships: [];
      };
      audit_logs: {
        Row: {
          id: string;
          actor_id: string | null;
          actor_email: string | null;
          actor_role: UserRole | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          old_data: Json | null;
          new_data: Json | null;
          ip_address: string | null;
          created_at: string;
        };
        Insert: Omit<Database['public']['Tables']['audit_logs']['Row'], 'id' | 'created_at'> & { id?: string };
        Update: never;
        Relationships: [];
      };
    };
  };
}
