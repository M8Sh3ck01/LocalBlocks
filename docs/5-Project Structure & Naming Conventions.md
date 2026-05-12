# Document 5 — Project Structure & Naming Conventions

**Phase:** 1 — Architecture & Domain Modeling
**Status:** Draft for Approval

This document defines the exact folder layout, file naming rules, and code organization principles for the entire codebase. Every module, component, and test has a predictable location.

## 1. Root Project Structure

We use a Tauri + React (Vite) project scaffolded via `create-tauri-app` with TypeScript. The root structure is:

```text
LocalBlocks/
├── src/                      # React frontend source code
│   ├── modules/              # Business logic modules (domain logic, services)
│   ├── components/           # Shared UI components (presentation only)
│   ├── hooks/                # Shared React hooks (cross-cutting)
│   ├── stores/               # Zustand stores (app-wide state)
│   ├── lib/                  # Utility functions, helpers, constants
│   ├── App.tsx               # Root React component (layout shell)
│   └── main.tsx              # React entry point
├── src-tauri/                # Tauri (Rust) backend source
│   ├── src/                  # Rust commands and utilities
│   │   ├── commands/         # Tauri command handlers (thin wrappers)
│   │   ├── lib.rs            # Plugin/command registration
│   │   └── main.rs           # Rust entry point
│   ├── Cargo.toml
│   └── tauri.conf.json
├── public/                   # Static assets for the webview
├── resources/                # Files bundled with the app (templates JSON, icons)
│   └── templates/            # Built-in template JSON files
├── tests/                    # End-to-end or integration tests (Vitest)
├── docs/                     # Architecture and design documents
│   ├── domain-model.md
│   ├── module-contracts.md
│   ├── block-serialization.md
│   ├── workspace-layout.md
│   └── project-structure.md
├── package.json
├── tsconfig.json
├── vite.config.ts
└── vitest.config.ts
```

## 2. Module Directory Convention

Each module inside `src/modules/` follows a strict pattern:

```text
src/modules/<module-name>/
├── types.ts             # Type definitions (interfaces, types for the module)
├── service.ts           # Core business logic (class or functions)
├── index.ts             # Barrel export (public API only)
├── utils.ts             # (optional) Internal utilities
├── hooks.ts             # (optional) React hooks that consume this module
└── tests/
    ├── service.test.ts  # Unit tests for the service
    └── ...              # Additional test files
```

**Rules:**
*   `index.ts` re-exports only the public interface (interfaces, factory functions, error types). No module exposes its internal implementation details.
*   All business logic lives in `service.ts`. It must be a pure function or factory function, not a React component or hook.
*   Types (interfaces, type aliases, discriminators) live in `types.ts`. They are imported from here by other modules.
*   If a module needs a React-specific hook (e.g., `useEditor()` that returns an API ref), it goes into a `hooks.ts` file inside the module. This separates UI binding from business logic.

**Module list (planned):**
*   `storage`
*   `pages`
*   `templates`
*   `media`
*   `editor-core`
*   `clipboard`
*   `search`
*   `sidebar`
*   `core-types` (shared domain types: `BlockNode`, `Page`, etc.)

## 3. Component Organization

Shared React components (which are purely presentational and do not contain business logic) live in `src/components/`. Components that are specific to a module and tightly coupled to its state should remain inside that module (e.g., `editor-core/EditorView.tsx` could be a component in that module) if they are the primary surface for that module.

**Guideline:**
*   If a component is reused across multiple modules (a UI button, modal, input), it goes in `src/components/`.
*   If a component is the main view for a module (the editor itself, the sidebar), it lives inside the module folder as a `.tsx` file.

**Component file naming:** PascalCase, e.g., `Sidebar.tsx`, `EditorView.tsx`, `QuickSwitcher.tsx`.

## 4. State Management (Zustand Stores)

Zustand stores are placed in `src/stores/`. However, module-specific state that is not global should be kept inside the module, not in a global store. The `stores/` directory is for cross-cutting concerns (e.g., active page ID, sidebar open state). Module-specific state can be exported from the module's `hooks.ts` using `useEffect` and module service calls, or a small Zustand store can be created inside the module.

**`src/stores/` examples:**
*   `useAppStore.ts` – holds active page ID, sidebar visibility.
*   `usePageListStore.ts` – caches page list from the `pages` module (updated via `onPagesChanged`).

## 5. Naming Conventions

| Artifact | Convention | Example |
| :--- | :--- | :--- |
| **Modules** | kebab-case directory | `src/modules/editor-core/` |
| **Service interfaces** | `I<Name>Service` | `IPagesService` |
| **Factory functions** | `create<Name>Service` | `createPagesService(storage, templates)` |
| **Zustand stores** | `use<Purpose>Store` | `useAppStore` |
| **React components** | PascalCase | `EditorView` |
| **Type aliases** | PascalCase, descriptive | `BlockNode`, `TextContent` |
| **Functions** | camelCase | `handlePaste`, `loadPageContent` |
| **Files (components)** | `PascalCase.tsx` | `EditorView.tsx` |
| **Files (services, types)** | Lowercase, descriptive | `service.ts`, `types.ts` |
| **Test files** | `*.test.ts` inside `tests/` | `tests/service.test.ts` |

## 6. Import Paths

We use `@/` path alias for `src/` to avoid deep relative imports. Configure `vite.config.ts` and `tsconfig.json` accordingly.

Shared domain types (`BlockNode`, `Page`, etc.) are defined in `src/modules/core-types/` and exported as `@/modules/core-types`. This module is the foundation and can be imported by any other module without creating circular dependencies.

## 7. Tests

*   Unit tests for each module live in the module's `tests/` subdirectory.
*   Integration/e2e tests (if any) live in the root `tests/` folder (outside `src/`).
*   Vitest is configured with `@/` alias support.
*   Test files match `*.test.ts`.

## 8. Tauri Rust Code

*   Rust commands are thin wrappers in `src-tauri/src/commands/`, e.g., `clipboard.rs`, `filesystem.rs`, `db.rs`.
*   Each command file exports functions annotated with `#[tauri::command]`.
*   Business logic may be separated into `services/` inside `src-tauri/src/` if complex, but initially we keep commands minimal.

## 9. UI Library Policy

The app avoids a broad general-purpose UI framework for LocalBlocks-specific chrome and workflows. However, the BlockNote editor surface uses the official Mantine integration package:

* `@blocknote/mantine`
* `@mantine/core`
* `@mantine/hooks`
* `@emotion/react`

This exception is intentional because BlockNote's complete React editor UI, including the default slash menu, is provided through the Mantine integration. App-level UI outside the editor should remain custom and lightweight unless a later phase explicitly approves another dependency.

---
**Approval Check:** This organization enforces modularity, clear dependency boundaries, and predictable file locations. Once approved, we move immediately to Document 6.
