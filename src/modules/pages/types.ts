import type { BlockNode, Page, PageId, SectionId } from '@/modules/core-types';

export interface CreatePageOptions {
  title: string;
  templateId?: string;
  sectionId?: SectionId | null;
}

export interface UpdatePageTitleOptions {
  pageId: PageId;
  title: string;
}

export interface PageEntry {
  id: PageId;
  title: string;
  updatedAt: number;
  sectionId: SectionId | null;
  displayOrder: number;
}

export interface IPagesService {
  createPage(options: CreatePageOptions): Promise<Page>;
  getPage(pageId: PageId): Promise<Page | null>;
  deletePage(pageId: PageId): Promise<void>;
  updatePageTitle(options: UpdatePageTitleOptions): Promise<Page>;
  listPages(): Promise<PageEntry[]>;
  listPageEntries(): Promise<PageEntry[]>;
  assignToSection(pageId: PageId, sectionId: SectionId | null): Promise<void>;
  savePageContent(pageId: PageId, blocks: BlockNode[]): Promise<void>;
  loadPageContent(pageId: PageId): Promise<BlockNode[]>;
  onPagesChanged(callback: () => void): () => void;
}

export class PageNotFoundError extends Error {
  constructor(id: string) { super(`Page not found: ${id}`); this.name = 'PageNotFoundError'; }
}
export class PageValidationError extends Error {
  constructor(message: string) { super(message); this.name = 'PageValidationError'; }
}
