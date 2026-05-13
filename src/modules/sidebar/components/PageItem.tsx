import type { PageEntry } from '@/modules/pages/types';
import { useAppStore } from '@/stores/useAppStore';
import { pagesService } from '@/lib/services';
import { Menu } from '@mantine/core';
import styles from './PageItem.module.css';

interface Props {
  entry: PageEntry;
  isActive: boolean;
  indented: boolean;
}

export function PageItem({ entry, isActive, indented }: Props) {
  const setActivePageId = useAppStore((s) => s.setActivePageId);

  const handleClick = () => {
    setActivePageId(entry.id);
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(`Delete "${entry.title}"?`)) {
      await pagesService.deletePage(entry.id);
    }
  };

  return (
    <div className={`${styles.itemContainer} ${isActive ? styles.active : ''} ${indented ? styles.indented : ''}`}>
      <button className={styles.item} onClick={handleClick}>
        <span className={styles.fileIcon}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M8.75 1.75H3.5C2.5335 1.75 1.75 2.5335 1.75 3.5V10.5C1.75 11.4665 2.5335 12.25 3.5 12.25H10.5C11.4665 12.25 12.25 11.4665 12.25 10.5V5.25L8.75 1.75Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/>
            <path d="M8.75 1.75V5.25H12.25" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/>
          </svg>
        </span>
        <span className={styles.title}>{entry.title}</span>
      </button>

      <div className={styles.actions}>
        <Menu position="bottom-end" shadow="md" width={160} withinPortal>
          <Menu.Target>
            <button className={styles.menuButton} aria-label="Page actions">•••</button>
          </Menu.Target>
          <Menu.Dropdown>
            <Menu.Item onClick={() => {/* Focus title logic */}}>Rename</Menu.Item>
            <Menu.Divider />
            <Menu.Item color="red" onClick={handleDelete}>Delete</Menu.Item>
          </Menu.Dropdown>
        </Menu>
      </div>
    </div>
  );
}
