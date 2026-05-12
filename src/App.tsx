import { useCallback, useRef, useState } from 'react';
import { EditorView } from '@/modules/editor-core';
import type { IEditorAPI } from '@/modules/editor-core';
import type { BlockNode } from '@/modules/core-types';

const initialBlocks: BlockNode[] = [
  {
    id: 'welcome-heading',
    type: 'heading',
    props: {
      level: 1,
      text: [{ text: 'LocalBlocks' }],
    },
  },
  {
    id: 'welcome-body',
    type: 'paragraph',
    props: {
      text: [{ text: 'Type / to insert blocks.' }],
    },
  },
];

function App() {
  const editorApiRef = useRef<IEditorAPI | null>(null);
  const [blocks, setBlocks] = useState<BlockNode[]>(initialBlocks);
  const initialBlocksRef = useRef(blocks);

  const handleBlocksChanged = useCallback((nextBlocks: BlockNode[]) => {
    setBlocks(nextBlocks);
  }, []);

  return (
    <main data-block-count={blocks.length} style={{ height: '100vh', display: 'flex' }}>
      <EditorView
        apiRef={editorApiRef}
        initialBlocks={initialBlocksRef.current}
        onBlocksChanged={handleBlocksChanged}
      />
    </main>
  );
}

export default App;
