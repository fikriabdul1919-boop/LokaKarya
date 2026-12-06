import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import type { CartItemDetailed } from '../types';
import { apiFetch } from './apiClient';

export const cartService = {
  async getCart(): Promise<CartItemDetailed[]> {
    const user = useAuthStore.getState().user;
    if (!user) return [];

    if (isSupabaseConfigured && supabase) {
      const { data: cart } = await supabase.from('carts').select('id').eq('user_id', user.id).single();
      if (!cart) return [];
      const { data, error } = await supabase
        .from('cart_items')
        .select('*, product:products(*, images:product_images(*)), variant:product_variants(*)')
        .eq('cart_id', cart.id)
        .order('created_at', { ascending: false });
      if (error) throw new Error(error.message);
      return ((data ?? []) as unknown as Array<Record<string, unknown>>).map((row) => {
        const prod = row.product as { images?: Array<{ url: string; is_primary: boolean }> } & CartItemDetailed['product'];
        const primaryImg = prod?.images?.find((i) => i.is_primary) ?? prod?.images?.[0];
        return {
          id: row.id as string,
          cart_id: row.cart_id as string,
          product_id: row.product_id as string,
          variant_id: row.variant_id as string,
          quantity: row.quantity as number,
          is_selected: row.is_selected as boolean,
          product: prod,
          variant: row.variant as CartItemDetailed['variant'],
          image_url: primaryImg?.url ?? null,
        };
      });
    }

    const res = await apiFetch<{ items: CartItemDetailed[] }>('/api/cart');
    return res.items;
  },

  async addItem(productId: string, variantId: string, quantity = 1): Promise<void> {
    const user = useAuthStore.getState().user;
    if (!user) throw new Error('Silakan masuk terlebih dahulu untuk menambahkan ke keranjang');

    if (isSupabaseConfigured && supabase) {
      let { data: cart } = await supabase.from('carts').select('id').eq('user_id', user.id).single();
      if (!cart) {
        const created = await supabase.from('carts').insert({ user_id: user.id } as never).select('id').single();
        cart = created.data;
      }
      if (!cart) throw new Error('Gagal membuat keranjang');

      const { data: existing } = await supabase
        .from('cart_items')
        .select('id, quantity')
        .eq('cart_id', cart.id)
        .eq('variant_id', variantId)
        .maybeSingle();

      if (existing) {
        await supabase
          .from('cart_items')
          .update({ quantity: existing.quantity + quantity, is_selected: true } as never)
          .eq('id', existing.id);
      } else {
        await supabase.from('cart_items').insert({
          cart_id: cart.id,
          product_id: productId,
          variant_id: variantId,
          quantity,
          is_selected: true,
        } as never);
      }
      return;
    }

    await apiFetch('/api/cart', {
      method: 'POST',
      body: JSON.stringify({ product_id: productId, variant_id: variantId, quantity }),
    });
  },

  async updateItem(itemId: string, patch: { quantity?: number; is_selected?: boolean }): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('cart_items').update(patch as never).eq('id', itemId);
      if (error) throw new Error(error.message);
      return;
    }
    await apiFetch(`/api/cart/${itemId}`, { method: 'PATCH', body: JSON.stringify(patch) });
  },

  async removeItem(itemId: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('cart_items').delete().eq('id', itemId);
      if (error) throw new Error(error.message);
      return;
    }
    await apiFetch(`/api/cart/${itemId}`, { method: 'DELETE' });
  },
};
