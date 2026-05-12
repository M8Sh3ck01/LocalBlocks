# Document 2 — Module Contract Definitions

**Phase:** 1 — Architecture & Domain Modeling
**Status:** Draft for Approval

This document defines each module’s public interface, responsibilities, and cross-module dependencies. It does not specify implementation. Modules are built against these contracts.

## 1. storage Module

**Responsibility:** Owns all direct interaction with SQLite and the local file system for pages, templates, and media asset metadata. Provides atomic read/write operations. No other module touches the database or raw file I/O directly—only through this module.

### Public API:

```typescript
// storage/types.ts
export interface StorageConfig {
  workspacePath: string; // absolute path to workspace root
}

// storage/service.ts
export interface IStorageService {
  // Page operations
  createPage(page: Page): Promise<void>;
  getPage(pageId: PageId): Promise<Page | null>;
  updatePage(page: Page): Promise<void>; // full save, overwrites
  deletePage(pageId: PageId): Promise<void>;
  listPages(): Promise<Page[]>;

  // Template operations
  createTemplate(template: Template): Promise<void>;
  getTemplate(templateId: string): Promise<Template | null>;
  deleteTemplate(templateId: string): Promise<void>;
  listTemplates(): Promise<Template[]>;

  // Media asset metadata
  registerAsset(asset: MediaAsset): Promise<void>;
  getAsset(assetId: string): Promise<MediaAsset | null>;
  listAssets(): Promise<MediaAsset[]>;
  deleteAsset(assetId: string): Promise<void>; // also deletes file

  // Raw file operations for media (copy, delete)
  copyFileToWorkspace(sourcePath: string, destRelativePath: string): Promise<void>;
  deleteFile(relativePath: string): Promise<void>;
  getAbsolutePath(relativePath: string): string;

  // Audit Corrected Method:
  // Optional for v1: update only the blocks field of a page (for performance)
  updatePageBlocks(pageId: PageId, blocks: BlockNode[]): Promise<void>;
}

// Factory
export function createStorageService(config: StorageConfig): IStorageService;
```

**Dependencies:** None (leaf module).
**Error types:** `StorageError` (generic), `PageNotFoundError`, `TemplateNotFoundError`, `AssetNotFoundError`, `FileOperationError`.

## 2. pages Module

**Responsibility:** Manages page lifecycle, enforces page rules (deep-clone from template, title validation), and coordinates between storage and the editor state (Zustand store). This is the central orchestration module for page-related operations—the UI calls this, never storage directly.

### Public API:

```typescript
// pages/types.ts
export interface CreatePageOptions {
  title: string;
  templateId?: string; // if provided, clone that template's blocks
}

export interface UpdatePageTitleOptions {
  pageId: PageId;
  title: string;
}

// pages/service.ts
export interface IPagesService {
  createPage(options: CreatePageOptions): Promise<Page>;
  getPage(pageId: PageId): Promise<Page | null>;
  deletePage(pageId: PageId): Promise<void>;
  updatePageTitle(options: UpdatePageTitleOptions): Promise<Page>;
  listPages(): Promise<Page[]>; // returns page list without full block content
  savePageContent(pageId: PageId, blocks: BlockNode[]): Promise<void>;
  loadPageContent(pageId: PageId): Promise<BlockNode[]>;

  // Audit Corrected Method:
  // Subscribe to page list changes (e.g., for sidebar refresh)
  onPagesChanged(callback: () => void): () => void; // returns unsubscribe
}

// Factory
export function createPagesService(storage: IStorageService, templates: ITemplatesService): IPagesService;
```

**Dependencies:** `storage`, `templates` (for `createPage` with template).
**Error types:** `PageNotFoundError`, `TemplateNotFoundError`, `PageValidationError`.

## 3. templates Module

**Responsibility:** Manages template storage, providing the list of built-in and user templates. Built-in templates are loaded from bundled JSON, user templates from storage. The module handles the "save current page as template" action (deep-cloning blocks).

### Public API:

```typescript
// templates/service.ts
export interface ITemplatesService {
  getTemplate(id: string): Promise<Template>;
  listTemplates(): Promise<Template[]>;
  createTemplate(name: string, description: string | undefined, blocks: BlockNode[]): Promise<Template>;
  deleteTemplate(id: string): Promise<void>;
  // Utility: deep-clone blocks with new IDs (used by pages module)
  cloneBlocks(blocks: BlockNode[]): BlockNode[];
}

// Factory
export function createTemplatesService(storage: IStorageService): ITemplatesService;
```

**Dependencies:** `storage`.
**Error types:** `TemplateNotFoundError`.

## 4. media Module

