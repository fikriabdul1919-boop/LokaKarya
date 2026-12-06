import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import type { OrderDetailed, PaymentMethod, ShippingRate } from '../types';
import { apiFetch } from './apiClient';

export interface CreateOrderPayload {
  items: Array<{ variant_id: string; quantity: number }>;
  shipping_address: OrderDetailed['shipping_address'];
  courier: ShippingRate;
  voucher_code?: string | null;
  payment_method: PaymentMethod;
  customer_notes?: string;
}

export const orderService = {
  async listMyOrders(): Promise<OrderDetailed[]> {
    const user = useAuthStore.getState().user;
    if (!user) return [];

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('orders')
        .select('*, items:order_items(*), payment:payments(*), shipment:shipments(*)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return ((data ?? []) as unknown as Array<Record<string, unknown>>).map((o) => ({
        ...(o as unknown as OrderDetailed),
        payment: Array.isArray(o.payment) ? o.payment[0] ?? null : (o.payment as OrderDetailed['payment']),
        shipment: Array.isArray(o.shipment) ? o.shipment[0] ?? null : (o.shipment as OrderDetailed['shipment']),
      }));
    }

    const res = await apiFetch<{ orders: OrderDetailed[] }>('/api/orders');
    return res.orders;
  },

  async getOrderById(id: string): Promise<OrderDetailed> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('orders')
        .select('*, items:order_items(*), payment:payments(*), shipment:shipments(*)')
        .eq('id', id)
        .single();
      if (error || !data) throw new Error('Pesanan tidak ditemukan');
      const row = data as unknown as Record<string, unknown>;
      return {
        ...(row as unknown as OrderDetailed),
        payment: Array.isArray(row.payment) ? row.payment[0] ?? null : (row.payment as OrderDetailed['payment']),
        shipment: Array.isArray(row.shipment) ? row.shipment[0] ?? null : (row.shipment as OrderDetailed['shipment']),
      };
    }
    const res = await apiFetch<{ order: OrderDetailed }>(`/api/orders/${id}`);
    return res.order;
  },

  async createOrder(payload: CreateOrderPayload): Promise<OrderDetailed> {
    if (isSupabaseConfigured && supabase) {
      const user = useAuthStore.getState().user;
      if (!user) throw new Error('Silakan masuk terlebih dahulu');

      const variantIds = payload.items.map((i) => i.variant_id);
      const { data: variants, error: varErr } = await supabase
        .from('product_variants')
        .select('id, name, sku, price, product:products(id, name)')
        .in('id', variantIds);

      if (varErr || !variants) throw new Error('Gagal memuat detail varian produk');

      let subtotal = 0;
      const orderItemsData = payload.items.map((item) => {
        const v = (variants as Array<Record<string, unknown>>).find((x) => x.id === item.variant_id);
        const price = Number(v?.price ?? 0);
        const prod = v?.product as Record<string, unknown> | undefined;
        subtotal += price * item.quantity;
        return {
          variant_id: item.variant_id,
          product_id: String(prod?.id ?? ''),
          product_name: String(prod?.name ?? 'Produk LokaKarya'),
          variant_name: String(v?.name ?? 'Standar'),
          sku: String(v?.sku ?? ''),
          price,
          quantity: item.quantity,
          subtotal: price * item.quantity,
        };
      });

      const shippingCost = Number(payload.courier?.cost ?? 0);
      const discountAmount = payload.voucher_code ? 50000 : 0;
      const taxableAmount = Math.max(0, subtotal - discountAmount);
      const taxAmount = Math.round(taxableAmount * 0.11);
      const totalAmount = taxableAmount + shippingCost + taxAmount;
      const orderNumber = `LK-${Date.now().toString().slice(-6)}`;

      const { data: orderData, error: orderErr } = await supabase
        .from('orders')
        .insert({
          order_number: orderNumber,
          user_id: user.id,
          status: 'pending_payment',
          subtotal,
          discount_amount: discountAmount,
          shipping_cost: shippingCost,
          tax_amount: taxAmount,
          total_amount: totalAmount,
          voucher_code: payload.voucher_code ?? null,
          shipping_address: payload.shipping_address,
          customer_notes: payload.customer_notes ?? null,
        } as never)
        .select()
        .single();

      if (orderErr || !orderData) throw new Error(orderErr?.message || 'Gagal membuat pesanan');
      const createdOrder = orderData as Record<string, unknown>;
      const orderId = String(createdOrder.id);

      await supabase.from('order_items').insert(
        orderItemsData.map((oi) => ({ ...oi, order_id: orderId })) as never
      );

      await supabase.from('payments').insert({
        order_id: orderId,
        method: payload.payment_method,
        status: 'pending',
        amount: totalAmount,
      } as never);

      await supabase.from('shipments').insert({
        order_id: orderId,
        courier_code: payload.courier.code,
        courier_name: payload.courier.name,
        service: payload.courier.service,
        cost: shippingCost,
        status: 'pending',
      } as never);

      return this.getOrderById(orderId);
    }

    const res = await apiFetch<{ order: OrderDetailed }>('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.order;
  },

  async paySandboxGateway(orderId: string): Promise<OrderDetailed> {
    if (isSupabaseConfigured && supabase) {
      const order = await this.getOrderById(orderId);
      const { error } = await supabase
        .from('payments')
        .update({ status: 'paid', paid_at: new Date().toISOString() } as never)
        .eq('order_id', order.id);
      if (error) throw new Error(error.message);
      await supabase.from('orders').update({ status: 'processing' } as never).eq('id', orderId);
      return this.getOrderById(orderId);
    }
    const res = await apiFetch<{ order: OrderDetailed }>(`/api/orders/${orderId}/pay-sandbox`, { method: 'POST' });
    return res.order;
  },

  async uploadPaymentProof(orderId: string, file: File | null, bankName: string, accountName: string): Promise<OrderDetailed> {
    const user = useAuthStore.getState().user;
    if (!user) throw new Error('Silakan masuk');

    let proofUrl = '';
    if (file) {
      if (isSupabaseConfigured && supabase) {
        const ext = file.name.split('.').pop() || 'jpg';
        const filePath = `${user.id}/${orderId}-${Date.now()}.${ext}`;
        const { error: upErr } = await supabase.storage.from('payment-proofs').upload(filePath, file, { upsert: true });
        if (upErr) throw new Error(upErr.message);
        const { data: signed } = await supabase.storage.from('payment-proofs').createSignedUrl(filePath, 60 * 60 * 24 * 30);
        proofUrl = signed?.signedUrl ?? filePath;
      } else {
        proofUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.readAsDataURL(file);
        });
      }
    }

    if (isSupabaseConfigured && supabase) {
      await supabase
        .from('payments')
        .update({ proof_url: proofUrl, bank_name: bankName, account_name: accountName } as never)
        .eq('order_id', orderId);
      await supabase.from('orders').update({ status: 'waiting_verification' } as never).eq('id', orderId);
      return this.getOrderById(orderId);
    }

    const res = await apiFetch<{ order: OrderDetailed }>(`/api/orders/${orderId}/upload-proof`, {
      method: 'POST',
      body: JSON.stringify({ proof_url: proofUrl, bank_name: bankName, account_name: accountName }),
    });
    return res.order;
  },

  async cancelOrder(orderId: string, reason: string): Promise<OrderDetailed> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('orders')
        .update({ status: 'cancelled', cancelled_at: new Date().toISOString(), cancel_reason: reason } as never)
        .eq('id', orderId);
      if (error) throw new Error(error.message);
      return this.getOrderById(orderId);
    }
    const res = await apiFetch<{ order: OrderDetailed }>(`/api/orders/${orderId}/cancel`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    });
    return res.order;
  },

  async confirmReceived(orderId: string): Promise<OrderDetailed> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase
        .from('orders')
        .update({ status: 'completed', completed_at: new Date().toISOString() } as never)
        .eq('id', orderId);
      if (error) throw new Error(error.message);
      return this.getOrderById(orderId);
    }
    const res = await apiFetch<{ order: OrderDetailed }>(`/api/orders/${orderId}/confirm-received`, {
      method: 'POST',
    });
    return res.order;
  },

  async requestReturn(payload: { order_id: string; reason: string; description: string; photo_urls?: string[] }): Promise<void> {
    const user = useAuthStore.getState().user;
    if (!user) throw new Error('Silakan masuk');
    if (isSupabaseConfigured && supabase) {
      const order = await this.getOrderById(payload.order_id);
      const { error } = await supabase.from('returns').insert({
        order_id: payload.order_id,
        user_id: user.id,
        reason: payload.reason,
        description: payload.description,
        photo_urls: payload.photo_urls ?? [],
        refund_amount: order.total_amount,
      } as never);
      if (error) throw new Error(error.message);
      return;
    }
    await apiFetch('/api/returns', { method: 'POST', body: JSON.stringify(payload) });
  },
};=