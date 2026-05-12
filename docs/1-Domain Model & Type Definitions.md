# Document 1 — Domain Model & Type Definitions

**Phase:** 1 — Architecture & Domain Modeling
**Status:** Draft for Approval

## 1. Core Entities

| Entity | Description |
| :--- | :--- |
| **Workspace** | The top-level container for all pages, templates, and media. A single local folder on disk. |
| **Page** | A named document containing a sequence of top-level blocks. |
| **Template** | A named, reusable set of blocks that can be injected into a new page. |
| **BlockNode** | A single unit of content. Every block has a unique ID and a specific type. |
| **MediaAsset** | A file stored in the workspace’s `media/` directory, referenced from blocks via a relative path. |

## 2. Relationships

*   A **Workspace** contains many **Pages** and **Templates**.
*   A **Page** owns an ordered array of top-level **BlockNodes**.
*   A **Template** owns an ordered array of top-level **BlockNodes** (used to seed new pages).
*   **BlockNodes** can reference **MediaAssets** (image, video, file) via `mediaPath`.
*   A **MediaAsset** exists independently and may be referenced from multiple blocks.

## 3. BlockNode Type Definition

```typescript
type BlockId = string;

type TextFormatting = {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  inlineCode?: boolean;
  link?: string;
};

type StyledText = {
  text: string;
  formats?: TextFormatting;
};

type TextContent = StyledText[];

type BlockNode =
  | { id: BlockId; type: 'paragraph'; props: { text: TextContent } }
  | { id: BlockId; type: 'heading'; props: { level: 1 | 2 | 3; text: TextContent } }
  | { id: BlockId; type: 'bulletListItem'; props: { text: TextContent; children?: BlockNode[] } }
  | { id: BlockId; type: 'numberedListItem'; props: { text: TextContent; children?: BlockNode[] } }
  | { id: BlockId; type: 'toDo'; props: { text: TextContent; checked: boolean; children?: BlockNode[] } }
  | { id: BlockId; type: 'divider'; props: {} }
  | { id: BlockId; type: 'blockquote'; props: { children: BlockNode[] } }
  | { id: BlockId; type: 'callout'; props: { color: string; children: BlockNode[] } }
  | { id: BlockId; type: 'codeBlock'; props: { language?: string; code: string } }
  | { id: BlockId; type: 'image'; props: { mediaPath: string; caption?: TextContent } }
  | { id: BlockId; type: 'video'; props: { mediaPath: string; caption?: TextContent } }
  | { id: BlockId; type: 'file'; props: { mediaPath: string; fileName: string; description?: string } };
```

### Notes:
*   `children` on list items and containers enables nesting.
*   `mediaPath` is always relative (e.g., `media/uuid-image.jpg`).
*   `TextContent` is an array of styled segments; the editor merges adjacent identical styles as needed.

## 4. Page & Template Types

```typescript
type PageId = string;

interface Page {
  id: PageId;
  title: string;
  createdAt: number;
  updatedAt: number;
  blocks: BlockNode[]; // Top-level blocks in order
}

interface Template {
  id: string;
  name: string;
  description?: string;
  blocks: BlockNode[];
  createdAt: number;
  isBuiltIn: boolean; // true = shipped with app, false = user-created
}
```

## 5. MediaAsset

```typescript
interface MediaAsset {
  id: string;
  originalFileName: string;
  mimeType: string;
  relativePath: string; // e.g. 'media/uuid123.png'
  sizeBytes: number;
  createdAt: number;
}
```

## 6. Constraints & Invariants

*   All `BlockId`s are workspace-unique (UUID v4).
*   `mediaPath` must point within the workspace’s `media/` directory.
*   A `Page`'s blocks array is ordered; it may be empty but never contains `undefined`.
*   Templates are independent; page creation from a template deep-clones blocks.
*   Nested lists: `children` is only valid on list-item and container-type blocks.

---
**Approval Check:** Are these types and relationships correct for v1?

Once approved, we move to Document 2: Module Contract Definitions.
