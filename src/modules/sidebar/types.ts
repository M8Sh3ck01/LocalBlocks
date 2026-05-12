import type { PageEntry } from '@/modules/pages';

export interface ISidebarStore {
  isOpen: boolean;
  pageEntries: PageEntry[];
  toggle(): void;
  setOpen(open: boolean): void;
  refreshPageList(): Promise<void>;
}
