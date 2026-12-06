import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { useAuthStore } from '../store/authStore';
import type { Profile } from '../types';
import { apiFetch } from './apiClient';

export const authService = {
  async initSession(): Promise<Profile | null> {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.auth.getSession();
      if (!data.session) {
        useAuthStore.getState().setSession(null, null);
        return null;
      }
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.session.user.id)
        .single();
      const prof = (profile as Profile) ?? null;
      useAuthStore.getState().setSession(prof, data.session.access_token);
      return prof;
    }

    // Preview mode keeps token in memory only; initialize as unauthenticated until login
    const currentToken = useAuthStore.getState().token;
    if (!currentToken) {
      useAuthStore.getState().setSession(null, null);
      return null;
    }
    try {
      const res = await apiFetch<{ user: Profile }>('/api/auth/me');
      useAuthStore.getState().setSession(res.user, currentToken);
      return res.user;
    } catch {
      useAuthStore.getState().clearSession();
      return null;
    }
  },

  async getAdminBootstrapStatus(): Promise<{ hasAdmin: boolean; hasEnvPasscode: boolean }> {
    if (isSupabaseConfigured) return { hasAdmin: true, hasEnvPasscode: false };
    return apiFetch('/api/auth/admin-status');
  },

  async claimFirstAdmin(payload: { full_name: string; email: string; password: string }): Promise<Profile> {
    const res = await apiFetch<{ token: string; user: Profile }>('/api/auth/claim-admin', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    useAuthStore.getState().setSession(res.user, res.token);
    return res.user;
  },

  async login(email: string, password: string): Promise<Profile> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
      const { data: profile, error: profErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();
      if (profErr || !profile) throw new Error('Profil pengguna tidak ditemukan');
      const prof = profile as Profile;
      if (prof.is_blocked) {
        await supabase.auth.signOut();
        throw new Error('Akun Anda diblokir oleh administrator.');
      }
      useAuthStore.getState().setSession(prof, data.session.access_token);
      return prof;
    }

    const res = await apiFetch<{ token: string; user: Profile }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    useAuthStore.getState().setSession(res.user, res.token);
    return res.user;
  },

  async loginWithGoogle(): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/akun` },
      });
      if (error) throw new Error(error.message);
      return;
    }
    throw new Error('Login Google membutuhkan konfigurasi Supabase Auth OAuth pada proyek Anda.');
  },

  async register(payload: { full_name: string; email: string; password: string; phone?: string }): Promise<{ user: Profile | null; needsVerification: boolean }> {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: payload.email,
        password: payload.password,
        options: {
          data: { full_name: payload.full_name, phone: payload.phone },
          emailRedirectTo: `${window.location.origin}/akun`,
        },
      });
      if (error) throw new Error(error.message);
      if (!data.session) {
        return { user: null, needsVerification: true };
      }
      const { data: profile } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user!.id)
        .single();
      const prof = (profile as Profile) ?? null;
      useAuthStore.getState().setSession(prof, data.session.access_token);
      return { user: prof, needsVerification: false };
    }

    const res = await apiFetch<{ token: string; user: Profile }>('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    useAuthStore.getState().setSession(res.user, res.token);
    return { user: res.user, needsVerification: false };
  },

  async resetPassword(email: string): Promise<string> {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/akun`,
      });
      if (error) throw new Error(error.message);
      return `Email pengaturan ulang kata sandi telah dikirim ke ${email}.`;
    }
    const res = await apiFetch<{ message: string }>('/api/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
    return res.message;
  },

  async updateProfile(payload: { full_name: string; phone?: string; avatar_url?: string }): Promise<Profile> {
    const user = useAuthStore.getState().user;
    if (!user) throw new Error('Belum masuk');

    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase
        .from('profiles')
        .update({
          full_name: payload.full_name,
          phone: payload.phone ?? null,
          avatar_url: payload.avatar_url ?? user.avatar_url,
        } as never)
        .eq('id', user.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      const updated = data as Profile;
      useAuthStore.getState().setSession(updated, useAuthStore.getState().token);
      return updated;
    }

    const res = await apiFetch<{ user: Profile }>('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
    useAuthStore.getState().setSession(res.user, useAuthStore.getState().token);
    return res.user;
  },

  async logout(): Promise<void> {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    useAuthStore.getState().clearSession();
  },
};
