import styles from './SidebarHeader.module.css';

export function SidebarHeader() {
  return (
    <div className={styles.header} data-tauri-drag-region>
      <div className={styles.workspaceBrand}>
        <span className={styles.workspaceName}>LocalBlocks</span>
      </div>

      <button className={styles.searchBox} onClick={() => {/* Will open QuickSwitcher */ }}>
        <span className={styles.searchIcon}>
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M10.5 10.5L12.5 12.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M6.5 11.5C9.26142 11.5 11.5 9.26142 11.5 6.5C11.5 3.73858 9.26142 1.5 6.5 1.5C3.73858 1.5 1.5 3.73858 1.5 6.5C1.5 9.26142 3.73858 11.5 6.5 11.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span className={styles.searchPlaceholder}>Search</span>
        <span className={styles.searchBadge}>Ctrl K</span>
      </button>

      <button className={styles.settingsRow}>
        <span className={styles.settingsIcon}>⚙</span>
        <span>Settings</span>
      </button>
    </div>
  );
}
