import type { BlockNode, Page, PageId, SectionId, Template } from '@/modules/core-types';
import type { IStorageService } from '@/modules/storage';
import {
  PageNotFoundError,
  PageValidationError,
  type CreatePageOptions,
  type IPagesService,
  type PageEntry,
  type UpdatePageTitleOptions,
} from './types';

type TemplatesLike = {
  getTemplate(id: string): Promise<Template>;
  cloneBlocks(blocks: BlockNode[]): BlockNode[];
};

export function createPagesService(
  storage: IStorageService,
  templates?: TemplatesLike,
): IPagesService {
  return new PagesService(storage, templates);
}

class PagesService implements IPagesService {
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly storage: IStorageService,
    private readonly templates?: TemplatesLike,
  ) {}

  async createPage(options: CreatePageOptions): Promise<Page> {
    const title = normalizeTitle(options.title);
    const now = Date.now();
    const blocks = await this.initialBlocks(options.templateId);
    const page: Page = {
      id: createId(),
      title,
      createdAt: now,
      updatedAt: now,
      blocks,
      sectionId: options.sectionId ?? null,
      displayOrder: 0,
    };

    await this.storage.createPage(page);
    this.emitChanged();
    return page;
  }

  async getPage(pageId: PageId): Promise<Page | null> {
    return this.storage.getPage(pageId);
  }

  async deletePage(pageId: PageId): Promise<void> {
    await this.storage.deletePage(pageId);
    this.emitChanged();
  }

  async updatePageTitle(options: UpdatePageTitleOptions): Promise<Page> {
    const page = await this.storage.getPage(options.pageId);
    if (!page) throw new PageNotFoundError(options.pageId);

    const updated: Page = {
      ...page,
      title: normalizeTitle(options.title),
      updatedAt: Date.now(),
    };

    await this.storage.updatePage(updated);
    this.emitChanged();
    return updated;
  }

  async listPages(): Promise<PageEntry[]> {
    return this.storage.listPageEntries();
  }

  async listPageEntries(): Promise<PageEntry[]> {
    return this.storage.listPageEntries();
  }

  async assignToSection(pageId: PageId, sectionId: SectionId | null): Promise<void> {
    await this.storage.assignPageToSection(pageId, sectionId);
    this.emitChanged();
  }

  async savePageContent(pageId: PageId, blocks: BlockNode[]): Promise<void> {
    await this.storage.updatePageBlocks(pageId, blocks);
    this.emitChanged();
  }

  async loadPageContent(pageId: PageId): Promise<BlockNode[]> {
    const page = await this.storage.getPage(pageId);
    if (!page) throw new PageNotFoundError(pageId);
    return page.blocks;
  }

  onPagesChanged(callback: () => void): () => void {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  private async initialBlocks(templateId?: string): Promise<BlockNode[]> {
    if (!templateId) return createEmptyPageBlocks();
    if (!this.templates) {
      throw new PageValidationError('Cannot create a page from a template without a templates service');
    }

    const template = await this.templates.getTemplate(templateId);
    return this.templates.cloneBlocks(template.blocks);
  }

  private emitChanged(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}

export function createEmptyPageBlocks(): BlockNode[] {
  return [
    {
      id: createId(),
      type: 'paragraph',
      props: {
        text: [{ text: '' }],
      },
    },
  ];
}

function normalizeTitle(title: string): string {
  const normalized = title.trim();
  if (!normalized) throw new PageValidationError('Page title cannot be empty');
  return normalized;
}

function createId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `id-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
