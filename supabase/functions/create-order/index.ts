import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface OrderItemInput {
  variant_id: string;
  quantity: number;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: { user }, error: userError } = await userClient.auth.getUser();
    if (userError || !user) {
      return new Response(JSON.stringify({ error: 'Sesi pengguna tidak valid' }), { status: 401, headers: corsHeaders });
    }

    const admin = createClient(supabaseUrl, supabaseServiceKey);
    const body = await req.json();
    const items: OrderItemInput[] = body.items ?? [];
    const shippingAddress = body.shipping_address;
    const courier = body.courier;
    const voucherCode: string | null = body.voucher_code ? String(body.voucher_code).trim().toUpperCase() : null;
    const paymentMethod: string = body.payment_method ?? 'midtrans_va';
    const customerNotes: string = body.customer_notes ?? '';

    if (!Array.isArray(items) || items.length === 0) {
      return new Response(JSON.stringify({ error: 'Keranjang checkout kosong' }), { status: 400, headers: corsHeaders });
    }

    // 1. Validate variants, prices, and stock strictly from database
    const variantIds = items.map((i) => i.variant_id);
    const { data: variants, error: varError } = await admin
      .from('product_variants')
      .select('id, sku, name, price, stock, product_id, products(id, name, weight_grams, is_active, discount_price)')
      .in('id', variantIds);

    if (varError || !variants || variants.length !== items.length) {
      return new Response(JSON.stringify({ error: 'Sebagian varian produk tidak ditemukan' }), { status: 400, headers: corsHeaders });
    }

    let subtotal = 0;
    let totalWeight = 0;
    const resolvedItems = [];

    for (const reqItem of items) {
      const qty = Math.max(1, Math.floor(Number(reqItem.quantity)));
      const variant = variants.find((v) => v.id === reqItem.variant_id);
      if (!variant || !variant.products?.is_active) {
        return new Response(JSON.stringify({ error: 'Produk tidak tersedia' }), { status: 400, headers: corsHeaders });
      }
      if (variant.stock < qty) {
        return new Response(JSON.stringify({ error: `Stok ${variant.products.name} (${variant.name}) tidak mencukupi` }), { status: 409, headers: corsHeaders });
      }
      const unitPrice = Number(variant.price);
      subtotal += unitPrice * qty;
      totalWeight += Number(variant.products.weight_grams || 500) * qty;
      resolvedItems.push({
        product_id: variant.product_id,
        variant_id: variant.id,
        product_name: variant.products.name,
        variant_name: variant.name,
        sku: variant.sku,
        unit_price: unitPrice,
        quantity: qty,
        subtotal: unitPrice * qty,
        weight_grams: Number(variant.products.weight_grams || 500),
      });
    }

    // 2. Validate voucher on server
    let discountAmount = 0;
    let voucherId: string | null = null;
    if (voucherCode) {
      const { data: voucher } = await admin
        .from('vouchers')
        .select('*')
        .eq('code', voucherCode)
        .eq('is_active', true)
        .single();

      if (!voucher) {
        return new Response(JSON.stringify({ error: 'Kode voucher tidak valid' }), { status: 400, headers: corsHeaders });
      }
      const now = new Date();
      if (now < new Date(voucher.starts_at) || now > new Date(voucher.ends_at)) {
        return new Response(JSON.stringify({ error: 'Voucher sudah kedaluwarsa' }), { status: 400, headers: corsHeaders });
      }
      if (voucher.used_count >= voucher.quota) {
        return new Response(JSON.stringify({ error: 'Kuota voucher sudah habis' }), { status: 400, headers: corsHeaders });
      }
      if (subtotal < Number(voucher.min_purchase)) {
        return new Response(JSON.stringify({ error: 'Minimal belanja voucher belum terpenuhi' }), { status: 400, headers: corsHeaders });
      }
      if (voucher.discount_type === 'percentage') {
        discountAmount = Math.round((subtotal * Number(voucher.discount_value)) / 100);
        if (voucher.max_discount) {
          discountAmount = Math.min(discountAmount, Number(voucher.max_discount));
        }
      } else {
        discountAmount = Number(voucher.discount_value);
      }
      voucherId = voucher.id;
    }

    // 3. Tax & Shipping
    const { data: settings } = await admin.from('store_settings').select('tax_rate').eq('id', 1).single();
    const taxRate = Number(settings?.tax_rate ?? 11);
    const taxableBase = Math.max(0, subtotal - discountAmount);
    const taxAmount = Math.round((taxableBase * taxRate) / 100);
    const shippingCost = Number(courier?.cost ?? 0);
    const totalAmount = taxableBase + taxAmount + shippingCost;
    const orderNumber = `LK-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${Math.floor(1000 + Math.random() * 9000)}`;

    // 4. Insert Order
    const { data: order, error: orderError } = await admin
      .from('orders')
      .insert({
        order_number: orderNumber,
        user_id: user.id,
        status: 'pending_payment',
        subtotal,
        shipping_cost: shippingCost,
        discount_amount: discountAmount,
        tax_amount: taxAmount,
        total_amount: totalAmount,
        voucher_code: voucherCode,
        shipping_address: shippingAddress,
        customer_notes: customerNotes,
      })
      .select()
      .single();

    if (orderError) throw orderError;

    // 5. Insert Order Items, Shipment, Payment, Voucher Usage
    await admin.from('order_items').insert(resolvedItems.map((i) => ({ ...i, order_id: order.id })));

    await admin.from('shipments').insert({
      order_id: order.id,
      courier_code: courier?.code ?? 'jne',
      courier_name: courier?.name ?? 'JNE',
      service_name: courier?.service ?? 'REG',
      shipping_cost: shippingCost,
      weight_grams: totalWeight,
      estimated_days: courier?.etd ?? '2-3 hari',
    });

    const vaNumber = paymentMethod.includes('va') ? `8801${Math.floor(1000000000 + Math.random() * 8999999999)}` : null;
    const qrisPayload = paymentMethod.includes('qris') ? `00020101021226580016ID.CO.LOKAKARYA.WWW0215${orderNumber}5406${totalAmount}6304` : null;

    await admin.from('payments').insert({
      order_id: order.id,
      payment_method: paymentMethod,
      provider: paymentMethod.startsWith('xendit') ? 'xendit' : paymentMethod === 'manual_transfer' ? 'manual' : 'midtrans',
      status: 'pending',
      amount: totalAmount,
      external_id: orderNumber,
      va_number: vaNumber,
      qris_payload: qrisPayload,
    });

    if (voucherId) {
      await admin.from('voucher_usages').insert({
        voucher_id: voucherId,
        user_id: user.id,
        order_id: order.id,
        discount_amount: discountAmount,
      });
      await admin.rpc('increment', { row_id: voucherId }).catch(() => null);
    }

    // Clear selected cart items
    const { data: cart } = await admin.from('carts').select('id').eq('user_id', user.id).single();
    if (cart) {
      await admin.from('cart_items').delete().eq('cart_id', cart.id).in('variant_id', variantIds);
    }

    // Create notification
    await admin.from('notifications').insert({
      user_id: user.id,
      title: `Pesanan ${orderNumber} Dibuat`,
      message: 'Silakan selesaikan pembayaran agar pesanan segera kami proses.',
      type: 'order',
      link: `/pesanan/${order.id}`,
    });

    return new Response(JSON.stringify({ order }), {
      status: 201,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: (error as Error).message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
