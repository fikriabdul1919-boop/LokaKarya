import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { ShippingRate, Voucher } from '../types';
import { apiFetch } from './apiClient';

export const shippingService = {
  async calculateRates(destinationCityId: string, weightGrams: number, courier = 'jne'): Promise<ShippingRate[]> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.functions.invoke('calculate-shipping', {
        body: { destination_city_id: destinationCityId, weight_grams: weightGrams, courier },
      });
      if (!error && data?.rates) return data.rates as ShippingRate[];
    }
    const res = await apiFetch<{ rates: ShippingRate[] }>('/api/shipping/calculate', {
      method: 'POST',
      body: JSON.stringify({ destination_city_id: destinationCityId, weight_grams: weightGrams, courier }),
    });
    return res.rates;
  },

  async validateVoucher(code: string, subtotal: number): Promise<{ voucher: Voucher; discount_amount: number }> {
    if (isSupabaseConfigured && supabase) {
      const { data: voucher, error } = await supabase
        .from('vouchers')
        .select('*')
        .eq('code', code.trim().toUpperCase())
        .eq('is_active', true)
        .single();
      if (error || !voucher) throw new Error('Kode voucher tidak ditemukan');
      const v = voucher as Voucher;
      if (v.used_count >= v.quota) throw new Error('Kuota voucher sudah habis');
      if (subtotal < v.min_purchase) {
        throw new Error(`Minimal belanja Rp ${v.min_purchase.toLocaleString('id-ID')}`);
      }
      let discount = v.discount_type === 'percentage' ? Math.round((subtotal * v.discount_value) / 100) : v.discount_value;
      if (v.max_discount) discount = Math.min(discount, v.max_discount);
      return { voucher: v, discount_amount: discount };
    }

    return apiFetch('/api/vouchers/validate', {
      method: 'POST',
      body: JSON.stringify({ code, subtotal }),
    });
  },
};
