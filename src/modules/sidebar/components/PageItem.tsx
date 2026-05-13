import type { TreeNode } from './WorkspaceTree';
import { useAppStore } from '@/stores/useAppStore';
import { useSidebarStore } from '../store';
import { pagesService } from '@/lib/services';
import { Menu } from '@mantine/core';
import styles from './PageItem.module.css';

interface Props {
  node: TreeNode;
  depth: number;
}

export function PageItem({ node, depth }: Props) {
  const setActivePageId = useAppStore((s) => s.setActivePageId);
  const activePageId = useAppStore((s) => s.activePageId);
  const { collapsedPages, togglePageCollapse } = useSidebarStore();
  
  const isActive = activePageId === node.id;
  const hasChildren = node.children.length > 0;
  const isCollapsed = collapsedPages.has(node.id);

  const handleClick = () => {
    setActivePageId(node.id);
  };

  const handleToggle = (e: React.MouseEvent) => {
    e.stopPropagation();
    togglePageCollapse(node.id);
  };

  const handleCreateChild = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isCollapsed) {
      togglePageCollapse(node.id);
    }
    try {
      const child = await pagesService.createPage({ 
        title: 'Untitled', 
        parentId: node.id 
      });
      setActivePageId(child.id);
    } catch (error) {
      console.error('Failed to create child page:', error);
    }
  };

  const handleDelete = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(`Delete "${node.title}" and all its subpages?`)) {
      await pagesService.deletePage(node.id);
    }
  };

  return (
    <div className={styles.itemWrapper}>
      <div 
        className={`${styles.itemContainer} ${isActive ? styles.active : ''}`}
        style={{ paddingLeft: `${8 + depth * 16}px` }}
      >
        <button 
          className={`${styles.toggle} ${isCollapsed ? styles.collapsed : ''} ${!hasChildren ? styles.hidden : ''}`}
          onClick={handleToggle}
        >
          <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
            <path d="M2 1.5L5.5 4L2 6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </button>

        <button className={styles.item} onClick={handleClick}>
          <span className={styles.fileIcon}>
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <path d="M8.75 1.75H3.5C2.5335 1.75 1.75 2.5335 1.75 3.5V10.5C1.75 11.4665 2.5335 12.25 3.5 12.25H10.5C11.4665 12.25 12.25 11.4665 12.25 10.5V5.25L8.75 1.75Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/>
              <path d="M8.75 1.75V5.25H12.25" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round"/>
            </svg>
          </span>
          <span className={styles.title}>{node.title}</span>
        </button>

        <div className={styles.actions}>
          <button className={styles.addButton} onClick={handleCreateChild} title="Add subpage">
            <svg width="12" height="12" viewBox="0 0 14 14" fill="none">
              <path d="M7 2.91666V11.0833" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M2.91669 7H11.0834" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </button>
          
          <Menu position="bottom-end" shadow="md" width={160} withinPortal>
            <Menu.Target>
              <button className={styles.menuButton} aria-label="Page actions">•••</button>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item onClick={() => {/* Focus logic */}}>Rename</Menu.Item>
              <Menu.Divider />
              <Menu.Item color="red" onClick={handleDelete}>Delete</Menu.Item>
            </Menu.Dropdown>
          </Menu>
        </div>
      </div>

      {!isCollapsed && hasChildren && (
        <div className={styles.children}>
          {node.children.map((child) => (
            <PageItem key={child.id} node={child} depth={depth + 1} />
          ))}
        </div>
      )}
    </div>
  );
}
