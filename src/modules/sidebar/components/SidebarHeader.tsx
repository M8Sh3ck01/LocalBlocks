import styles from './SidebarHeader.module.css';

export function SidebarHeader() {
  return (
    <div className={styles.header}>
      <button className={styles.searchBox} onClick={() => {/* Will open QuickSwitcher */}}>
        <span className={styles.searchIcon}>⌕</span>
        <span className={styles.searchPlaceholder}>Search</span>
        <span className={styles.searchBadge}>Ctrl+K</span>
      </button>
      <button className={styles.settingsRow}>
        <span className={styles.settingsIcon}>⚙</span>
        <span>Settings</span>
      </button>
    </div>
  );
}
