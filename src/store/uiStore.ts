import { create } from 'zustand';

interface UiState {
  isCartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
}

export const useUiStore = create<UiState>((set) => ({
  isCartDrawerOpen: false,
  setCartDrawerOpen: (isCartDrawerOpen) => set({ isCartDrawerOpen }),
}));
