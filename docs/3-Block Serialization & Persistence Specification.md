# Document 3 — Block Serialization & Persistence Specification

**Phase:** 1 — Architecture & Domain Modeling
**Status:** Draft for Approval

This document defines how domain objects (pages, templates, media assets) are stored locally and how block content is serialized into a format suitable for the SQLite database and file system.

## 1. Storage Architecture

The workspace is a self-contained folder containing:

```text
WorkspaceRoot/
├── data.db          # SQLite database
├── media/           # All media files (images, videos, attachments)
└── templates/       # (optional) Built-in template JSON files shipped with the app
```

All paths inside block content are relative to `WorkspaceRoot/`. Example: an image block’s `mediaPath` is `media/uuid-abc.jpg`, not an absolute path.

## 2. SQLite Schema

### 2.1 `pages` table

```sql
CREATE TABLE pages (
    id           TEXT PRIMARY KEY,          -- UUID v4
    title        TEXT NOT NULL,
    created_at   INTEGER NOT NULL,          -- Unix timestamp (ms)
    updated_at   INTEGER NOT NULL,
    content_json TEXT NOT NULL              -- JSON string: serialized BlockNode[]
);
```

`content_json` holds the full page content as a JSON array of our `BlockNode` discriminated union. The array is the exact `page.blocks` value.

### 2.2 `templates` table

```sql
CREATE TABLE templates (
    id           TEXT PRIMARY KEY,
    name         TEXT NOT NULL,
    description  TEXT DEFAULT '',
    is_built_in  INTEGER NOT NULL DEFAULT 0, -- 0 = user, 1 = built-in
    created_at   INTEGER NOT NULL,
    content_json TEXT NOT NULL               -- JSON string: serialized BlockNode[]
);
```

Built-in templates are stored in the app’s resources (e.g., `resources/templates/`) and loaded into this table on first launch or reset; they are never edited, only read.

### 2.3 `media_assets` table

```sql
CREATE TABLE media_assets (
    id              TEXT PRIMARY KEY,
    original_name   TEXT NOT NULL,
    mime_type       TEXT NOT NULL,
    relative_path   TEXT NOT NULL UNIQUE,   -- e.g. 'media/uuid.png'
    size_bytes      INTEGER NOT NULL,
    created_at      INTEGER NOT NULL
);
```

Used for metadata; the actual file exists at `<workspace>/<relative_path>`.

## 3. Block Serialization Format

Our `BlockNode` type (Discriminated Union) is serialized directly into JSON using standard `JSON.stringify`. The resulting JSON structure is:

```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "type": "heading",
    "props": {
      "level": 2,
      "text": [
        { "text": "Introduction", "formats": { "bold": true } }
      ]
    }
  },
  {
    "id": "550e8400-e29b-41d4-a716-446655440001",
    "type": "bulletListItem",
    "props": {
      "text": [ { "text": "Point one" } ],
      "children": [
        {
          "id": "...",
          "type": "bulletListItem",
          "props": { "text": [ { "text": "sub point" } ] }
        }
      ]
    }
  },
  {
    "id": "...",
    "type": "image",
    "props": {
      "mediaPath": "media/uuid-image.jpg",
      "caption": [ { "text": "A caption" } ]
    }
  }
]
```

**Rules:**
*   `id` is always present.
*   `type` discriminates the variant.
*   `props` contains type-specific fields.
*   `children` (where applicable) is a nested array of `BlockNode` objects.
*   `text` is an array of `StyledText` objects; empty array is not allowed for text-containing blocks (constraint: at least one element with `text: ""` if needed).
*   `formats` may be omitted if empty to save space.

**Serialization/Deserialization:**
*   **Serialize:** `JSON.stringify(page.blocks)` → stored in `content_json`.
*   **Deserialize:** `JSON.parse(content_json)`, then validate against `BlockNode[]` type.
*   **File attachments / media:** only the relative path is stored; the file is managed separately.

## 4. Persistence Flow

### 4.1 Auto-Save
*   The `editor-core` fires `onBlocksChanged` on every change.
*   The `pages` service receives these changes and uses a trailing debounce of 500ms.
*   If no further changes occur within 500ms, it calls `storage.updatePage` (or `updatePageBlocks` if implemented).
*   **On page switch:** any pending unsaved changes are saved immediately (cancel debounce, flush).
*   **On app close:** flush save synchronously (via Tauri’s `window.onCloseRequested`).

### 4.2 Page Load
*   User clicks a page → `pagesService.loadPageContent(id)` is called.
*   **Implementation:**
    1.  `storage.getPage(id)` → read row from DB.
    2.  Parse `content_json` into `BlockNode[]`.
    3.  Pass blocks to `editor.setBlocks(blocks)`.
*   If parsing fails (corrupted data), we return an empty `[]` and log the error; the page appears empty.

### 4.3 Page Creation
*   `pagesService.createPage(options)`:
    *   If `templateId` provided: use `templates.cloneBlocks(template.blocks)` to get deep-cloned blocks with new UUIDs.
    *   Else: create a single empty paragraph block as the initial content: `[{ id: uuid(), type: 'paragraph', props: { text: [{ text: '' }] } }]`.
    *   Insert a new row into `pages` table with the serialized blocks.

## 5. Media Persistence

When a media file is imported via `mediaService.importFile(sourcePath)`:
1.  Generate UUID for asset.
2.  Copy file from `sourcePath` to `<workspace>/media/<uuid>.<ext>` (preserving extension).
3.  Create `MediaAsset` record with relative path.
4.  Return `media/<uuid>.<ext>` as the `mediaPath` to be stored in the block.
*   No automatic cleanup of unused assets in v1 (it’s offline and user-managed).

## 6. Error Recovery

*   Since we’re local-only with a single user, there’s no conflict resolution.
*   If the app crashes mid-write, the SQLite WAL mode ensures we don’t corrupt the database; we’ll enable WAL.
*   On next launch, load the last state from DB; any unsaved changes from the crashing session are lost (acceptable for v1).

---
**Approval Check:** Is this persistence and serialization approach correct for v1?

Once approved, we proceed to Document 4 — Workspace & File System Layout Specification.
