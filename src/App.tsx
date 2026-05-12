import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EditorView } from '@/modules/editor-core';
import type { IEditorAPI } from '@/modules/editor-core';
import type { BlockNode, Page, PageId } from '@/modules/core-types';
import { createPagesService } from '@/modules/pages';
import type { PageEntry } from '@/modules/pages';
import { createMemoryStorageService, createTauriSqlStorageService } from '@/modules/storage';
import './App.css';

const workspacePath = 'LocalBlocks';

function App() {
  const editorApiRef = useRef<IEditorAPI | null>(null);
  const saveTimerRef = useRef<number | undefined>(undefined);
  const latestBlocksRef = useRef<BlockNode[] | null>(null);
  const [activePage, setActivePage] = useState<Page | null>(null);
  const [pageEntries, setPageEntries] = useState<PageEntry[]>([]);
  const [draftTitle, setDraftTitle] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const storage = useMemo(() => {
    if (isTauriRuntime()) {
      return createTauriSqlStorageService({ workspacePath });
    }

    return createMemoryStorageService({ workspacePath });
  }, []);

  const pages = useMemo(() => createPagesService(storage), [storage]);

  const refreshPageEntries = useCallback(async () => {
    setPageEntries(await pages.listPages());
  }, [pages]);

  useEffect(() => {
    let cancelled = false;

    async function loadInitialPage() {
      const entries = await pages.listPages();
      const page = entries[0]
        ? await pages.getPage(entries[0].id)
        : await pages.createPage({ title: 'Untitled' });

      if (!cancelled && page) {
        setPageEntries(await pages.listPages());
        latestBlocksRef.current = page.blocks;
        setActivePage(page);
        setDraftTitle(page.title);
      }
    }

    void loadInitialPage();

    return () => {
      cancelled = true;
    };
  }, [pages]);

  useEffect(() => {
    return pages.onPagesChanged(() => {
      void refreshPageEntries();
    });
  }, [pages, refreshPageEntries]);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current !== undefined) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const flushActivePage = useCallback(async () => {
    if (!activePage || !latestBlocksRef.current) return;

    if (saveTimerRef.current !== undefined) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = undefined;
    }

    setIsSaving(true);
    try {
      await pages.savePageContent(activePage.id, latestBlocksRef.current);
      setErrorMessage(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not save the page');
    } finally {
      setIsSaving(false);
    }
  }, [activePage, pages]);

  const handleBlocksChanged = useCallback(
    (nextBlocks: BlockNode[]) => {
      latestBlocksRef.current = nextBlocks;

      if (!activePage) return;
      if (saveTimerRef.current !== undefined) {
        window.clearTimeout(saveTimerRef.current);
      }

      saveTimerRef.current = window.setTimeout(() => {
        const blocksToSave = latestBlocksRef.current;
        if (blocksToSave) {
          setIsSaving(true);
          void pages.savePageContent(activePage.id, blocksToSave)
            .then(() => setErrorMessage(null))
            .catch((error: unknown) => {
              setErrorMessage(error instanceof Error ? error.message : 'Could not save the page');
            })
            .finally(() => {
              setIsSaving(false);
              saveTimerRef.current = undefined;
            });
        }
      }, 500);
    },
    [activePage, pages],
  );

  const handleCreatePage = useCallback(async () => {
    await flushActivePage();
    const pageNumber = pageEntries.length + 1;
    const page = await pages.createPage({ title: `Untitled ${pageNumber}` });
    latestBlocksRef.current = page.blocks;
    setActivePage(page);
    setDraftTitle(page.title);
    setErrorMessage(null);
  }, [flushActivePage, pageEntries.length, pages]);

  const handleRenamePage = useCallback(async () => {
    if (!activePage) return;
    if (draftTitle.trim() === activePage.title) {
      setDraftTitle(activePage.title);
      return;
    }

    if (!draftTitle.trim()) {
      setDraftTitle(activePage.title);
      setErrorMessage('Page title cannot be empty');
      return;
    }

    try {
      await flushActivePage();
      const renamed = await pages.updatePageTitle({ pageId: activePage.id, title: draftTitle });
      setActivePage(renamed);
      setDraftTitle(renamed.title);
      setErrorMessage(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not rename the page');
    }
  }, [activePage, draftTitle, flushActivePage, pages]);

  const handleDeletePage = useCallback(async () => {
    if (!activePage) return;
    if (pageEntries.length <= 1) {
      setErrorMessage('Keep at least one page in the workspace');
      return;
    }

    if (!window.confirm(`Delete "${activePage.title}"?`)) return;

    try {
      if (saveTimerRef.current !== undefined) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = undefined;
      }

      await pages.deletePage(activePage.id);
      const remainingPages = await pages.listPages();
      const nextPage = remainingPages[0] ? await pages.getPage(remainingPages[0].id) : null;

      if (nextPage) {
        latestBlocksRef.current = nextPage.blocks;
        setActivePage(nextPage);
        setDraftTitle(nextPage.title);
        setPageEntries(await pages.listPages());
      }

      setErrorMessage(null);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Could not delete the page');
    }
  }, [activePage, pageEntries.length, pages]);

  const handleSelectPage = useCallback(
    async (pageId: PageId) => {
      if (activePage?.id === pageId) return;

      await flushActivePage();
      const page = await pages.getPage(pageId);
      if (!page) {
        setErrorMessage('That page no longer exists');
        await refreshPageEntries();
        return;
      }

      latestBlocksRef.current = page.blocks;
      setActivePage(page);
      setDraftTitle(page.title);
      setErrorMessage(null);
    },
    [activePage?.id, flushActivePage, pages, refreshPageEntries],
  );

  if (!activePage) {
    return <main className="app-shell app-shell--loading">Loading LocalBlocks...</main>;
  }

  return (
    <main className="app-shell" data-page-id={activePage.id}>
      <aside className="page-rail" aria-label="Pages">
        <div className="page-rail__header">
          <div>
            <h1>LocalBlocks</h1>
            <p>{isSaving ? 'Saving...' : 'Saved locally'}</p>
          </div>
          <div className="page-actions">
            <button className="icon-button" type="button" onClick={handleCreatePage} aria-label="Create page">
              +
            </button>
            <button
              className="icon-button"
              type="button"
              onClick={handleDeletePage}
              disabled={pageEntries.length <= 1}
              aria-label="Delete page"
            >
              -
            </button>
          </div>
        </div>

        <form
          className="title-editor"
          onSubmit={(event) => {
            event.preventDefault();
            void handleRenamePage();
          }}
        >
          <input
            aria-label="Page title"
            value={draftTitle}
            onChange={(event) => setDraftTitle(event.target.value)}
            onBlur={() => void handleRenamePage()}
          />
        </form>

        <nav className="page-list">
          {pageEntries.map((page) => (
            <button
              className={page.id === activePage.id ? 'page-list__item page-list__item--active' : 'page-list__item'}
              key={page.id}
              type="button"
              onClick={() => void handleSelectPage(page.id)}
            >
              <span>{page.title}</span>
            </button>
          ))}
        </nav>

        {errorMessage ? <div className="status-error">{errorMessage}</div> : null}
      </aside>

      <section className="editor-pane" aria-label="Editor">
        <EditorView
          key={activePage.id}
          apiRef={editorApiRef}
          initialBlocks={activePage.blocks}
          onBlocksChanged={handleBlocksChanged}
        />
      </section>
    </main>
  );
}

function isTauriRuntime(): boolean {
  return typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;
}

export default App;
