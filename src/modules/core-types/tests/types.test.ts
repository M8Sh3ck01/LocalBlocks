import { describe, it, expect } from 'vitest';
import type { BlockNode, TextContent } from '../types';

describe('core-types', () => {
  it('should allow a valid paragraph block', () => {
    const text: TextContent = [{ text: 'Hello', formats: { bold: true } }];
    const block: BlockNode = {
      id: 'test-id',
      type: 'paragraph',
      props: { text },
    };
    expect(block.type).toBe('paragraph');
    expect(block.props.text[0].text).toBe('Hello');
    expect(block.props.text[0].formats?.bold).toBe(true);
  });

  it('should allow a heading block with level', () => {
    const block: BlockNode = {
      id: 'h1',
      type: 'heading',
      props: { level: 1, text: [{ text: 'Title' }] },
    };
    expect(block.type).toBe('heading');
    if (block.type === 'heading') {
      expect(block.props.level).toBe(1);
    }
  });
});
