import { BlockNoteView } from '@blocknote/mantine';
import { useCreateBlockNote } from '@blocknote/react';
import '@blocknote/core/fonts/inter.css';
import '@blocknote/mantine/style.css';
import type { BlockNoteEditor, PartialBlock } from '@blocknote/core';
import { useRef, useEffect, useCallback } from 'react';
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
    <div style={{ flex: 1, overflow: 'auto' }}>
      <BlockNoteView editor={editor} onChange={handleChange} theme="light" />
    </div>
  );
};
