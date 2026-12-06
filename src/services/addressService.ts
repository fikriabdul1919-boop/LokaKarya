import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import type { Address } from '../types';
import { apiFetch } from './apiClient';

export const addressService = {
  async list(): Promise<Address[]> {
    const user = useAuthStore.getState().user;
    if (!user) return [];

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('addresses')
        .select('*')
        .eq('user_id', user.id)
        .order('is_default', { ascending: false });
      if (error) throw new Error(error.message);
      return (data ?? []) as Address[];
    }

    const res = await apiFetch<{ addresses: Address[] }>('/api/addresses');
    return res.addresses;
  },

  async create(payload: Omit<Address, 'id' | 'user_id' | 'created_at' | 'updated_at'>): Promise<Address> {
    const user = useAuthStore.getState().user;
    if (!user) throw new Error('Silakan masuk terlebih dahulu');

    if (isSupabaseConfigured && supabase) {
      if (payload.is_default) {
        await supabase.from('addresses').update({ is_default: false } as never).eq('user_id', user.id);
      }
      const { data, error } = await supabase
        .from('addresses')
        .insert({ ...payload, user_id: user.id } as never)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return data as Address;
    }

    const res = await apiFetch<{ address: Address }>('/api/addresses', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    return res.address;
  },

  async setDefault(id: string): Promise<void> {
    const user = useAuthStore.getState().user;
    if (!user) return;
    if (isSupabaseConfigured && supabase) {
      await supabase.from('addresses').update({ is_default: false } as never).eq('user_id', user.id);
      await supabase.from('addresses').update({ is_default: true } as never).eq('id', id);
      return;
    }
    await apiFetch(`/api/addresses/${id}`, { method: 'PATCH', body: JSON.stringify({ is_default: true }) });
  },

  async remove(id: string): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.from('addresses').delete().eq('id', id);
      return;
    }
    await apiFetch(`/api/addresses/${id}`, { method: 'DELETE' });
  },
};
