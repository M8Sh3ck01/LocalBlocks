import styles from './SparkleButton.module.css';

export function SparkleButton() {
  return (
    <button className={styles.sparkle} title="AI Assistant (Coming Soon)">
      <div className={styles.glow} />
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2L14.5 9L22 11.5L14.5 14L12 21L9.5 14L2 11.5L9.5 9L12 2Z" fill="white" fillOpacity="0.9"/>
      </svg>
    </button>
  );
}
