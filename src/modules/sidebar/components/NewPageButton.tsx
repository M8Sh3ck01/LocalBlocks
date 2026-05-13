import { pagesService } from '@/lib/services';
import { useAppStore } from '@/stores/useAppStore';
import styles from './NewPageButton.module.css';

export function NewPageButton() {
  const setActivePageId = useAppStore((s) => s.setActivePageId);

  const handleCreate = async () => {
    const page = await pagesService.createPage({ title: 'Untitled' });
    setActivePageId(page.id);
  };

  return (
    <div className={styles.footer}>
      <button className={styles.button} onClick={handleCreate}>
        <span className={styles.plus}>+</span>
        <span>New page</span>
      </button>
    </div>
  );
}
