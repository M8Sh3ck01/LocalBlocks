import { BlockNoteView } from '@blocknote/mantine';
import { useCreateBlockNote } from '@blocknote/react';
import '@blocknote/mantine/style.css';
import type { BlockNoteEditor, PartialBlock } from '@blocknote/core';
import { useRef, useEffect, useCallback, useMemo } from 'react';
import type { IEditorAPI } from './types';
import type { BlockNode, BlockId } from '@/modules/core-types';
import { ourBlocksToBlockNote, blockNoteToOurBlocks } from './blocknote-mapper';

export interface EditorViewProps {
  apiRef: React.MutableRefObject<IEditorAPI | null>;
  onBlocksChanged: (blocks: BlockNode[]) => void;
  initialBlocks?: BlockNode[];
}

export const EditorView: React.FC<EditorViewProps> = ({
  apiRef,
  onBlocksChanged,
  initialBlocks,
}) => {
  const editorRef = useRef<BlockNoteEditor | null>(null);

  const darkTheme = useMemo(() => ({
    colors: {
      editor: {
        text: 'rgba(255, 255, 255, 0.88)',
        background: 'transparent',
      },
      menu: {
        text: '#e0e0e0',
        background: '#1a1b1e',
      },
      tooltip: {
        text: '#e0e0e0',
        background: '#1a1b1e',
      },
      hovered: {
        text: '#ffffff',
        background: 'rgba(255,255,255,0.08)',
      },
      selected: {
        text: '#ffffff',
        background: 'rgba(80,100,220,0.3)',
      },
      disabled: {
        text: 'rgba(255,255,255,0.3)',
        background: 'transparent',
      },
      shadow: 'rgba(0,0,0,0.4)',
      border: 'rgba(255,255,255,0.08)',
      sideMenu: 'rgba(255,255,255,0.2)',
      highlights: {
        gray: { text: '#9e9e9e', background: 'rgba(158,158,158,0.15)' },
        brown: { text: '#c4a882', background: 'rgba(196,168,130,0.15)' },
        red: { text: '#e57373', background: 'rgba(229,115,115,0.15)' },
        orange: { text: '#ffb74d', background: 'rgba(255,183,77,0.15)' },
        yellow: { text: '#fff176', background: 'rgba(255,241,118,0.15)' },
        green: { text: '#81c784', background: 'rgba(129,199,132,0.15)' },
        blue: { text: '#64b5f6', background: 'rgba(100,181,246,0.15)' },
        purple: { text: '#ce93d8', background: 'rgba(206,147,216,0.15)' },
        pink: { text: '#f48fb1', background: 'rgba(244,143,177,0.15)' },
      },
    },
    fontFamily: "'Plus Jakarta Sans', sans-serif",
    borderRadius: 8,
  }), []);

  const editor = useCreateBlockNote({
    initialContent: initialBlocks ? ourBlocksToBlockNote(initialBlocks) : undefined,
  });

  useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  useEffect(() => {
    if (initialBlocks && editor) {
      const currentBlocks = blockNoteToOurBlocks(editor.document);
      if (JSON.stringify(currentBlocks) !== JSON.stringify(initialBlocks)) {
        editor.replaceBlocks(editor.document, ourBlocksToBlockNote(initialBlocks));
      }
    }
  }, [initialBlocks, editor]);

  useEffect(() => {
    if (editor && apiRef) {
      apiRef.current = {
        getBlocks: () => blockNoteToOurBlocks(editor.document),
        setBlocks: (blocks: BlockNode[]) => {
          editor.replaceBlocks(editor.document, ourBlocksToBlockNote(blocks));
        },
        insertBlocks: (blocks: BlockNode[], position: number) => {
          const targetId = editor.document[position]?.id || editor.document[0]?.id;
          if (targetId) {
            editor.insertBlocks(ourBlocksToBlockNote(blocks), targetId, 'before');
          }
        },
        updateBlock: (blockId: BlockId, updatedBlock: BlockNode) => {
          editor.updateBlock(blockId, ourBlocksToBlockNote([updatedBlock])[0] as PartialBlock);
        },
        deleteBlock: (blockId: BlockId) => {
          editor.removeBlocks([blockId]);
        },
        focus: () => {
          editor.focus();
        },
      };
    }
  }, [editor, apiRef]);

  const handleChange = useCallback(() => {
    if (editor) {
      onBlocksChanged(blockNoteToOurBlocks(editor.document));
    }
  }, [editor, onBlocksChanged]);

  if (!editor) {
    return <div>Loading editor...</div>;
  }

  return (
    <div style={{ flex: 1, background: 'transparent' }}>
      <BlockNoteView 
        editor={editor} 
        onChange={handleChange} 
        theme={darkTheme as any}
      />
    </div>
  );
};
