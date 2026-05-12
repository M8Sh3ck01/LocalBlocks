import { describe, it, expect } from 'vitest';
import { ourBlocksToBlockNote, blockNoteToOurBlocks } from '../blocknote-mapper';
import type { BlockNode } from '@/modules/core-types';

type BlockNoteBlocks = Parameters<typeof blockNoteToOurBlocks>[0];

function roundTrip(blocks: BlockNode[]): BlockNode[] {
  return blockNoteToOurBlocks(ourBlocksToBlockNote(blocks) as unknown as BlockNoteBlocks);
}

describe('blocknote-mapper', () => {
  it('round-trips inline formatting and links', () => {
    const blocks: BlockNode[] = [
      {
        id: 'text-formats',
        type: 'paragraph',
        props: {
          text: [
            { text: 'Bold', formats: { bold: true } },
            { text: ' italic', formats: { italic: true } },
            { text: ' underline', formats: { underline: true } },
            { text: ' strike', formats: { strikethrough: true } },
            { text: ' code', formats: { inlineCode: true } },
            { text: ' link', formats: { link: 'https://localblocks.test' } },
          ],
        },
      },
    ];

    expect(roundTrip(blocks)).toEqual(blocks);
  });

  it('round-trips text, list, container, code, and divider blocks', () => {
    const blocks: BlockNode[] = [
      { id: 'heading', type: 'heading', props: { level: 2, text: [{ text: 'Plan' }] } },
      {
        id: 'bullet',
        type: 'bulletListItem',
        props: {
          text: [{ text: 'Parent bullet' }],
          children: [
            { id: 'bullet-child', type: 'bulletListItem', props: { text: [{ text: 'Nested bullet' }] } },
          ],
        },
      },
      {
        id: 'numbered',
        type: 'numberedListItem',
        props: {
          text: [{ text: 'Parent number' }],
          children: [
            { id: 'numbered-child', type: 'numberedListItem', props: { text: [{ text: 'Nested number' }] } },
          ],
        },
      },
      {
        id: 'todo',
        type: 'toDo',
        props: {
          text: [{ text: 'Ship it' }],
          checked: true,
          children: [
            { id: 'todo-child', type: 'paragraph', props: { text: [{ text: 'Checklist note' }] } },
          ],
        },
      },
      { id: 'divider', type: 'divider', props: {} },
      {
        id: 'quote',
        type: 'blockquote',
        props: {
          children: [
            { id: 'quote-child', type: 'paragraph', props: { text: [{ text: 'Quoted text' }] } },
          ],
        },
      },
      {
        id: 'callout',
        type: 'callout',
        props: {
          color: 'blue',
          children: [
            { id: 'callout-child', type: 'paragraph', props: { text: [{ text: 'Callout text' }] } },
          ],
        },
      },
      { id: 'code', type: 'codeBlock', props: { language: 'ts', code: 'const answer = 42;' } },
    ];

    expect(roundTrip(blocks)).toEqual(blocks);
  });

  it('round-trips media blocks through BlockNote media props', () => {
    const blocks: BlockNode[] = [
      {
        id: 'image',
        type: 'image',
        props: {
          mediaPath: 'media/image.png',
          caption: [{ text: 'Diagram' }],
          width: 320,
        },
      },
      {
        id: 'video',
        type: 'video',
        props: {
          mediaPath: 'media/demo.mp4',
          caption: [{ text: 'Demo video' }],
        },
      },
      {
        id: 'file',
        type: 'file',
        props: {
          mediaPath: 'media/spec.pdf',
          fileName: 'spec.pdf',
          description: [{ text: 'Spec document' }],
        },
      },
    ];

    expect(roundTrip(blocks)).toEqual(blocks);
  });

  it('emits BlockNote 0.50 inline and media shapes', () => {
    const converted = ourBlocksToBlockNote([
      {
        id: 'paragraph',
        type: 'paragraph',
        props: {
          text: [
            { text: 'Hello', formats: { bold: true } },
            { text: ' site', formats: { link: 'https://localblocks.test' } },
          ],
        },
      },
      {
        id: 'image',
        type: 'image',
        props: {
          mediaPath: 'media/image.png',
          width: 480,
        },
      },
    ]);

    const paragraph = converted[0] as {
      content: Array<{ type: string; text?: string; href?: string; content?: Array<{ type: string }> }>;
    };
    const image = converted[1] as { props: { previewWidth?: number; width?: number } };

    expect(paragraph.content[0]).toMatchObject({
      type: 'text',
      text: 'Hello',
      styles: { bold: true },
    });
    expect(paragraph.content[1]).toMatchObject({
      type: 'link',
      href: 'https://localblocks.test',
      content: [{ type: 'text', text: ' site' }],
    });
    expect(image.props.previewWidth).toBe(480);
    expect(image.props.width).toBeUndefined();
  });

  it('accepts BlockNote string inline content', () => {
    const blocks = blockNoteToOurBlocks([
      {
        id: 'string-content',
        type: 'paragraph',
        content: 'Plain string',
      },
    ] as unknown as BlockNoteBlocks);

    expect(blocks).toEqual([
      {
        id: 'string-content',
        type: 'paragraph',
        props: { text: [{ text: 'Plain string' }] },
      },
    ]);
  });
});
