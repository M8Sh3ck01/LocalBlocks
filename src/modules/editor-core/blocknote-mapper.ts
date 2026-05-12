import type { BlockNode, TextContent, StyledText } from '@/modules/core-types';
import type { Block, PartialBlock } from '@blocknote/core';

type BlockNoteStyledText = {
  type: 'text';
  text: string;
  styles: Record<string, boolean | string>;
};

type BlockNoteLink = {
  type: 'link';
  href: string;
  content: BlockNoteStyledText[];
};

type BlockNoteInline = string | BlockNoteStyledText | BlockNoteLink;

// Convert our StyledText[] to BlockNote's inline content format
function textContentToInline(content: TextContent): BlockNoteInline[] {
  return content.map((segment) => {
    const styles: Record<string, boolean | string> = {};
    if (segment.formats?.bold) styles.bold = true;
    if (segment.formats?.italic) styles.italic = true;
    if (segment.formats?.underline) styles.underline = true;
    if (segment.formats?.strikethrough) styles.strike = true;
    if (segment.formats?.inlineCode) styles.code = true;

    const text: BlockNoteStyledText = { type: 'text', text: segment.text, styles };
    if (segment.formats?.link) {
      return { type: 'link', href: segment.formats.link, content: [text] };
    }

    return text;
  });
}

// Convert BlockNote inline content back to our StyledText[]
function inlineToTextContent(inline: BlockNoteInline[] | string | undefined): TextContent {
  if (!inline) return [];
  if (typeof inline === 'string') return [{ text: inline }];

  return inline.flatMap((segment) => {
    if (typeof segment === 'string') return [{ text: segment }];

    if (segment.type === 'link') {
      const linkContent = typeof segment.content === 'string'
        ? [{ type: 'text' as const, text: segment.content, styles: {} }]
        : segment.content;

      return linkContent.map((textSegment) => styledTextToTextContent(textSegment, segment.href));
    }

    return styledTextToTextContent(segment);
  });
}

function styledTextToTextContent(segment: BlockNoteStyledText, href?: string): StyledText {
  const formats: StyledText['formats'] = {};
  if (segment.styles.bold) formats.bold = true;
  if (segment.styles.italic) formats.italic = true;
  if (segment.styles.underline) formats.underline = true;
  if (segment.styles.strike) formats.strikethrough = true;
  if (segment.styles.code) formats.inlineCode = true;
  if (href) formats.link = href;
  return Object.keys(formats).length > 0
    ? { text: segment.text, formats }
    : { text: segment.text };
}

function plainText(content?: TextContent): string {
  return content?.map((segment) => segment.text).join('') ?? '';
}

function optionalChildrenToOurBlocks(children: Block['children']): BlockNode[] | undefined {
  return children.length > 0 ? blockNoteToOurBlocks(children) : undefined;
}

