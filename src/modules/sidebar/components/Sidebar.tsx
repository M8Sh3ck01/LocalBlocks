import styles from './Sidebar.module.css';
import { SidebarHeader } from './SidebarHeader';
import { WorkspaceTree } from './WorkspaceTree';
import { NewPageButton } from './NewPageButton';

export function Sidebar() {
  return (
    <aside className={styles.sidebar}>
      <SidebarHeader />
      <div className={styles.divider} />
      <WorkspaceTree />
      <NewPageButton />
    </aside>
  );
}
