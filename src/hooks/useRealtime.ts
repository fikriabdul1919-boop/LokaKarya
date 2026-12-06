import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import { useToastStore } from '../store/toastStore';

export function useRealtimeSync() {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const pushToast = useToastStore((s) => s.push);

  useEffect(() => {
    if (isSupabaseConfigured && supabase) {
      const channel = supabase
        .channel('lokakarya-realtime')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
          queryClient.invalidateQueries({ queryKey: ['orders'] });
          queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
          queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
        })
        .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'product_variants' }, () => {
          queryClient.invalidateQueries({ queryKey: ['catalog'] });
          queryClient.invalidateQueries({ queryKey: ['product'] });
          queryClient.invalidateQueries({ queryKey: ['admin-inventory'] });
        })
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications' }, (payload) => {
          if (user && (payload.new as { user_id?: string }).user_id === user.id) {
            queryClient.invalidateQueries({ queryKey: ['notifications'] });
            pushToast({
              type: 'info',
              title: (payload.new as { title?: string }).title || 'Notifikasi Baru',
              message: (payload.new as { message?: string }).message,
            });
          }
        })
        .subscribe();

      return () => {
        supabase?.removeChannel(channel);
      };
    }

    const es = new EventSource('/api/realtime');
    es.addEventListener('order_created', (ev) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
      if (user && ['admin', 'staff'].includes(user.role)) {
        try {
          const order = JSON.parse((ev as MessageEvent).data);
          pushToast({
            type: 'info',
            title: `Pesanan Baru ${order.order_number}`,
            message: 'Pesanan baru masuk dari storefront.',
          });
        } catch {
          // ignore
        }
      }
    });
    es.addEventListener('order_updated', () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['order'] });
      queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] });
    });
    es.addEventListener('stock_updated', () => {
      queryClient.invalidateQueries({ queryKey: ['catalog'] });
      queryClient.invalidateQueries({ queryKey: ['product'] });
      queryClient.invalidateQueries({ queryKey: ['admin-inventory'] });
    });
    es.addEventListener('notification_created', (ev) => {
      try {
        const notif = JSON.parse((ev as MessageEvent).data);
        if (user && notif.user_id === user.id) {
          queryClient.invalidateQueries({ queryKey: ['notifications'] });
        }
      } catch {
        // ignore
      }
    });

    return () => {
      es.close();
    };
  }, [queryClient, user, pushToast]);
}
