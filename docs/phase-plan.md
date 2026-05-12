# LocalBlocks – Phase Plan (v1.0)

This document governs the entire LocalBlocks project. It serves as the roadmap from inception to the finished v1.0 release.

## Current Project Reality Notes

These notes supersede any older assumptions below until the architecture docs are fully revised:

* Phase 2 is functionally complete: the React/Vite/Tauri scaffold builds, dependencies are installed, module directories exist, and the app opens a working editor surface.
* Phase 3 is current. Sub-phase 1 is the active stabilization target: keep the editor mounted through `editor-core`, preserve the `BlockNode[]` contract, and harden mapper coverage.
* BlockNote's full React UI requires `@blocknote/mantine` in this project. This is an accepted dependency, even though the original project-structure document said "No UI Library".
* The default BlockNote slash menu is confirmed working through `@blocknote/mantine`. Custom LocalBlocks slash commands remain a later Phase 3 Sub-phase 2 decision, not a prerequisite for the basic editor surface.
* Avoid direct BlockNote smoke-test code in `App.tsx`; the root app should mount `EditorView` from `editor-core` so module boundaries stay intact.

## Phase 0 — Product Definition & Scope Lockdown ✅

**Status:** Complete

**Outcome:** Product Scope Document approved. Features, anti-scope, and UX principles locked.

## Phase 1 — Architecture & Domain Modeling ✅

**Status:** Complete

**Outcome:** Six architecture documents approved:
*   Domain Model & Type Definitions
*   Module Contract Definitions
*   Block Serialization & Persistence Specification
*   Workspace & File System Layout Specification
*   Project Structure & Naming Conventions
*   Phase 1 Completion Criteria & Transition Gate

## Phase 2 — Core Infrastructure

**Status:** Complete

**Goal:** Scaffold the entire project, install all dependencies, create empty module shells with their public APIs, and achieve a build that opens a Tauri window.

**Key deliverables:**
*   Tauri + React + TypeScript + Vite project compiles.
*   BlockNote, Zustand, Vitest, Tauri plugins (SQL, dialog, clipboard) installed.
*   `core-types` module with all domain types.
*   All module directories created with public API types exported.
*   Path alias `@` configured.
*   Minimal `App.tsx` with placeholder editor div.

## Phase 3 — Editor Engine Deep-Dive (CURRENT)

**Status:** In Progress

**Goal:** Fully integrate BlockNote as the core editor surface and implement the three critical editor subsystems.

**Sub-phases (in order):**

1.  **Basic Editor Surface**
    *   Configure BlockNote with our block types.
    *   Validate that our `BlockNode` type maps to BlockNote's internal block format (write a mapper).
    *   Render a static page stored in state.

2.  **Slash Commands**
    *   Implement custom slash command menu with keyboard navigation.
    *   Hook into BlockNote's slash command extension point.
    *   Support all block type conversions/insertions.

3.  **Drag-and-Drop Block Reordering**
    *   Enable built-in BlockNote DnD.
    *   Ensure block parent/child structures survive moves.

4.  **Clipboard Paste Pipeline**
    *   Build the full `clipboard` module as designed:
        *   System clipboard read (HTML + plain text) via Tauri.
        *   Normalization & semantic repair.
        *   HTML-to-BlockNode conversion.
        *   Markdown fallback with pattern inference.
    *   Hook into BlockNote's paste handler.

## Phase 4 — Persistence Layer

**Goal:** Build the `storage` module and wire actual save/load to SQLite and the file system.

**Key deliverables:**
*   Implement `storage` service using `tauri-plugin-sql`.
*   Create SQLite tables (`pages`, `templates`, `media_assets`, `settings`).
*   Workspace initialization (first-run folder creation, copy templates).
*   Auto-save with debounce integration into the editor's `onBlocksChanged`.
*   Media file copy and registration.

## Phase 5 — Pages & Sidebar Integration

**Goal:** Build the `pages` service and connect it to the sidebar UI and editor.

**Key deliverables:**
*   Implement `pages` service (create, load, delete, list, save).
*   Implement `sidebar` module (Zustand store + React component).
*   Page list rendered in sidebar; click to load page into editor.
*   Quick switcher (`Ctrl+K`) with fuzzy search using the `search` module.
*   Create new page, delete page, rename page from sidebar.

## Phase 6 — Templates

**Goal:** Implement the `templates` module and the "New from template" workflow.

**Key deliverables:**
*   Built-in templates loaded from `resources/templates/` into SQLite.
*   `templates` service methods.
*   UI: menu item to create new page from template.
*   "Save current page as template" action.

## Phase 7 — Media Module

**Goal:** Complete media handling: insert images, video, file attachments, and ensure they render correctly.

**Key deliverables:**
*   Implement `media` service (import file, resolve path, delete).
*   Custom BlockNote block types or config for image/video/file blocks.
*   File picker dialog integration (Tauri dialog plugin).
*   Correct rendering using local file paths.

## Phase 8 — Stabilization & Polish

**Goal:** Harden the application, fix edge cases, add keyboard shortcuts, and ensure no data loss.

**Key deliverables:**
*   Full keyboard shortcut coverage.
*   Error boundaries and graceful fallback for corrupted pages.
*   Performance profiling for large pages.
*   Integration tests (create page, add blocks, drag, paste, save, reload, verify).
*   Final UI polish (minimal but clean).

## Phase 9 — Packaging & Distribution

**Goal:** Ship the application as a native desktop app for all three platforms.

**Key deliverables:**
*   Configure Tauri bundler for `.dmg` (macOS), `.msi` / `.exe` (Windows), `.AppImage` / `.deb` (Linux).
*   Test on each platform.
*   Optional: auto-updater (low priority for offline app).

## Module Build Order (Across Phases)

This is the actual dependency-driven implementation sequence within the phases:

1.  `core-types` (Phase 2)
2.  `storage` (Phase 4, but contract defined now)
3.  `templates` (Phase 6)
4.  `media` (Phase 7)
5.  `pages` (Phase 5, depends on `storage`, `templates`)
6.  `editor-core` (Phase 3, depends on `core-types` only)
7.  `clipboard` (Phase 3, depends on `media` for image import)
8.  `sidebar` (Phase 5, depends on `pages`)
9.  `search` (Phase 5, pure logic, built alongside sidebar's quick switcher)

## Phase Gates

Use these gates to avoid drifting between phases:

* Phase 2 Gate: `npm run build` passes; required dependencies are installed; all planned module folders and public API barrels exist.
* Phase 3.1 Gate: `App.tsx` mounts `EditorView`; the editor renders a static `BlockNode[]` page from state; default slash menu works; mapper tests cover every supported `BlockNode` variant.
* Phase 3.2 Gate: custom slash command behavior is explicitly needed, implemented through BlockNote extension points, and covered by focused tests or a manual verification checklist.
* Phase 4 Gate: storage can create, read, update, delete, and list pages; editor changes can be saved and reloaded without data loss.
* Phase 5 Gate: sidebar can list, create, rename, delete, and switch pages through the `pages` module without direct storage access.
