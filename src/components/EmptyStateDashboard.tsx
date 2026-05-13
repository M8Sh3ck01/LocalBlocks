import { useAppStore } from '@/stores/useAppStore';
import { pagesService } from '@/lib/services';
import styles from './EmptyStateDashboard.module.css';

export function EmptyStateDashboard() {
  const setActivePageId = useAppStore((s) => s.setActivePageId);
  const toggleSidebar = useAppStore((s) => s.toggleSidebar);

  const handleCreatePage = async () => {
    try {
      const page = await pagesService.createPage({ title: 'Untitled' });
      setActivePageId(page.id);
    } catch (error) {
      console.error('Failed to create page:', error);
    }
  };

  const handleSearch = () => {
    // Dispatch a custom event that QuickSwitcher listens to
    window.dispatchEvent(new KeyboardEvent('keydown', { ctrlKey: true, key: 'k' }));
  };

  return (
    <div className={styles.container}>
      <div className={styles.content}>
        <div className={styles.hero}>
          <h1 className={styles.title}>LocalBlocks</h1>
          <p className={styles.subtitle}>Your ideas, beautifully organized and stored locally.</p>
        </div>

        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>Start</h2>
          <div className={styles.commandList}>
            <button className={styles.commandItem} onClick={handleCreatePage}>
              <span className={styles.commandLabel}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '10px', opacity: 0.7 }}>
                  <path d="M12 5v14M5 12h14"/>
                </svg>
                Create New Page
              </span>
              <span className={styles.shortcut}>Ctrl + N</span>
            </button>

            <button className={styles.commandItem} onClick={handleSearch}>
              <span className={styles.commandLabel}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '10px', opacity: 0.7 }}>
                  <circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/>
                </svg>
                Search Everything
              </span>
              <span className={styles.shortcut}>Ctrl + K</span>
            </button>

            <button className={styles.commandItem} onClick={toggleSidebar}>
              <span className={styles.commandLabel}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '10px', opacity: 0.7 }}>
                  <rect width="18" height="18" x="3" y="3" rx="2" ry="2"/><path d="M9 3v18"/>
                </svg>
                Toggle Sidebar
              </span>
              <span className={styles.shortcut}>Ctrl + \</span>
            </button>
          </div>
        </div>

        <div className={styles.footer}>
          <div className={styles.feature}>
            <span className={styles.check}>✓</span>
            <span>Local-First</span>
          </div>
          <div className={styles.feature}>
            <span className={styles.check}>✓</span>
            <span>Privacy-focused</span>
          </div>
        </div>
      </div>
    </div>
  );
}
