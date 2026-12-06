import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect } from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ToastContainer } from './components/ToastContainer';
import { useRealtimeSync } from './hooks/useRealtime';
import { isSupabaseConfigured, supabase } from './lib/supabase';
import { AppRoutes } from './routes/AppRoutes';
import { authService } from './services/authService';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function AppBootstrap() {
  useRealtimeSync();

  useEffect(() => {
    authService.initSession();
    if (isSupabaseConfigured && supabase) {
      const { data: listener } = supabase.auth.onAuthStateChange(() => {
        authService.initSession();
      });
      return () => listener.subscription.unsubscribe();
    }
  }, []);

  return (
    <>
      <AppRoutes />
      <ToastContainer />
    </>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AppBootstrap />
      </BrowserRouter>
    </QueryClientProvider>
  );
}
