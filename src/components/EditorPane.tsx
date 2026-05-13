import { useEffect, useRef } from 'react';
import { useAppStore } from '@/stores/useAppStore';
import { pagesService } from '@/lib/services';
import { useSidebarStore } from '@/modules/sidebar/store';
import { EditorHeader } from './EditorHeader';
import { EditorView } from '@/modules/editor-core/EditorView';
import type { IEditorAPI } from '@/modules/editor-core/types';
import type { BlockNode } from '@/modules/core-types';
import { SparkleButton } from './SparkleButton';
import styles from './EditorPane.module.css';

export function EditorPane() {
  const activePageId = useAppStore((s) => s.activePageId);
  const setIsSaving = useAppStore((s) => s.setIsSaving);
  const editorRef = useRef<IEditorAPI | null>(null);

  // Load page when activePageId changes
  useEffect(() => {
    let cancelled = false;

    if (!activePageId) return;

    async function loadPage() {
      const blocks = await pagesService.loadPageContent(activePageId!);
      if (!cancelled && editorRef.current) {
        editorRef.current.setBlocks(blocks);
      }
    }

    void loadPage();

    return () => {
      cancelled = true;
    };
  }, [activePageId]);

  const handleBlocksChanged = async (blocks: BlockNode[]) => {
    if (!activePageId) return;
    
    setIsSaving(true);
    try {
      await pagesService.savePageContent(activePageId, blocks);
    } finally {
      setIsSaving(false);
    }
  };

  const pageEntries = useSidebarStore((s) => s.pageEntries);
  const activePage = pageEntries.find((p) => p.id === activePageId);

  return (
    <div className={styles.pane}>
      {activePageId ? (
        <>
          <div className={styles.topBar}>
            <div className={styles.breadcrumbs}>
              <span className={styles.breadcrumbItem}>Private</span>
              <span className={styles.breadcrumbSeparator}>/</span>
              <span className={styles.breadcrumbItemActive}>
                {activePage?.title || 'Page'}
              </span>
            </div>
          </div>
          <div className={styles.editorArea}>
            <div className={styles.editorContent}>
              <EditorHeader pageId={activePageId} />
              <EditorView
                apiRef={editorRef}
                onBlocksChanged={handleBlocksChanged}
              />
            </div>
          </div>
        </>
      ) : (
        <div className={styles.emptyState}>
          <p>Select a page or create a new one to start writing</p>
        </div>
      )}
      <SparkleButton />
    </div>
  );
}
