import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

async function sha512Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-512', data);
  return Array.from(new Uint8Array(hashBuffer)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const midtransServerKey = Deno.env.get('MIDTRANS_SERVER_KEY') ?? '';
    const xenditWebhookToken = Deno.env.get('XENDIT_WEBHOOK_TOKEN') ?? '';

    const admin = createClient(supabaseUrl, supabaseServiceKey);
    const payload = await req.json();

    // Detect Xendit or Midtrans
    const xenditHeader = req.headers.get('x-callback-token');
    if (xenditHeader !== null) {
      if (!xenditWebhookToken || xenditHeader !== xenditWebhookToken) {
        return new Response(JSON.stringify({ error: 'Invalid Xendit token' }), { status: 401 });
      }
      const orderNumber = payload.external_id;
      const isPaid = payload.status === 'PAID' || payload.status === 'SETTLED';
      if (isPaid && orderNumber) {
        await admin
          .from('payments')
          .update({ status: 'paid', paid_at: new Date().toISOString(), raw_webhook: payload })
          .eq('external_id', orderNumber);
      }
      return new Response(JSON.stringify({ received: true }), { status: 200 });
    }

    // Midtrans signature verification: SHA512(order_id + status_code + gross_amount + ServerKey)
    const { order_id, status_code, gross_amount, signature_key, transaction_status } = payload;
    if (midtransServerKey) {
      const expectedSig = await sha512Hex(`${order_id}${status_code}${gross_amount}${midtransServerKey}`);
      if (expectedSig !== signature_key) {
        return new Response(JSON.stringify({ error: 'Invalid Midtrans signature' }), { status: 403 });
      }
    }

    if (transaction_status === 'settlement' || transaction_status === 'capture') {
      await admin
        .from('payments')
        .update({ status: 'paid', paid_at: new Date().toISOString(), raw_webhook: payload })
        .eq('external_id', order_id);
    } else if (transaction_status === 'expire') {
      await admin.from('payments').update({ status: 'expired', raw_webhook: payload }).eq('external_id', order_id);
    } else if (transaction_status === 'deny' || transaction_status === 'cancel') {
      await admin.from('payments').update({ status: 'failed', raw_webhook: payload }).eq('external_id', order_id);
    }

    return new Response(JSON.stringify({ status: 'ok' }), { status: 200 });
  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message }), { status: 500 });
  }
});
