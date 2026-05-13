import type { BlockNode, MediaAsset, Page, PageId, Section, SectionId, Template } from '@/modules/core-types';
import type { PageEntry } from '@/modules/pages/types';
import {
  FileOperationError,
  PageNotFoundError,
  StorageError,
  type IStorageService,
  type LoadSqliteDatabase,
  type SqliteDatabaseAdapter,
  type SqlValue,
  type StorageConfig,
} from './types';

type PageRow = {
  id: string;
  title: string;
  created_at: number;
  updated_at: number;
  content_json: string;
  section_id: string | null;
  display_order: number;
};

type TemplateRow = {
  id: string;
  name: string;
  description: string | null;
  is_built_in: number;
  created_at: number;
  content_json: string;
};

type AssetRow = {
  id: string;
  original_name: string;
  mime_type: string;
  relative_path: string;
  size_bytes: number;
  created_at: number;
};

type SectionRow = {
  id: string;
  name: string;
  display_order: number;
  created_at: number;
};

type PageEntryRow = {
  id: string;
  title: string;
  updated_at: number;
  section_id: string | null;
  display_order: number;
};

const DEFAULT_DATABASE_URL = 'sqlite:localblocks.db';

const schemaStatements = [
  `CREATE TABLE IF NOT EXISTS pages (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    content_json TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS templates (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT DEFAULT '',
    is_built_in INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL,
    content_json TEXT NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS media_assets (
    id TEXT PRIMARY KEY,
    original_name TEXT NOT NULL,
    mime_type TEXT NOT NULL,
    relative_path TEXT NOT NULL UNIQUE,
    size_bytes INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value_json TEXT NOT NULL,
    updated_at INTEGER NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS sections (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL
  )`,
  'PRAGMA journal_mode = WAL',
];

export function createStorageService(config: StorageConfig): IStorageService {
  return createTauriSqlStorageService(config);
}

export function createMemoryStorageService(config: StorageConfig): IStorageService {
  return new MemoryStorageService(config);
}

export function createNativeSqliteStorageService(
  config: StorageConfig,
  loadDatabase: LoadSqliteDatabase,
): IStorageService {
  return new SqlStorageService(config, loadDatabase);
}

export function createTauriSqlStorageService(config: StorageConfig): IStorageService {
  return createNativeSqliteStorageService(config, async () => {
    const Database = (await import('@tauri-apps/plugin-sql')).default;
    return Database.load(config.databaseUrl ?? DEFAULT_DATABASE_URL);
  });
}

export const createSqlStorageServiceForTest = createNativeSqliteStorageService;

class SqlStorageService implements IStorageService {
  private dbPromise: Promise<SqliteDatabaseAdapter> | null = null;

  constructor(
    private readonly config: StorageConfig,
    private readonly loadDatabase: LoadSqliteDatabase,
  ) {}

