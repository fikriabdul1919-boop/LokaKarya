import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import type { ProductWithRelations } from '../types';
import { apiFetch } from './apiClient';

export const wishlistService = {
  async getWishlist(): Promise<{ products: ProductWithRelations[]; productIds: string[] }> {
    const user = useAuthStore.getState().user;
    if (!user) return { products: [], productIds: [] };

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('wishlists')
        .select('product_id, product:products(*, category:categories(*), brand:brands(*), variants:product_variants(*), images:product_images(*))')
        .eq('user_id', user.id);
      if (error) throw new Error(error.message);
      const rows = (data ?? []) as unknown as Array<{ product_id: string; product: ProductWithRelations }>;
      return {
        products: rows.map((r) => r.product).filter(Boolean),
        productIds: rows.map((r) => r.product_id),
      };
    }

    return apiFetch('/api/wishlist');
  },

  async toggle(productId: string): Promise<boolean> {
    const user = useAuthStore.getState().user;
    if (!user) throw new Error('Silakan masuk untuk menyimpan wishlist');

    if (isSupabaseConfigured && supabase) {
      const { data: existing } = await supabase
        .from('wishlists')
        .select('id')
        .eq('user_id', user.id)
        .eq('product_id', productId)
        .maybeSingle();

      if (existing) {
        await supabase.from('wishlists').delete().eq('id', existing.id);
        return false;
      }
      await supabase.from('wishlists').insert({ user_id: user.id, product_id: productId } as never);
      return true;
    }

    const res = await apiFetch<{ wishlisted: boolean }>('/api/wishlist/toggle', {
      method: 'POST',
      body: JSON.stringify({ product_id: productId }),
    });
    return res.wishlisted;
  },
};
