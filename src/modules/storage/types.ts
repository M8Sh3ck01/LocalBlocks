import type { Page, PageId, Template, MediaAsset, Section, SectionId } from '@/modules/core-types';
import type { PageEntry } from '@/modules/pages/types';
import type { BlockNode } from '@/modules/core-types';

export interface StorageConfig {
  workspacePath: string;
  databaseUrl?: string;
}

export type SqlValue = string | number | null;

export interface SqliteDatabaseAdapter {
  execute(query: string, bindValues?: SqlValue[]): Promise<unknown>;
  select<T>(query: string, bindValues?: SqlValue[]): Promise<T>;
}

export type LoadSqliteDatabase = () => Promise<SqliteDatabaseAdapter>;

export interface IStorageService {
  createPage(page: Page): Promise<void>;
  getPage(pageId: PageId): Promise<Page | null>;
  updatePage(page: Page): Promise<void>;
  updatePageBlocks(pageId: PageId, blocks: BlockNode[]): Promise<void>;
  deletePage(pageId: PageId): Promise<void>;
  listPages(): Promise<Page[]>;

  // Section operations
  createSection(section: Section): Promise<void>;
  getSection(sectionId: SectionId): Promise<Section | null>;
  updateSection(section: Section): Promise<void>;
  deleteSection(sectionId: SectionId): Promise<void>;
  listSections(): Promise<Section[]>;

  // Updated page operations
  listPageEntries(): Promise<PageEntry[]>;
  assignPageToSection(pageId: PageId, sectionId: SectionId | null): Promise<void>;
  updatePageDisplayOrder(pageId: PageId, displayOrder: number): Promise<void>;
  updateSectionDisplayOrder(sectionId: SectionId, displayOrder: number): Promise<void>;

  createTemplate(template: Template): Promise<void>;
  getTemplate(templateId: string): Promise<Template | null>;
  deleteTemplate(templateId: string): Promise<void>;
  listTemplates(): Promise<Template[]>;

  registerAsset(asset: MediaAsset): Promise<void>;
  getAsset(assetId: string): Promise<MediaAsset | null>;
  listAssets(): Promise<MediaAsset[]>;
  deleteAsset(assetId: string): Promise<void>;

  copyFileToWorkspace(sourcePath: string, destRelativePath: string): Promise<void>;
  deleteFile(relativePath: string): Promise<void>;
  getAbsolutePath(relativePath: string): string;
}

export class StorageError extends Error { constructor(message: string) { super(message); this.name = 'StorageError'; } }
export class PageNotFoundError extends StorageError { constructor(id: string) { super(`Page not found: ${id}`); } }
export class TemplateNotFoundError extends StorageError { constructor(id: string) { super(`Template not found: ${id}`); } }
export class AssetNotFoundError extends StorageError { constructor(id: string) { super(`Asset not found: ${id}`); } }
export class FileOperationError extends StorageError { constructor(message: string) { super(message); } }
