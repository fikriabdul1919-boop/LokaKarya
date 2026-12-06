import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { apiFetch } from './apiClient';

export const reviewService = {
  async createReview(payload: { product_id: string; order_id?: string; rating: number; comment: string; photo_urls?: string[] }): Promise<void> {
    const user = useAuthStore.getState().user;
    if (!user) throw new Error('Silakan masuk untuk memberikan ulasan');

    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.from('reviews').insert({
        product_id: payload.product_id,
        order_id: payload.order_id ?? null,
        user_id: user.id,
        rating: payload.rating,
        comment: payload.comment,
        photo_urls: payload.photo_urls ?? [],
      } as never);
      if (error) throw new Error(error.message);
      return;
    }

    await apiFetch('/api/reviews', { method: 'POST', body: JSON.stringify(payload) });
  },
};
