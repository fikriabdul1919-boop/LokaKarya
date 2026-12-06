import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import type { NotificationItem } from '../types';
import { apiFetch } from './apiClient';

export const notificationService = {
  async list(): Promise<NotificationItem[]> {
    const user = useAuthStore.getState().user;
    if (!user) return [];

    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase
        .from('notifications')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(20);
      return (data ?? []) as NotificationItem[];
    }

    const res = await apiFetch<{ notifications: NotificationItem[] }>('/api/notifications');
    return res.notifications;
  },

  async markAllRead(): Promise<void> {
    const user = useAuthStore.getState().user;
    if (!user) return;
    if (isSupabaseConfigured && supabase) {
      await supabase.from('notifications').update({ is_read: true } as never).eq('user_id', user.id);
      return;
    }
    await apiFetch('/api/notifications/read-all', { method: 'POST' });
  },
};
