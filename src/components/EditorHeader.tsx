import { useState, useEffect, useRef } from 'react';
import type { PageId } from '@/modules/core-types';
import { pagesService } from '@/lib/services';
import { useSidebarStore } from '@/modules/sidebar/store';
import styles from './EditorHeader.module.css';

interface Props {
  pageId: PageId;
}

export function EditorHeader({ pageId }: Props) {
  const pageEntries = useSidebarStore((s) => s.pageEntries);
  const entry = pageEntries.find((p) => p.id === pageId);
  const [title, setTitle] = useState(entry?.title ?? 'Untitled');
  const inputRef = useRef<HTMLInputElement>(null);

  // Sync title when switching pages
  useEffect(() => {
    if (entry) {
      setTitle(entry.title);
      
      // Auto-focus if it's a newly created "Untitled" page
      if (entry.title === 'Untitled') {
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    }
  }, [pageId, entry]);

  const handleBlur = async () => {
    const trimmed = title.trim() || 'Untitled';
    if (trimmed === entry?.title) return;

    setTitle(trimmed);
    await pagesService.updatePageTitle({ pageId, title: trimmed });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      inputRef.current?.blur();
      // Optional: focus the editor's first block here
    }
  };

  return (
    <div className={styles.titleWrapper}>
      <input
        ref={inputRef}
        className={styles.titleInput}
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onBlur={handleBlur}
        onKeyDown={handleKeyDown}
        placeholder="Untitled"
        spellCheck={false}
      />
    </div>
  );
}
