import { create } from 'zustand';
import type { PageId } from '@/modules/core-types';

interface AppStore {
  activePageId: PageId | null;
  isSidebarOpen: boolean;
  isSaving: boolean;
  saveError: string | null;

  setActivePageId: (id: PageId | null) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setIsSaving: (saving: boolean) => void;
  setSaveError: (error: string | null) => void;
}

export const useAppStore = create<AppStore>((set) => ({
  activePageId: null,
  isSidebarOpen: true,
  isSaving: false,
  saveError: null,

  setActivePageId: (id) => set({ activePageId: id }),
  toggleSidebar: () => set((s) => ({ isSidebarOpen: !s.isSidebarOpen })),
  setSidebarOpen: (open) => set({ isSidebarOpen: open }),
  setIsSaving: (saving) => set({ isSaving: saving }),
  setSaveError: (error) => set({ saveError: error }),
}));
