import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { ShippingRate, Voucher } from '../types';
import { apiFetch } from './apiClient';

function getFallbackRates(weightGrams: number): ShippingRate[] {
const weightKg = Math.max(1, Math.ceil(weightGrams / 1000));
return [
{
code: 'jne',
name: 'JNE Express',
service: 'REG',
description: 'Layanan Reguler Nasional',
cost: 12000 * weightKg,
etd: '2-3 hari',
},
{
code: 'jne',
name: 'JNE Express',
service: 'YES',
description: 'Yakin Esok Sampai',
cost: 24000 * weightKg,
etd: '1 hari',
},
{
code: 'jnt',
name: 'J&T Express',
service: 'EZ',
description: 'Pengiriman Reguler J&T',
cost: 13000 * weightKg,
etd: '2-3 hari',
},
{
code: 'sicepat',
name: 'SiCepat Ekspres',
service: 'BEST',
description: 'Besok Sampai Tujuan',
cost: 18000 * weightKg,
etd: '1-2 hari',
},
];
}

export const shippingService = {
async calculateRates(destinationCityId: string, weightGrams: number, courier = 'jne'): Promise<ShippingRate[]> {
try {
if (isSupabaseConfigured && supabase) {
const { data, error } = await supabase.functions.invoke('calculate-shipping', {
body: { destination_city_id: destinationCityId, weight_grams: weightGrams, courier },
});
if (!error && Array.isArray(data?.rates) && data.rates.length > 0) {
return data.rates as ShippingRate[];
}
}
const res = await apiFetch<{ rates: ShippingRate[] }>('/api/shipping/calculate', {
method: 'POST',
body: JSON.stringify({ destination_city_id: destinationCityId, weight_grams: weightGrams, courier }),
});
if (Array.isArray(res?.rates) && res.rates.length > 0) {
return res.rates;
}
} catch {
// Gunakan tarif standar jika API ongkir belum aktif
}
return getFallbackRates(weightGrams);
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
throw new Error(Minimal belanja Rp ${v.min_purchase.toLocaleString('id-ID')});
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