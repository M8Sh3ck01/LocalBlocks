import type { PageEntry } from '@/modules/pages/types';

export interface ISearchService {
  setPageIndex(entries: PageEntry[]): void;
  search(query: string): PageEntry[];
}

export function createSearchService(): ISearchService {
  return new SearchService();
}

class SearchService implements ISearchService {
  private entries: PageEntry[] = [];

  setPageIndex(entries: PageEntry[]): void {
    this.entries = entries;
  }

  search(query: string): PageEntry[] {
    const q = query.toLowerCase().trim();
    if (!q) return [];

    return this.entries
      .filter((entry) => entry.title.toLowerCase().includes(q))
      .sort((a, b) => {
        // Boost exact matches or prefix matches
        const aTitle = a.title.toLowerCase();
        const bTitle = b.title.toLowerCase();
        if (aTitle === q) return -1;
        if (bTitle === q) return 1;
        if (aTitle.startsWith(q) && !bTitle.startsWith(q)) return -1;
        if (bTitle.startsWith(q) && !aTitle.startsWith(q)) return 1;
        return 0;
      });
  }
}
