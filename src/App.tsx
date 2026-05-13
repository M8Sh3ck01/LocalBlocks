import { useEffect } from 'react';
import { Sidebar } from '@/modules/sidebar/components/Sidebar';
import { EditorPane } from '@/components/EditorPane';
import { QuickSwitcher } from '@/modules/search/components/QuickSwitcher';
import { useAppStore } from '@/stores/useAppStore';
import { useSidebarStore } from '@/modules/sidebar/store';
import { pagesService } from '@/lib/services';
import './App.css';

export default function App() {
  const isSidebarOpen = useAppStore((s) => s.isSidebarOpen);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);
  const activePageId = useAppStore((s) => s.activePageId);
  const setActivePageId = useAppStore((s) => s.setActivePageId);
  const { setPageEntries, setLoading } = useSidebarStore();

  // Load last active page on startup
  useEffect(() => {
    const lastPageId = localStorage.getItem('lastActivePageId');
    if (lastPageId) {
      setActivePageId(lastPageId);
    }
  }, [setActivePageId]);

  // Persist active page
  useEffect(() => {
    if (activePageId) {
      localStorage.setItem('lastActivePageId', activePageId);
    } else {
      localStorage.removeItem('lastActivePageId');
    }
  }, [activePageId]);

  // Global Hotkeys
  useEffect(() => {
    const handleKeyDown = async (e: KeyboardEvent) => {
      // Ctrl + N: New Page
      if (e.ctrlKey && e.key === 'n') {
        e.preventDefault();
        const page = await pagesService.createPage({ title: 'Untitled' });
        setActivePageId(page.id);
      }
      // Ctrl + K: Search
      if (e.ctrlKey && e.key === 'k') {
        e.preventDefault();
        // The QuickSwitcher already listens for this, but we can explicitly trigger if needed
      }
      // Ctrl + \ : Toggle Sidebar
      if (e.ctrlKey && e.key === '\\') {
        e.preventDefault();
        toggleSidebar();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setActivePageId, toggleSidebar]);

  // Initial load and sync
  useEffect(() => {
    let cancelled = false;

    async function init() {
      setLoading(true);
      try {
        const entries = await pagesService.listPageEntries();
        if (!cancelled) {
          setPageEntries(entries);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void init();

    // Subscribe to changes
    const unsubscribe = pagesService.onPagesChanged(async () => {
      const entries = await pagesService.listPageEntries();
      if (!cancelled) {
        setPageEntries(entries);
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [setPageEntries, setLoading]);

  return (
    <main className="app-shell">
      {isSidebarOpen && <Sidebar />}
      <EditorPane />
      <QuickSwitcher />
    </main>
  );
}
