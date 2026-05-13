import { useEffect } from 'react';
import { Sidebar } from '@/modules/sidebar/components/Sidebar';
import { EditorPane } from '@/components/EditorPane';
import { QuickSwitcher } from '@/modules/search/components/QuickSwitcher';
import { useAppStore } from '@/stores/useAppStore';
import { useSidebarStore } from '@/modules/sidebar/store';
import { pagesService, sectionsService } from '@/lib/services';
import './App.css';

export default function App() {
  const isSidebarOpen = useAppStore((s) => s.isSidebarOpen);
  const { setSections, setPageEntries, setLoading } = useSidebarStore();

  // Initial load and sync
  useEffect(() => {
    let cancelled = false;

    async function init() {
      setLoading(true);
      try {
        const [sections, entries] = await Promise.all([
          sectionsService.listSections(),
          pagesService.listPageEntries(),
        ]);
        
        if (!cancelled) {
          setSections(sections);
          setPageEntries(entries);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    void init();

    // Subscribe to changes
    const unsubscribe = pagesService.onPagesChanged(async () => {
      const [sections, entries] = await Promise.all([
        sectionsService.listSections(),
        pagesService.listPageEntries(),
      ]);
      if (!cancelled) {
        setSections(sections);
        setPageEntries(entries);
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [setSections, setPageEntries, setLoading]);

  return (
    <main className="app-shell">
      {isSidebarOpen && (
        <div className="sidebar-slot">
          <Sidebar />
        </div>
      )}
      <div className="editor-slot">
        <EditorPane />
      </div>
      <QuickSwitcher />
    </main>
  );
}
