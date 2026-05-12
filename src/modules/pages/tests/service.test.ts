import { describe, expect, it, vi } from 'vitest';
import { createMemoryStorageService } from '@/modules/storage';
import { createPagesService } from '../service';
import { PageValidationError } from '../types';

describe('pages service', () => {
  it('creates a page with a default empty paragraph', async () => {
    const storage = createMemoryStorageService({ workspacePath: 'C:/workspace' });
    const pages = createPagesService(storage);

    const page = await pages.createPage({ title: '  Notes  ' });

    expect(page.title).toBe('Notes');
    expect(page.blocks).toHaveLength(1);
    expect(page.blocks[0].type).toBe('paragraph');
    await expect(pages.loadPageContent(page.id)).resolves.toEqual(page.blocks);
  });

  it('updates title and content through storage', async () => {
    const storage = createMemoryStorageService({ workspacePath: 'C:/workspace' });
    const pages = createPagesService(storage);
    const page = await pages.createPage({ title: 'Draft' });

    await pages.updatePageTitle({ pageId: page.id, title: 'Published' });
    await pages.savePageContent(page.id, [
      {
        id: 'heading',
        type: 'heading',
        props: {
          level: 1,
          text: [{ text: 'Published' }],
        },
      },
    ]);

    const entries = await pages.listPages();
    const loaded = await pages.getPage(page.id);

    expect(entries).toEqual([{ id: page.id, title: 'Published', updatedAt: loaded?.updatedAt }]);
    expect(loaded?.blocks[0].type).toBe('heading');
  });

  it('notifies subscribers after page changes', async () => {
    const storage = createMemoryStorageService({ workspacePath: 'C:/workspace' });
    const pages = createPagesService(storage);
    const listener = vi.fn();
    const unsubscribe = pages.onPagesChanged(listener);

    const page = await pages.createPage({ title: 'One' });
    await pages.updatePageTitle({ pageId: page.id, title: 'Two' });
    await pages.deletePage(page.id);
    unsubscribe();
    await pages.createPage({ title: 'Three' });

    expect(listener).toHaveBeenCalledTimes(3);
  });

  it('rejects empty page titles', async () => {
    const storage = createMemoryStorageService({ workspacePath: 'C:/workspace' });
    const pages = createPagesService(storage);

    await expect(pages.createPage({ title: '   ' })).rejects.toBeInstanceOf(PageValidationError);
  });

  it('lists the most recently saved page first', async () => {
    const storage = createMemoryStorageService({ workspacePath: 'C:/workspace' });
    const pages = createPagesService(storage);
    const first = await pages.createPage({ title: 'First' });
    const second = await pages.createPage({ title: 'Second' });

    await pages.savePageContent(first.id, [
      {
        id: 'updated-first',
        type: 'paragraph',
        props: {
          text: [{ text: 'Updated first' }],
        },
      },
    ]);

    const entries = await pages.listPages();

    expect(entries[0].id).toBe(first.id);
    expect(entries[1].id).toBe(second.id);
  });
});
