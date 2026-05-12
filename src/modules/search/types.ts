import type { PageEntry } from '@/modules/pages'; 

export interface ISearchService {
  search(query: string): PageEntry[];
  onSelect: (pageId: string) => void;
  setPageIndex(entries: PageEntry[]): void;
}