  async createPage(page: Page): Promise<void> {
    const db = await this.db();
    await db.execute(
      `INSERT INTO pages (id, title, created_at, updated_at, content_json, section_id, display_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        page.id,
        page.title,
        page.createdAt,
        page.updatedAt,
        serializeBlocks(page.blocks),
        page.sectionId,
        page.displayOrder,
      ],
    );
  }

  async getPage(pageId: PageId): Promise<Page | null> {
    const rows = await this.selectPages('SELECT * FROM pages WHERE id = $1', [pageId]);
    return rows[0] ? pageFromRow(rows[0]) : null;
  }

  async updatePage(page: Page): Promise<void> {
    const db = await this.db();
    const existing = await this.getPage(page.id);
    if (!existing) throw new PageNotFoundError(page.id);

    await db.execute(
      `UPDATE pages
       SET title = $1, created_at = $2, updated_at = $3, content_json = $4, section_id = $5, display_order = $6
       WHERE id = $7`,
      [
        page.title,
        page.createdAt,
        page.updatedAt,
        serializeBlocks(page.blocks),
        page.sectionId,
        page.displayOrder,
        page.id,
      ],
    );
  }

  async updatePageBlocks(pageId: PageId, blocks: BlockNode[]): Promise<void> {
    const db = await this.db();
    const existing = await this.getPage(pageId);
    if (!existing) throw new PageNotFoundError(pageId);

    await db.execute(
      'UPDATE pages SET updated_at = $1, content_json = $2 WHERE id = $3',
      [Date.now(), serializeBlocks(blocks), pageId],
    );
  }

  async deletePage(pageId: PageId): Promise<void> {
    const db = await this.db();
    await db.execute('DELETE FROM pages WHERE id = $1', [pageId]);
  }

  async listPages(): Promise<Page[]> {
    const rows = await this.selectPages('SELECT * FROM pages ORDER BY updated_at DESC');
    return rows.map(pageFromRow);
  }

  // Section operations
  async createSection(section: Section): Promise<void> {
    const db = await this.db();
    await db.execute(
      'INSERT INTO sections (id, name, display_order, created_at) VALUES ($1, $2, $3, $4)',
      [section.id, section.name, section.displayOrder, section.createdAt],
    );
  }

  async getSection(sectionId: SectionId): Promise<Section | null> {
    const db = await this.db();
    const rows = await db.select<SectionRow[]>('SELECT * FROM sections WHERE id = $1', [sectionId]);
    return rows[0] ? sectionFromRow(rows[0]) : null;
  }

  async updateSection(section: Section): Promise<void> {
    const db = await this.db();
    await db.execute(
      'UPDATE sections SET name = $1, display_order = $2 WHERE id = $3',
      [section.name, section.displayOrder, section.id],
    );
  }

  async deleteSection(sectionId: SectionId): Promise<void> {
    const db = await this.db();
    // Due to ON DELETE SET NULL migration, pages will automatically be ungrouped
    await db.execute('DELETE FROM sections WHERE id = $1', [sectionId]);
  }

  async listSections(): Promise<Section[]> {
    const db = await this.db();
    const rows = await db.select<SectionRow[]>('SELECT * FROM sections ORDER BY display_order ASC, created_at ASC');
    return rows.map(sectionFromRow);
  }

  // Updated page operations
  async listPageEntries(): Promise<PageEntry[]> {
    const db = await this.db();
    const rows = await db.select<PageEntryRow[]>(
      'SELECT id, title, updated_at, section_id, display_order FROM pages ORDER BY display_order ASC, updated_at DESC',
    );
    return rows.map(pageEntryFromRow);
  }

  async assignPageToSection(pageId: PageId, sectionId: SectionId | null): Promise<void> {
    const db = await this.db();
    await db.execute('UPDATE pages SET section_id = $1 WHERE id = $2', [sectionId, pageId]);
  }

  async updatePageDisplayOrder(pageId: PageId, displayOrder: number): Promise<void> {
    const db = await this.db();
    await db.execute('UPDATE pages SET display_order = $1 WHERE id = $2', [displayOrder, pageId]);
  }

  async updateSectionDisplayOrder(sectionId: SectionId, displayOrder: number): Promise<void> {
    const db = await this.db();
    await db.execute('UPDATE sections SET display_order = $1 WHERE id = $2', [displayOrder, sectionId]);
  }

  async createTemplate(template: Template): Promise<void> {
    const db = await this.db();
    await db.execute(
      `INSERT INTO templates (id, name, description, is_built_in, created_at, content_json)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        template.id,
        template.name,
        template.description ?? '',
        template.isBuiltIn ? 1 : 0,
        template.createdAt,
        serializeBlocks(template.blocks),
      ],
    );
  }

  async getTemplate(templateId: string): Promise<Template | null> {
    const rows = await this.selectTemplates('SELECT * FROM templates WHERE id = $1', [templateId]);
    return rows[0] ? templateFromRow(rows[0]) : null;
  }

  async deleteTemplate(templateId: string): Promise<void> {
    const db = await this.db();
    await db.execute('DELETE FROM templates WHERE id = $1', [templateId]);
  }

  async listTemplates(): Promise<Template[]> {
    const rows = await this.selectTemplates('SELECT * FROM templates ORDER BY name ASC');
    return rows.map(templateFromRow);
  }

  async registerAsset(asset: MediaAsset): Promise<void> {
    const db = await this.db();
    await db.execute(
      `INSERT INTO media_assets (id, original_name, mime_type, relative_path, size_bytes, created_at)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        asset.id,
        asset.originalFileName,
        asset.mimeType,
        asset.relativePath,
        asset.sizeBytes,
        asset.createdAt,
      ],
    );
  }

  async getAsset(assetId: string): Promise<MediaAsset | null> {
    const rows = await this.selectAssets('SELECT * FROM media_assets WHERE id = $1', [assetId]);
    return rows[0] ? assetFromRow(rows[0]) : null;
  }

  async listAssets(): Promise<MediaAsset[]> {
    const rows = await this.selectAssets('SELECT * FROM media_assets ORDER BY created_at DESC');
    return rows.map(assetFromRow);
  }

  async deleteAsset(assetId: string): Promise<void> {
    const db = await this.db();
    await db.execute('DELETE FROM media_assets WHERE id = $1', [assetId]);
  }

  async copyFileToWorkspace(): Promise<void> {
    throw new FileOperationError('Raw file copy is not implemented in the frontend storage service yet');
  }

  async deleteFile(): Promise<void> {
    throw new FileOperationError('Raw file deletion is not implemented in the frontend storage service yet');
  }

  getAbsolutePath(relativePath: string): string {
    return joinWorkspacePath(this.config.workspacePath, relativePath);
  }

  private async db(): Promise<SqliteDatabaseAdapter> {
    if (!this.dbPromise) {
      this.dbPromise = this.loadDatabase().then(async (db) => {
        // Initial schema
        for (const statement of schemaStatements) {
          await db.execute(statement);
        }

        // Migration: Add columns to pages if they don't exist
        const columns = await db.select<{ name: string }[]>('PRAGMA table_info(pages)');
        const hasSectionId = columns.some((c) => c.name === 'section_id');
        const hasDisplayOrder = columns.some((c) => c.name === 'display_order');

        if (!hasSectionId) {
          await db.execute('ALTER TABLE pages ADD COLUMN section_id TEXT REFERENCES sections(id) ON DELETE SET NULL');
        }
        if (!hasDisplayOrder) {
          await db.execute('ALTER TABLE pages ADD COLUMN display_order INTEGER NOT NULL DEFAULT 0');
        }

        return db;
      });
    }

    return this.dbPromise;
  }

  private async selectPages(query: string, bindValues?: SqlValue[]): Promise<PageRow[]> {
    const db = await this.db();
    return db.select<PageRow[]>(query, bindValues);
  }

  private async selectTemplates(query: string, bindValues?: SqlValue[]): Promise<TemplateRow[]> {
    const db = await this.db();
    return db.select<TemplateRow[]>(query, bindValues);
  }

  private async selectAssets(query: string, bindValues?: SqlValue[]): Promise<AssetRow[]> {
    const db = await this.db();
    return db.select<AssetRow[]>(query, bindValues);
  }
}

class MemoryStorageService implements IStorageService {
  private readonly pages = new Map<PageId, Page>();
  private readonly sections = new Map<SectionId, Section>();
  private readonly templates = new Map<string, Template>();
  private readonly assets = new Map<string, MediaAsset>();

  constructor(private readonly config: StorageConfig) {}

  async createPage(page: Page): Promise<void> {
    this.pages.set(page.id, clonePage(page));
  }

  async getPage(pageId: PageId): Promise<Page | null> {
    const page = this.pages.get(pageId);
    return page ? clonePage(page) : null;
  }

  async updatePage(page: Page): Promise<void> {
    if (!this.pages.has(page.id)) throw new PageNotFoundError(page.id);
    this.pages.set(page.id, clonePage(page));
  }

  async updatePageBlocks(pageId: PageId, blocks: BlockNode[]): Promise<void> {
    const page = this.pages.get(pageId);
    if (!page) throw new PageNotFoundError(pageId);
    this.pages.set(pageId, { ...page, updatedAt: Date.now(), blocks: cloneBlocks(blocks) });
  }

  async deletePage(pageId: PageId): Promise<void> {
    this.pages.delete(pageId);
  }

  async listPages(): Promise<Page[]> {
    return [...this.pages.values()]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .map(clonePage);
  }

  async createSection(section: Section): Promise<void> {
    this.sections.set(section.id, { ...section });
  }

  async getSection(sectionId: SectionId): Promise<Section | null> {
    const section = this.sections.get(sectionId);
    return section ? { ...section } : null;
  }

  async updateSection(section: Section): Promise<void> {
    this.sections.set(section.id, { ...section });
  }

  async deleteSection(sectionId: SectionId): Promise<void> {
    this.sections.delete(sectionId);
    // Ungroup pages
    for (const page of this.pages.values()) {
      if (page.sectionId === sectionId) {
        page.sectionId = null;
      }
    }
  }

  async listSections(): Promise<Section[]> {
    return [...this.sections.values()]
      .sort((a, b) => (a.displayOrder - b.displayOrder) || (a.createdAt - b.createdAt));
  }

  async listPageEntries(): Promise<PageEntry[]> {
    return [...this.pages.values()]
      .sort((a, b) => (a.displayOrder - b.displayOrder) || (b.updatedAt - a.updatedAt))
      .map((p) => ({
        id: p.id,
        title: p.title,
        updatedAt: p.updatedAt,
        sectionId: p.sectionId,
        displayOrder: p.displayOrder,
      }));
  }

  async assignPageToSection(pageId: PageId, sectionId: SectionId | null): Promise<void> {
    const page = this.pages.get(pageId);
    if (page) page.sectionId = sectionId;
  }

  async updatePageDisplayOrder(pageId: PageId, displayOrder: number): Promise<void> {
    const page = this.pages.get(pageId);
    if (page) page.displayOrder = displayOrder;
  }

  async updateSectionDisplayOrder(sectionId: SectionId, displayOrder: number): Promise<void> {
    const section = this.sections.get(sectionId);
    if (section) section.displayOrder = displayOrder;
  }

  async createTemplate(template: Template): Promise<void> {
    this.templates.set(template.id, cloneTemplate(template));
  }

  async getTemplate(templateId: string): Promise<Template | null> {
    const template = this.templates.get(templateId);
    return template ? cloneTemplate(template) : null;
  }

  async deleteTemplate(templateId: string): Promise<void> {
    this.templates.delete(templateId);
  }

  async listTemplates(): Promise<Template[]> {
    return [...this.templates.values()]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(cloneTemplate);
  }

  async registerAsset(asset: MediaAsset): Promise<void> {
    this.assets.set(asset.id, { ...asset });
  }

  async getAsset(assetId: string): Promise<MediaAsset | null> {
    const asset = this.assets.get(assetId);
    return asset ? { ...asset } : null;
  }

  async listAssets(): Promise<MediaAsset[]> {
    return [...this.assets.values()]
      .sort((a, b) => b.createdAt - a.createdAt)
      .map((asset) => ({ ...asset }));
  }

  async deleteAsset(assetId: string): Promise<void> {
    this.assets.delete(assetId);
  }

  async copyFileToWorkspace(): Promise<void> {
    throw new FileOperationError('Raw file copy is not implemented in memory storage');
  }

  async deleteFile(): Promise<void> {
    throw new FileOperationError('Raw file deletion is not implemented in memory storage');
  }

  getAbsolutePath(relativePath: string): string {
    return joinWorkspacePath(this.config.workspacePath, relativePath);
  }
}

function serializeBlocks(blocks: BlockNode[]): string {
  return JSON.stringify(blocks);
}

function parseBlocks(json: string, owner: string): BlockNode[] {
  try {
    const parsed = JSON.parse(json);
    if (!Array.isArray(parsed)) {
      throw new StorageError(`${owner} content_json is not an array`);
    }
    return parsed as BlockNode[];
  } catch (error) {
    if (error instanceof StorageError) throw error;
    throw new StorageError(`Failed to parse ${owner} content_json`);
  }
}

function pageFromRow(row: PageRow): Page {
  return {
    id: row.id,
    title: row.title,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    blocks: parseBlocks(row.content_json, `page ${row.id}`),
    sectionId: row.section_id,
    displayOrder: row.display_order,
  };
}

function pageEntryFromRow(row: PageEntryRow): PageEntry {
  return {
    id: row.id,
    title: row.title,
    updatedAt: row.updated_at,
    sectionId: row.section_id,
    displayOrder: row.display_order,
  };
}

function sectionFromRow(row: SectionRow): Section {
  return {
    id: row.id,
    name: row.name,
    displayOrder: row.display_order,
    createdAt: row.created_at,
  };
}

function templateFromRow(row: TemplateRow): Template {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? undefined,
    createdAt: row.created_at,
    isBuiltIn: row.is_built_in === 1,
    blocks: parseBlocks(row.content_json, `template ${row.id}`),
  };
}

function assetFromRow(row: AssetRow): MediaAsset {
  return {
    id: row.id,
    originalFileName: row.original_name,
    mimeType: row.mime_type,
    relativePath: row.relative_path,
    sizeBytes: row.size_bytes,
    createdAt: row.created_at,
  };
}

function cloneBlocks(blocks: BlockNode[]): BlockNode[] {
  return JSON.parse(JSON.stringify(blocks)) as BlockNode[];
}

function clonePage(page: Page): Page {
  return { ...page, blocks: cloneBlocks(page.blocks) };
}

function cloneTemplate(template: Template): Template {
  return { ...template, blocks: cloneBlocks(template.blocks) };
}

function joinWorkspacePath(workspacePath: string, relativePath: string): string {
  const normalizedWorkspace = workspacePath.replace(/[\\/]$/, '');
  const normalizedRelative = relativePath.replace(/^[\\/]/, '');
  return `${normalizedWorkspace}/${normalizedRelative}`.replace(/\\/g, '/');
}
