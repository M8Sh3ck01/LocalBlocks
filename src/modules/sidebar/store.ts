import { create } from 'zustand';
import type { PageId } from '@/modules/core-types';
import type { PageEntry } from '@/modules/pages/types';

interface SidebarStore {
  pageEntries: PageEntry[];
  collapsedPages: Set<PageId>;
  isLoading: boolean;

  setPageEntries: (entries: PageEntry[]) => void;
  togglePageCollapse: (pageId: PageId) => void;
  setLoading: (loading: boolean) => void;
}

export const useSidebarStore = create<SidebarStore>((set) => ({
  pageEntries: [],
  collapsedPages: new Set(),
  isLoading: false,

  setPageEntries: (entries) => set({ pageEntries: entries }),
  togglePageCollapse: (pageId) =>
    set((s) => {
      const next = new Set(s.collapsedPages);
      if (next.has(pageId)) {
        next.delete(pageId);
      } else {
        next.add(pageId);
      }
      return { collapsedPages: next };
    }),
  setLoading: (loading) => set({ isLoading: loading }),
}));
