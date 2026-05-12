import { describe, expect, it } from 'vitest';
import { createMemoryStorageService, createSqlStorageServiceForTest } from '../service';
import type { MediaAsset, Page, Template } from '@/modules/core-types';

const samplePage: Page = {
  id: 'page-1',
  title: 'First Page',
  createdAt: 100,
  updatedAt: 200,
  blocks: [
    {
      id: 'block-1',
      type: 'paragraph',
      props: {
        text: [{ text: 'Hello', formats: { bold: true } }],
      },
    },
  ],
};

describe('storage service', () => {
  it('stores and updates pages with block JSON', async () => {
    const storage = createMemoryStorageService({ workspacePath: 'C:/workspace' });

    await storage.createPage(samplePage);
    await expect(storage.getPage(samplePage.id)).resolves.toEqual(samplePage);

    await storage.updatePageBlocks(samplePage.id, [
      {
        id: 'block-2',
        type: 'heading',
        props: {
          level: 2,
          text: [{ text: 'Updated' }],
        },
      },
    ]);

    const updated = await storage.getPage(samplePage.id);
    expect(updated?.blocks).toEqual([
      {
        id: 'block-2',
        type: 'heading',
        props: {
          level: 2,
          text: [{ text: 'Updated' }],
        },
      },
    ]);
    expect(updated?.updatedAt).toBeGreaterThan(samplePage.updatedAt);
  });

  it('stores templates and media asset metadata', async () => {
    const storage = createMemoryStorageService({ workspacePath: 'C:/workspace' });

    const template: Template = {
      id: 'template-1',
      name: 'Meeting',
      description: 'Meeting notes',
      blocks: samplePage.blocks,
      createdAt: 300,
      isBuiltIn: false,
    };
    const asset: MediaAsset = {
      id: 'asset-1',
      originalFileName: 'diagram.png',
      mimeType: 'image/png',
      relativePath: 'media/diagram.png',
      sizeBytes: 1024,
      createdAt: 400,
    };

    await storage.createTemplate(template);
    await storage.registerAsset(asset);

    await expect(storage.getTemplate(template.id)).resolves.toEqual(template);
    await expect(storage.getAsset(asset.id)).resolves.toEqual(asset);
    expect(storage.getAbsolutePath(asset.relativePath)).toBe('C:/workspace/media/diagram.png');
  });

  it('initializes SQL schema lazily before first write', async () => {
    const executed: string[] = [];
    const selectedRows: unknown[] = [];
    const storage = createSqlStorageServiceForTest(
      { workspacePath: 'C:/workspace', databaseUrl: 'sqlite:test.db' },
      async () => ({
        async execute(query) {
          executed.push(query);
          return { rowsAffected: 1 };
        },
        async select<T>() {
          return selectedRows as T;
        },
      }),
    );

    await storage.createPage(samplePage);

    expect(executed[0]).toContain('CREATE TABLE IF NOT EXISTS pages');
    expect(executed.some((statement) => statement.includes('CREATE TABLE IF NOT EXISTS templates'))).toBe(true);
    expect(executed.some((statement) => statement.includes('CREATE TABLE IF NOT EXISTS media_assets'))).toBe(true);
    expect(executed.some((statement) => statement.includes('CREATE TABLE IF NOT EXISTS settings'))).toBe(true);
    expect(executed[executed.length - 1]).toContain('INSERT INTO pages');
  });
});