// Recursively convert our BlockNode[] to BlockNote PartialBlock[]
export function ourBlocksToBlockNote(blocks: BlockNode[]): PartialBlock[] {
  return blocks.map((block): PartialBlock => {
    const base = { id: block.id };

    switch (block.type) {
      case 'paragraph':
        return { ...base, type: 'paragraph', content: textContentToInline(block.props.text) };
      case 'heading':
        return { ...base, type: 'heading', props: { level: block.props.level }, content: textContentToInline(block.props.text) };
      case 'bulletListItem':
        return { ...base, type: 'bulletListItem', content: textContentToInline(block.props.text), children: block.props.children ? ourBlocksToBlockNote(block.props.children) : [] };
      case 'numberedListItem':
        return { ...base, type: 'numberedListItem', content: textContentToInline(block.props.text), children: block.props.children ? ourBlocksToBlockNote(block.props.children) : [] };
      case 'toDo':
        return { ...base, type: 'checkListItem', content: textContentToInline(block.props.text), props: { checked: block.props.checked }, children: block.props.children ? ourBlocksToBlockNote(block.props.children) : [] };
      case 'divider':
        return { ...base, type: 'divider' };
      case 'blockquote':
        return { ...base, type: 'quote', content: [], props: { backgroundColor: 'default', textColor: 'default' }, children: ourBlocksToBlockNote(block.props.children) };
      case 'callout':
        return { ...base, type: 'quote', content: [], props: { backgroundColor: block.props.color || 'blue', textColor: 'default' }, children: ourBlocksToBlockNote(block.props.children) };
      case 'codeBlock':
        return { ...base, type: 'codeBlock', content: [{ type: 'text', text: block.props.code, styles: {} }], props: { language: block.props.language || '' } };
      case 'image':
        return { ...base, type: 'image', props: { url: block.props.mediaPath, caption: plainText(block.props.caption), previewWidth: block.props.width || 512 } };
      case 'video':
        return { ...base, type: 'video', props: { url: block.props.mediaPath, caption: plainText(block.props.caption) } };
      case 'file':
        return { ...base, type: 'file', props: { url: block.props.mediaPath, name: block.props.fileName, caption: plainText(block.props.description) } };
      default:
        // Fallback: treat unknown types as paragraph
        return { ...base, type: 'paragraph', content: [] };
    }
  });
}

// Recursively convert BlockNote Block[] to our BlockNode[]
export function blockNoteToOurBlocks(blocks: Block[]): BlockNode[] {
  return blocks.map((block): BlockNode => {
    const id = block.id;
    const type = block.type;

    switch (type) {
      case 'paragraph':
        return { id, type: 'paragraph', props: { text: inlineToTextContent(block.content as BlockNoteInline[]) } };
      case 'heading':
        return { id, type: 'heading', props: { level: (block.props as { level: 1 | 2 | 3 }).level, text: inlineToTextContent(block.content as BlockNoteInline[]) } };
      case 'bulletListItem':
        return { id, type: 'bulletListItem', props: { text: inlineToTextContent(block.content as BlockNoteInline[]), children: optionalChildrenToOurBlocks(block.children) } };
      case 'numberedListItem':
        return { id, type: 'numberedListItem', props: { text: inlineToTextContent(block.content as BlockNoteInline[]), children: optionalChildrenToOurBlocks(block.children) } };
      case 'checkListItem':
        return { id, type: 'toDo', props: { text: inlineToTextContent(block.content as BlockNoteInline[]), checked: (block.props as { checked: boolean }).checked || false, children: optionalChildrenToOurBlocks(block.children) } };
      case 'divider':
        return { id, type: 'divider', props: {} };
      case 'quote':
        // Heuristic: if backgroundColor is 'default', treat as blockquote; otherwise callout.
        const bg = (block.props as { backgroundColor: string }).backgroundColor;
        if (bg === 'default') {
          return { id, type: 'blockquote', props: { children: block.children ? blockNoteToOurBlocks(block.children) : [] } };
        }
        return { id, type: 'callout', props: { color: bg, children: block.children ? blockNoteToOurBlocks(block.children) : [] } };
      case 'codeBlock':
        return { id, type: 'codeBlock', props: { language: (block.props as { language: string }).language, code: inlineToTextContent(block.content as BlockNoteInline[]).map((segment) => segment.text).join('') } };
      case 'image':
        return { id, type: 'image', props: { mediaPath: (block.props as { url: string }).url, caption: inlineToTextContent((block.props as { caption: string }).caption || ''), width: (block.props as { previewWidth?: number }).previewWidth } };
      case 'video':
        return { id, type: 'video', props: { mediaPath: (block.props as { url: string }).url, caption: inlineToTextContent((block.props as { caption: string }).caption || '') } };
      case 'file':
        return { id, type: 'file', props: { mediaPath: (block.props as { url: string }).url, fileName: (block.props as { name: string }).name, description: inlineToTextContent((block.props as { caption: string }).caption || '') } };
      default:
        // Fallback: unknown types become paragraph with empty content
        return { id, type: 'paragraph', props: { text: [] } };
    }
  });
}
