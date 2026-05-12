# Document 4 — Workspace & File System Layout Specification

**Phase:** 1 — Architecture & Domain Modeling
**Status:** Draft for Approval

This document defines the exact location and structure of the workspace on the user’s local disk, how the application initializes it, and the rules for file storage and referencing.

## 1. Default Workspace Location

The workspace is a self-contained directory. By default, it is created under the user’s documents directory:

| Platform | Path |
| :--- | :--- |
| **Windows** | `%USERPROFILE%\Documents\LocalBlocks` |
| **macOS** | `~/Documents/LocalBlocks` |
| **Linux** | `~/Documents/LocalBlocks` |

The user may choose a custom location during setup (future). For v1, we use this default path.

## 2. Workspace Directory Structure

```text
LocalBlocks/
├── data.db          # SQLite database (all content)
├── media/           # All imported media files
└── templates/       # Built-in templates (shipped with app)
    ├── meeting-notes.json
    ├── journal-entry.json
    └── ...
```

*   `data.db` is a single SQLite file containing pages, user templates, and media asset metadata.
*   `media/` holds all user-imported files. Filenames are UUID-based to avoid collisions (e.g., `a1b2c3d4.jpg`).
*   `templates/` contains JSON files for built-in templates. These are shipped with the application binary and copied (or symlinked) into the workspace on first launch. They are read-only; user-created templates are stored only in `data.db`.

**Note:** There is no separate `config.json` file. Configuration (like sidebar state and last opened page) is stored in the SQLite database as a key-value store or as a single row in a `settings` table. We'll define the `settings` table in implementation, but it's internal to the `storage` module. The workspace layout remains as above.

## 3. First-Run Initialization

On first launch, the application performs the following steps:
1.  Check if the default workspace directory exists.
2.  If not, create it and subdirectories `media/` and `templates/`.
3.  Copy the bundled built-in template JSON files into the `templates/` directory.
4.  Create `data.db` and run migrations (create tables: `pages`, `templates`, `media_assets`, `settings`).
5.  Insert built-in templates into the `templates` table from the JSON files.
6.  Create a default "Getting Started" page with introductory content (optional, but good UX).
7.  Load the workspace and show the default page.

## 4. File Naming and Organization for Media

*   When a user imports a file (image, video, attachment), the app generates a UUID (v4) and preserves the file extension.
*   The file is copied into the `media/` directory as `<uuid>.<ext>`.
*   The original filename and MIME type are stored in the `media_assets` table for reference, but the block stores only the relative path: `media/<uuid>.<ext>`.

**Example:**
*   User imports `photo.jpg` from their desktop.
*   UUID `f47ac10b-58cc-4372-a567-0e02b2c3d479` is generated.
*   File copied to `media/f47ac10b-58cc-4372-a567-0e02b2c3d479.jpg`.
*   Block `mediaPath = media/f47ac10b-58cc-4372-a567-0e02b2c3d479.jpg`.

## 5. Path Rules and Referencing

*   All block content paths are relative to the workspace root. The application resolves absolute paths internally by prepending the workspace root when reading files.
*   Media blocks should never contain absolute paths. If an absolute path is accidentally stored, the application sanitizes it to relative on save (by stripping the workspace root prefix).
*   When the workspace folder is moved manually by the user, the app will detect `data.db` at the new location (if opened via file association or "Open Folder") and work correctly because all paths are relative. v1 does not support moving, but the architecture supports it.

## 6. Template Storage

*   Built-in templates live in the `templates/` directory as JSON files. Each file contains a serialized `BlockNode[]` (the template content) and metadata (name, description) in a structured format.

```json
// Example: templates/meeting-notes.json
{
  "name": "Meeting Notes",
  "description": "Template for meeting minutes",
  "blocks": [
    { "id": "...", "type": "heading", "props": { "level": 2, "text": [...] } }
  ]
}
```

*   On first run, these are inserted into the `templates` table with `is_built_in = 1`.
*   User-created templates are stored only in the `templates` table; no file is written to the `templates/` directory.

## 7. Workspace Migration (Future)

v1 has no migration system because it’s the initial version. However, we include a `version` field in the `settings` table (value `1`) to enable future schema changes. The `storage` module checks this on startup and will run migrations in later versions.

## 8. Security and File Access

*   The app only accesses files within the workspace folder; no reads/writes outside that boundary (except user-initiated file picker to import media).
*   The SQLite database is stored in the workspace folder, giving users full control (they can back up the entire folder).
*   No encryption is applied in v1 (offline-only, local trust).

---
**Approval Check:** Does this workspace layout meet the offline, self-contained requirements for v1?

Once approved, we move to Document 5: Project Structure & Naming Conventions. Ready?
