import type { Section } from '@/modules/core-types';
import { useSidebarStore } from '../store';
import styles from './SectionRow.module.css';

interface Props {
  section: Section;
  isCollapsed: boolean;
}

export function SectionRow({ section, isCollapsed }: Props) {
  const toggleSectionCollapse = useSidebarStore((s) => s.toggleSectionCollapse);

  return (
    <button
      className={styles.sectionRow}
      onClick={() => toggleSectionCollapse(section.id)}
      aria-expanded={!isCollapsed}
    >
      <span className={`${styles.arrow} ${isCollapsed ? styles.collapsed : ''}`}>
        <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
          <path d="M2 1.5L5.5 4L2 6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
      </span>
      <span className={styles.folderIcon}>
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M1.75 3.5C1.75 2.5335 2.5335 1.75 3.5 1.75H5.25L7 3.5H10.5C11.4665 3.5 12.25 4.2835 12.25 5.25V10.5C12.25 11.4665 11.4665 12.25 10.5 12.25H3.5C2.5335 12.25 1.75 11.4665 1.75 10.5V3.5Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/>
        </svg>
      </span>
      <span className={styles.name}>{section.name}</span>
    </button>
  );
}
