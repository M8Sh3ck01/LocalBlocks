// core-types/types.ts
// Domain model types for LocalBlocks v1

// ======== Identifiers ========
export type BlockId = string;
export type PageId = string;
export type SectionId = string;

export interface Section {
  id: SectionId;
  name: string;
  createdAt: number;
  displayOrder: number;
}

// ======== Inline Formatting ========
export type TextFormatting = {
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  strikethrough?: boolean;
  inlineCode?: boolean;
  link?: string;
};

export type StyledText = {
  text: string;
  formats?: TextFormatting;
};

export type TextContent = StyledText[];

// ======== Block Types (Discriminated Union) ========
export type BlockNode =
  | { id: BlockId; type: 'paragraph'; props: { text: TextContent } }
  | { id: BlockId; type: 'heading'; props: { level: 1 | 2 | 3; text: TextContent } }
  | { id: BlockId; type: 'bulletListItem'; props: { text: TextContent; children?: BlockNode[] } }
  | { id: BlockId; type: 'numberedListItem'; props: { text: TextContent; children?: BlockNode[] } }
  | { id: BlockId; type: 'toDo'; props: { text: TextContent; checked: boolean; children?: BlockNode[] } }
  | { id: BlockId; type: 'divider'; props: Record<string, never> }
  | { id: BlockId; type: 'blockquote'; props: { children: BlockNode[] } }
  | { id: BlockId; type: 'callout'; props: { color: string; children: BlockNode[] } }
  | { id: BlockId; type: 'codeBlock'; props: { language?: string; code: string } }
  | { id: BlockId; type: 'image'; props: { mediaPath: string; caption?: TextContent; width?: number; height?: number } }
  | { id: BlockId; type: 'video'; props: { mediaPath: string; caption?: TextContent } }
  | { id: BlockId; type: 'file'; props: { mediaPath: string; fileName: string; description?: TextContent } };

// ======== Page & Template ========
export interface Page {
  id: PageId;
  title: string;
  createdAt: number;
  updatedAt: number;
  blocks: BlockNode[];
  sectionId: SectionId | null;
  displayOrder: number;
}

export interface Template {
  id: string;
  name: string;
  description?: string;
  blocks: BlockNode[];
  createdAt: number;
  isBuiltIn: boolean;
}

// ======== Media Asset ========
export interface MediaAsset {
  id: string;
  originalFileName: string;
  mimeType: string;
  relativePath: string;
  sizeBytes: number;
  createdAt: number;
}
