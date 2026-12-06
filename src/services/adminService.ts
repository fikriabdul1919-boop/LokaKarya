import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  AuditLog,
  Banner,
  Brand,
  Category,
  DashboardSummary,
  OrderDetailed,
  OrderStatus,
  ProductWithRelations,
  Profile,
  ReturnStatus,
  ReturnWithOrder,
  ReviewWithUser,
  StockMovement,
  StoreSettings,
  UserRole,
  Voucher,
} from '../types';
import { apiFetch } from './apiClient';

export const adminService = {
  async getDashboard(): Promise<DashboardSummary> {
    if (isSupabaseConfigured && supabase) {
      const [statsRes, chartRes, bestRes, ordersRes, lowStockRes] = await Promise.all([
        supabase.from('v_dashboard_stats' as never).select('*').single(),
        supabase.rpc('get_sales_chart' as never, { p_days: 14 } as never),
        supabase.from('v_best_selling_products' as never).select('*').limit(5),
        supabase
          .from('orders')
          .select('*, customer:profiles(id, full_name, email, phone), items:order_items(*), payment:payments(*), shipment:shipments(*)')
          .order('created_at', { ascending: false })
          .limit(8),
        supabase.from('product_variants').select('id, product_id, sku, name, stock, products(name, min_stock_alert)').lte('stock', 6),
      ]);
      const stats = (statsRes.data ?? {}) as Record<string, number>;
      const lowItems = ((lowStockRes.data ?? []) as Array<Record<string, unknown>>).map((v) => ({
        variant_id: v.id as string,
        product_id: v.product_id as string,
        product_name: (v.products as { name: string })?.name ?? '-',
        variant_name: v.name as string,
        sku: v.sku as string,
        stock: v.stock as number,
        min_stock_alert: (v.products as { min_stock_alert: number })?.min_stock_alert ?? 5,
      }));
      return {
        daily_revenue: Number(stats.daily_revenue ?? 0),
        monthly_revenue: Number(stats.monthly_revenue ?? 0),
        pending_payment_count: Number(stats.pending_payment_count ?? 0),
        waiting_verification_count: Number(stats.waiting_verification_count ?? 0),
        processing_count: Number(stats.processing_count ?? 0),
        shipped_count: Number(stats.shipped_count ?? 0),
        completed_count: Number(stats.completed_count ?? 0),
        cancelled_count: Number(stats.cancelled_count ?? 0),
        new_customers_30d: Number(stats.new_customers_30d ?? 0),
        low_stock_variants_count: lowItems.length,
        sales_chart: (chartRes.data ?? []) as DashboardSummary['sales_chart'],
        best_selling: (bestRes.data ?? []) as DashboardSummary['best_selling'],
        recent_orders: (ordersRes.data ?? []) as unknown as OrderDetailed[],
        low_stock_items: lowItems,
      };
    }
    return apiFetch('/api/admin/dashboard');
  },

  async listProducts(): Promise<ProductWithRelations[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('products')
        .select('*, category:categories(*), brand:brands(*), variants:product_variants(*), images:product_images(*)')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []) as unknown as ProductWithRelations[];
    }
    const res = await apiFetch<{ products: ProductWithRelations[] }>('/api/admin/products');
    return res.products;
  },

  async uploadProductImage(file: File): Promise<string> {
    if (isSupabaseConfigured && supabase) {
      const ext = file.name.split('.').pop() || 'jpg';
      const path = `products/${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${ext}`;
      const { error } = await supabase.storage.from('product-images').upload(path, file, { upsert: true });
      if (error) throw new Error(error.message);
      const { data } = supabase.storage.from('product-images').getPublicUrl(path);
      return data.publicUrl;
    }
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.readAsDataURL(file);
    });
  },

  async saveProduct(
    id: string | null,
    payload: {
      name: string;
      slug: string;
      category_id: string | null;
      brand_id: string | null;
      short_description: string;
      description: string;
      base_price: number;
      discount_price: number | null;
      weight_grams: number;
      min_stock_alert: number;
      is_active: boolean;
      is_featured: boolean;
      is_flash_sale: boolean;
      image_urls: string[];
      variants: Array<{ id?: string; sku: string; name: string; size?: string; color?: string; price: number; stock: number }>;
    },
  ): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { variants, image_urls, ...prodFields } = payload;
      let productId = id;
      if (productId) {
        const { error } = await supabase.from('products').update(prodFields as never).eq('id', productId);
        if (error) throw new Error(error.message);
      } else {
        const { data, error } = await supabase.from('products').insert(prodFields as never).select('id').single();
        if (error || !data) throw new Error(error?.message || 'Gagal menambah produk');
        productId = data.id;
      }

      await supabase.from('product_variants').delete().eq('product_id', productId);
      await supabase.from('product_variants').insert(variants.map((v) => ({ ...v, product_id: productId })) as never);

      await supabase.from('product_images').delete().eq('product_id', productId);
      if (image_urls.length > 0) {
        await supabase.from('product_images').insert(
          image_urls.map((url, idx) => ({ product_id: productId, url, sort_order: idx, is_primary: idx === 0 })) as never,
        );
      }
      return;
    }

    if (id) {
      await apiFetch(`/api/admin/products/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    } else {
      await apiFetch('/api/admin/products', { method: 'POST', body: JSON.stringify(payload) });
    }
  },

  async deleteProduct(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('products').delete().eq('id', id);
      return;
    }
    await apiFetch(`/api/admin/products/${id}`, { method: 'DELETE' });
  },

  async saveCategory(id: string | null, payload: Partial<Category>): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      if (id) await supabase.from('categories').update(payload as never).eq('id', id);
      else await supabase.from('categories').insert(payload as never);
      return;
    }
    if (id) await apiFetch(`/api/admin/categories/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    else await apiFetch('/api/admin/categories', { method: 'POST', body: JSON.stringify(payload) });
  },

  async deleteCategory(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('categories').delete().eq('id', id);
      return;
    }
    await apiFetch(`/api/admin/categories/${id}`, { method: 'DELETE' });
  },

  async saveBrand(id: string | null, payload: Partial<Brand>): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      if (id) await supabase.from('brands').update(payload as never).eq('id', id);
      else await supabase.from('brands').insert(payload as never);
      return;
    }
    if (id) await apiFetch(`/api/admin/brands/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
    else await apiFetch('/api/admin/brands', { method: 'POST', body: JSON.stringify(payload) });
  },

  async deleteBrand(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('brands').delete().eq('id', id);
      return;
    }
    await apiFetch(`/api/admin/brands/${id}`, { method: 'DELETE' });
  },

  async listOrders(): Promise<OrderDetailed[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('orders')
        .select('*, customer:profiles(id, full_name, email, phone), items:order_items(*), payment:payments(*), shipment:shipments(*)')
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []) as unknown as OrderDetailed[];
    }
    const res = await apiFetch<{ orders: OrderDetailed[] }>('/api/admin/orders');
    return res.orders;
  },

  async updateOrder(
    id: string,
    payload: { status?: OrderStatus; tracking_number?: string; internal_notes?: string; verify_payment?: boolean },
  ): Promise<OrderDetailed> {
    if (isSupabaseConfigured && supabase) {
      if (payload.verify_payment) {
        await supabase
          .from('payments')
          .update({ status: 'paid', paid_at: new Date().toISOString(), verified_at: new Date().toISOString() } as never)
          .eq('order_id', id);
      }
      if (payload.tracking_number) {
        await supabase
          .from('shipments')
          .update({ tracking_number: payload.tracking_number, status: 'in_transit', shipped_at: new Date().toISOString() } as never)
          .eq('order_id', id);
      }
      const orderPatch: Record<string, unknown> = {};
      if (payload.status) orderPatch.status = payload.status;
      if (typeof payload.internal_notes === 'string') orderPatch.internal_notes = payload.internal_notes;
      if (Object.keys(orderPatch).length > 0) {
        await supabase.from('orders').update(orderPatch as never).eq('id', id);
      }
      const list = await this.listOrders();
      return list.find((o) => o.id === id)!;
    }
    const res = await apiFetch<{ order: OrderDetailed }>(`/api/admin/orders/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    return res.order;
  },

  async listReturns(): Promise<ReturnWithOrder[]> {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase
        .from('returns')
        .select('*, order:orders(order_number, total_amount), user:profiles(full_name, email)')
        .order('created_at', { ascending: false });
      return (data ?? []) as unknown as ReturnWithOrder[];
    }
    const res = await apiFetch<{ returns: ReturnWithOrder[] }>('/api/admin/returns');
    return res.returns;
  },

  async processReturn(id: string, status: ReturnStatus, admin_note: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('returns')
        .update({ status, admin_note, processed_at: new Date().toISOString() } as never)
        .eq('id', id);
      return;
    }
    await apiFetch(`/api/admin/returns/${id}`, { method: 'PATCH', body: JSON.stringify({ status, admin_note }) });
  },

  async listCustomers(): Promise<Array<Profile & { orders_count: number; total_spent: number }>> {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.from('profiles').select('*').eq('role', 'customer').order('created_at', { ascending: false });
      return ((data ?? []) as Profile[]).map((p) => ({ ...p, orders_count: 0, total_spent: 0 }));
    }
    const res = await apiFetch<{ customers: Array<Profile & { orders_count: number; total_spent: number }> }>('/api/admin/customers');
    return res.customers;
  },

  async toggleBlockCustomer(id: string, is_blocked: boolean): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('profiles').update({ is_blocked } as never).eq('id', id);
      return;
    }
    await apiFetch(`/api/admin/customers/${id}/block`, { method: 'PATCH', body: JSON.stringify({ is_blocked }) });
  },

  async listPromos(): Promise<{ vouchers: Voucher[]; banners: Banner[] }> {
    if (isSupabaseConfigured && supabase) {
      const [v, b] = await Promise.all([
        supabase.from('vouchers').select('*').order('created_at', { ascending: false }),
        supabase.from('banners').select('*').order('sort_order'),
      ]);
      return { vouchers: (v.data ?? []) as Voucher[], banners: (b.data ?? []) as Banner[] };
    }
    return apiFetch('/api/admin/promos');
  },

  async createVoucher(payload: Partial<Voucher>): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('vouchers').insert(payload as never);
      return;
    }
    await apiFetch('/api/admin/vouchers', { method: 'POST', body: JSON.stringify(payload) });
  },

  async deleteVoucher(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('vouchers').delete().eq('id', id);
      return;
    }
    await apiFetch(`/api/admin/vouchers/${id}`, { method: 'DELETE' });
  },

  async createBanner(payload: Partial<Banner>): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('banners').insert(payload as never);
      return;
    }
    await apiFetch('/api/admin/banners', { method: 'POST', body: JSON.stringify(payload) });
  },

  async deleteBanner(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('banners').delete().eq('id', id);
      return;
    }
    await apiFetch(`/api/admin/banners/${id}`, { method: 'DELETE' });
  },

  async getInventory(): Promise<{
    variants: Array<{ id: string; product_id: string; product_name: string; sku: string; name: string; stock: number; min_stock_alert: number }>;
    movements: Array<StockMovement & { product_name: string; variant_name: string; sku: string }>;
  }> {
    if (isSupabaseConfigured && supabase) {
      const [vRes, mRes] = await Promise.all([
        supabase.from('product_variants').select('*, products(name, min_stock_alert)').order('stock'),
        supabase.from('stock_movements').select('*, products(name), product_variants(name, sku)').order('created_at', { ascending: false }).limit(50),
      ]);
      return {
        variants: ((vRes.data ?? []) as Array<Record<string, unknown>>).map((v) => ({
          id: v.id as string,
          product_id: v.product_id as string,
          product_name: (v.products as { name: string })?.name ?? '-',
          sku: v.sku as string,
          name: v.name as string,
          stock: v.stock as number,
          min_stock_alert: (v.products as { min_stock_alert: number })?.min_stock_alert ?? 5,
        })),
        movements: ((mRes.data ?? []) as Array<Record<string, unknown>>).map((m) => ({
          ...(m as unknown as StockMovement),
          product_name: (m.products as { name: string })?.name ?? '-',
          variant_name: (m.product_variants as { name: string })?.name ?? '-',
          sku: (m.product_variants as { sku: string })?.sku ?? '-',
        })),
      };
    }
    return apiFetch('/api/admin/inventory');
  },

  async adjustStock(payload: { variant_id: string; movement_type: 'in' | 'out' | 'adjustment'; quantity_change: number; note: string }): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { data: v } = await supabase.from('product_variants').select('id, product_id, stock').eq('id', payload.variant_id).single();
      if (!v) throw new Error('Varian tidak ditemukan');
      const after = Math.max(0, v.stock + payload.quantity_change);
      await supabase.from('product_variants').update({ stock: after } as never).eq('id', v.id);
      await supabase.from('stock_movements').insert({
        product_id: v.product_id,
        variant_id: v.id,
        movement_type: payload.movement_type,
        quantity_change: payload.quantity_change,
        stock_before: v.stock,
        stock_after: after,
        reference_type: 'manual_adjustment',
        note: payload.note,
      } as never);
      return;
    }
    await apiFetch('/api/admin/inventory/adjust', { method: 'POST', body: JSON.stringify(payload) });
  },

  async listReviews(): Promise<ReviewWithUser[]> {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase
        .from('reviews')
        .select('*, user:profiles(full_name, avatar_url), product:products(name, slug)')
        .order('created_at', { ascending: false });
      return (data ?? []) as unknown as ReviewWithUser[];
    }
    const res = await apiFetch<{ reviews: ReviewWithUser[] }>('/api/admin/reviews');
    return res.reviews;
  },

  async moderateReview(id: string, payload: { is_approved?: boolean; admin_reply?: string }): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('reviews')
        .update({
          ...payload,
          ...(payload.admin_reply ? { admin_replied_at: new Date().toISOString() } : {}),
        } as never)
        .eq('id', id);
      return;
    }
    await apiFetch(`/api/admin/reviews/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
  },

  async listStaff(): Promise<{ staff: Profile[]; role_permissions: Record<string, Record<string, boolean>> }> {
    if (isSupabaseConfigured && supabase) {
      const [stfRes, setRes] = await Promise.all([
        supabase.from('profiles').select('*').in('role', ['admin', 'staff']).order('created_at'),
        supabase.from('store_settings').select('staff_permissions').eq('id', 1).single(),
      ]);
      return {
        staff: (stfRes.data ?? []) as Profile[],
        role_permissions: (setRes.data?.staff_permissions as Record<string, Record<string, boolean>>) ?? {},
      };
    }
    return apiFetch('/api/admin/staff');
  },

  async addStaff(payload: { full_name: string; email: string; password: string; role: UserRole }): Promise<void> {
    await apiFetch('/api/admin/staff', { method: 'POST', body: JSON.stringify(payload) });
  },

  async updateStaff(id: string, payload: Partial<Profile>): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('profiles').update(payload as never).eq('id', id);
      return;
    }
    await apiFetch(`/api/admin/staff/${id}`, { method: 'PATCH', body: JSON.stringify(payload) });
  },

  async getSettings(): Promise<StoreSettings> {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.from('store_settings').select('*').eq('id', 1).single();
      return data as StoreSettings;
    }
    const res = await apiFetch<{ settings: StoreSettings }>('/api/admin/settings');
    return res.settings;
  },

  async updateSettings(payload: Partial<StoreSettings>): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('store_settings').update(payload as never).eq('id', 1);
      return;
    }
    await apiFetch('/api/admin/settings', { method: 'PATCH', body: JSON.stringify(payload) });
  },

  async listAuditLogs(): Promise<AuditLog[]> {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(100);
      return (data ?? []) as AuditLog[];
    }
    const res = await apiFetch<{ logs: AuditLog[] }>('/api/admin/audit-logs');
    return res.logs;
  },
};
