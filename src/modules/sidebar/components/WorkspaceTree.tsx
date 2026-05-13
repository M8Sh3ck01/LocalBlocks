import { useSidebarStore } from '../store';
import { useAppStore } from '@/stores/useAppStore';
import { SectionRow } from './SectionRow';
import { PageItem } from './PageItem';
import styles from './WorkspaceTree.module.css';

export function WorkspaceTree() {
  const { sections, pageEntries, collapsedSections } = useSidebarStore();
  const activePageId = useAppStore((s) => s.activePageId);

  const ungrouped = pageEntries.filter((p) => p.sectionId === null);

  return (
    <nav className={styles.tree}>
      <span className={styles.workspaceLabel}>WORKSPACE</span>

      {sections.map((section) => {
        const pages = pageEntries.filter((p) => p.sectionId === section.id);
        const isCollapsed = collapsedSections.has(section.id);

        return (
          <div key={section.id}>
            <SectionRow section={section} isCollapsed={isCollapsed} />
            {!isCollapsed && pages.map((page) => (
              <PageItem
                key={page.id}
                entry={page}
                isActive={page.id === activePageId}
                indented
              />
            ))}
          </div>
        );
      })}

      {ungrouped.length > 0 && sections.length > 0 && (
        <div className={styles.spacer} />
      )}

      {ungrouped.map((page) => (
        <PageItem
          key={page.id}
          entry={page}
          isActive={page.id === activePageId}
          indented={false}
        />
      ))}
    </nav>
  );
}
