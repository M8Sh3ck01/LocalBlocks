import { useSidebarStore } from '../store';
import { PageItem } from '@/modules/sidebar/components/PageItem';
import type { PageEntry } from '@/modules/pages/types';
import type { PageId } from '@/modules/core-types';
import styles from './WorkspaceTree.module.css';

export interface TreeNode extends PageEntry {
  children: TreeNode[];
}

function buildTree(entries: PageEntry[], parentId: PageId | null = null): TreeNode[] {
  return entries
    .filter((e) => e.parentId === parentId)
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((e) => ({
      ...e,
      children: buildTree(entries, e.id),
    }));
}

export function WorkspaceTree() {
  const { pageEntries } = useSidebarStore();
  const tree = buildTree(pageEntries);

  return (
    <nav className={styles.tree}>
      <span className={styles.workspaceLabel}>WORKSPACE</span>
      {tree.map((node) => (
        <PageItem key={node.id} node={node} depth={0} />
      ))}
    </nav>
  );
}
