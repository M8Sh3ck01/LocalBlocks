import { useEffect, useState, useCallback } from 'react';
import { useAppStore } from '@/stores/useAppStore';
import styles from './Sidebar.module.css';
import { SidebarHeader } from './SidebarHeader';
import { WorkspaceTree } from './WorkspaceTree';
import { NewPageButton } from './NewPageButton';

export function Sidebar() {
  const sidebarWidth = useAppStore((s) => s.sidebarWidth);
  const setSidebarWidth = useAppStore((s) => s.setSidebarWidth);
  const isSidebarOpen = useAppStore((s) => s.isSidebarOpen);
  const [isResizing, setIsResizing] = useState(false);

  const startResizing = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  }, []);

  const stopResizing = useCallback(() => {
    setIsResizing(false);
    document.body.classList.remove('is-resizing');
  }, []);

  const resize = useCallback((e: MouseEvent) => {
    if (isResizing) {
      const newWidth = e.clientX;
      if (newWidth >= 200 && newWidth <= 600) {
        setSidebarWidth(newWidth);
      }
    }
  }, [isResizing, setSidebarWidth]);

  useEffect(() => {
    if (isResizing) {
      document.body.classList.add('is-resizing');
      window.addEventListener('mousemove', resize);
      window.addEventListener('mouseup', stopResizing);
    } else {
      window.removeEventListener('mousemove', resize);
      window.removeEventListener('mouseup', stopResizing);
    }

    return () => {
      window.removeEventListener('mousemove', resize);
      window.removeEventListener('mouseup', stopResizing);
    };
  }, [isResizing, resize, stopResizing]);

  if (!isSidebarOpen) return null;

  return (
    <aside 
      className={styles.sidebar} 
      style={{ width: `${sidebarWidth}px`, transition: isResizing ? 'none' : undefined }}
    >
      <SidebarHeader />
      <div className={styles.divider} />
      
      <div className={styles.scrollArea}>
        <WorkspaceTree />
      </div>

      <div className={styles.footer}>
        <NewPageButton />
      </div>

      <div 
        className={`${styles.resizeHandle} ${isResizing ? styles.isResizing : ''}`}
        onMouseDown={startResizing}
      />
    </aside>
  );
}
