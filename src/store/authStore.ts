import { create } from 'zustand';
import type { Profile } from '../types';

interface AuthState {
  user: Profile | null;
  token: string | null;
  isLoading: boolean;
  setSession: (user: Profile | null, token: string | null) => void;
  setLoading: (loading: boolean) => void;
  clearSession: () => void;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isLoading: true,
  setSession: (user, token) => set({ user, token, isLoading: false }),
  setLoading: (isLoading) => set({ isLoading }),
  clearSession: () => set({ user: null, token: null, isLoading: false }),
}));
