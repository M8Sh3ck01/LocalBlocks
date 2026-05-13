import { create } from 'zustand';
import type { Section, SectionId } from '@/modules/core-types';
import type { PageEntry } from '@/modules/pages/types';

interface SidebarStore {
  sections: Section[];
  pageEntries: PageEntry[];
  collapsedSections: Set<SectionId>;
  isLoading: boolean;

  setSections: (sections: Section[]) => void;
  setPageEntries: (entries: PageEntry[]) => void;
  toggleSectionCollapse: (sectionId: SectionId) => void;
  setLoading: (loading: boolean) => void;
}

export const useSidebarStore = create<SidebarStore>((set) => ({
  sections: [],
  pageEntries: [],
  collapsedSections: new Set(),
  isLoading: false,

  setSections: (sections) => set({ sections }),
  setPageEntries: (entries) => set({ pageEntries: entries }),
  toggleSectionCollapse: (sectionId) =>
    set((s) => {
      const next = new Set(s.collapsedSections);
      if (next.has(sectionId)) {
        next.delete(sectionId);
      } else {
        next.add(sectionId);
      }
      return { collapsedSections: next };
    }),
  setLoading: (loading) => set({ isLoading: loading }),
}));
