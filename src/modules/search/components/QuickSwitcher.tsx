import { useState, useEffect } from 'react';
import { Modal, TextInput } from '@mantine/core';
import { useHotkeys } from '@mantine/hooks';
import { useSidebarStore } from '@/modules/sidebar/store';
import { useAppStore } from '@/stores/useAppStore';
import { createSearchService } from '../service';
import styles from './QuickSwitcher.module.css';

const searchService = createSearchService();

export function QuickSwitcher() {
  const [opened, setOpened] = useState(false);
  const [query, setQuery] = useState('');
  const pageEntries = useSidebarStore((s) => s.pageEntries);
  const setActivePageId = useAppStore((s) => s.setActivePageId);

  // Bind Ctrl+K (or Cmd+K on Mac)
  useHotkeys([['mod+K', () => setOpened(true)]]);

  // Update search index when pages change
  useEffect(() => {
    searchService.setPageIndex(pageEntries);
  }, [pageEntries]);

  const results = query ? searchService.search(query).slice(0, 8) : pageEntries.slice(0, 8);

  const handleSelect = (pageId: string) => {
    setActivePageId(pageId);
    setOpened(false);
    setQuery('');
  };

  return (
    <Modal
      opened={opened}
      onClose={() => setOpened(false)}
      withCloseButton={false}
      centered
      size="md"
      padding="0"
      radius="lg"
      classNames={{ content: styles.modal, body: styles.body }}
    >
      <div className={styles.container}>
        <div className={styles.header}>
          <TextInput
            placeholder="Search pages..."
            variant="unstyled"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
            classNames={{ input: styles.input }}
          />
        </div>
        
        <div className={styles.results}>
          {results.length > 0 ? (
            results.map((entry) => (
              <button
                key={entry.id}
                className={styles.resultItem}
                onClick={() => handleSelect(entry.id)}
              >
                <span className={styles.icon}>📄</span>
                <span className={styles.title}>{entry.title}</span>
                <span className={styles.enter}>↵</span>
              </button>
            ))
          ) : (
            <div className={styles.noResults}>No pages found for "{query}"</div>
          )}
        </div>
        
        <div className={styles.footer}>
          <div className={styles.tip}>
            <span className={styles.kbd}>↑↓</span> to navigate
            <span className={styles.kbd}>↵</span> to select
            <span className={styles.kbd}>esc</span> to close
          </div>
        </div>
      </div>
    </Modal>
  );
}