**Responsibility:** Handles importing files into the workspace (copy from source, register asset), resolving relative paths to absolute for rendering, and cleanup. Provides a simple API for the editor to insert media.

### Public API:

```typescript
// media/service.ts
export interface IMediaService {
  // Import a file from an external path; returns the relative mediaPath.
  importFile(sourcePath: string): Promise<string>;
  // Delete a media asset and its file.
  deleteAsset(assetId: string): Promise<void>;
  // Resolve a relative path to an absolute path (for <img> src, etc.)
  getAbsolutePath(relativePath: string): string;
  // List all assets (for management, if needed)
  listAssets(): Promise<MediaAsset[]>;
}

// Factory
export function createMediaService(storage: IStorageService, workspacePath: string): IMediaService;
```

**Dependencies:** `storage`.
**Error types:** `FileImportError`, `AssetNotFoundError`.

## 5. editor-core Module

**Responsibility:** Wraps the BlockNote editor, providing a controlled React component and a programmatic API for the rest of the app to interact with the editor (get/set blocks, insert blocks, focus, etc.). This module owns the editor instance and its internal state synchronization.

### Public API:

```typescript
// editor-core/types.ts
export interface IEditorAPI {
  getBlocks(): BlockNode[];
  setBlocks(blocks: BlockNode[]): void;
  insertBlocks(blocks: BlockNode[], position: number): void;
  updateBlock(blockId: BlockId, updatedBlock: BlockNode): void;
  deleteBlock(blockId: BlockId): void;
  focus(): void;
}

// editor-core/EditorView.tsx
export interface EditorViewProps {
  apiRef: React.MutableRefObject<IEditorAPI | null>;
  onBlocksChanged: (blocks: BlockNode[]) => void; // debounced, for persistence
}

export const EditorView: React.FC<EditorViewProps>;
```

**Implementation Note:** The editor-core calls `onBlocksChanged` immediately. It is the responsibility of the pages module to debounce this before calling `storage`.
**Dependencies:** BlockNote library, `BlockNode` types (domain model).
**Error types:** `EditorNotInitializedError`.

## 6. clipboard Module

**Responsibility:** Implements the layered paste pipeline (HTML → normalized tree → semantic mapper → `BlockNode[]`, plus Markdown fallback and pattern inference). The editor-core calls this on paste events.

### Public API:

```typescript
// clipboard/service.ts
export interface IClipboardService {
  // Takes the DataTransfer from a paste event, returns blocks to insert.
  // Returns an empty array if clipboard content is unusable or yields no blocks.
  handlePaste(clipboardData: DataTransfer): Promise<BlockNode[]>;
}

// Factory
export function createClipboardService(mediaService: IMediaService): IClipboardService;
```

**Note:** The media service is injected to handle remote image download/copy when HTML contains `<img src>`.
**Dependencies:** `media` (for image import), DOM parser (browser/tauri).
**Error types:** `PasteParseError`.

## 7. sidebar Module

**Responsibility:** Manages the UI state of the sidebar (open/closed) and provides a page list for rendering. It consumes page list from `pages` module. It’s a thin stateful module that also exposes actions.

### Public API:

```typescript
// sidebar/service.ts (or just zustand store)
export interface ISidebarService {
  isOpen: boolean;
  toggle(): void;
  setOpen(open: boolean): void;
  // Page list (derived from pages module, cached)
  pageEntries: PageEntry[];
  refreshPageList(): Promise<void>;
}

export type PageEntry = {
  id: PageId;
  title: string;
  updatedAt: number;
};

export function createSidebarStore(pagesService: IPagesService): ISidebarService;
```

**Dependencies:** `pages` module.
**Error types:** None specific.

## 8. search Module

**Responsibility:** Implements the quick-switcher (Ctrl+K) functionality: fuzzy searching over page titles and providing navigation actions. In v1, it operates entirely in-memory on the page list from `pages`.

### Public API:

```typescript
// search/service.ts
export interface ISearchService {
  search(query: string): PageEntry[];
  // Callback to change the active page
  onSelect: (pageId: PageId) => void;
  // Set the list of all pages (called once on load, then on changes)
  setPageIndex(entries: PageEntry[]): void;
}

export function createSearchService(): ISearchService;
```

**Dependencies:** None (pure logic, operates on provided `PageEntry[]`).
**Error types:** None.

## Module Dependency Graph (Simplified)

*   `storage` — independent
*   `templates` → `storage`
*   `media` → `storage`
*   `pages` → `storage`, `templates`
*   `search` — independent (pure)
*   `clipboard` → `media`
*   `editor-core` — independent (uses domain types, wraps BlockNote)
*   `sidebar` → `pages`

---
**Approval Check:** Are these module responsibilities and interfaces correct and complete for v1?
