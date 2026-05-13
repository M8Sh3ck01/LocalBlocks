import { create } from 'zustand';
import type { PageId } from '@/modules/core-types';

interface AppStore {
  activePageId: PageId | null;
  isSidebarOpen: boolean;
  isSaving: boolean;
  saveError: string | null;

  sidebarWidth: number;
  
  setActivePageId: (id: PageId | null) => void;
  toggleSidebar: () => void;
  setSidebarOpen: (open: boolean) => void;
  setIsSaving: (saving: boolean) => void;
  setSaveError: (error: string | null) => void;
  setSidebarWidth: (width: number) => void;
}

export const useAppStore = create<AppStore>((set) => ({
  activePageId: null,
  isSidebarOpen: true,
  isSaving: false,
  saveError: null,

  sidebarWidth: 260,
  
  setActivePageId: (id) => set({ activePageId: id }),
  toggleSidebar: () => set((s) => ({ isSidebarOpen: !s.isSidebarOpen })),
  setSidebarOpen: (open) => set({ isSidebarOpen: open }),
  setIsSaving: (saving) => set({ isSaving: saving }),
  setSaveError: (error) => set({ saveError: error }),
  setSidebarWidth: (width) => set({ sidebarWidth: width }),
}));
