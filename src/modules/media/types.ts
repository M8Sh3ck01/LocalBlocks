import type { MediaAsset } from '@/modules/core-types';

export interface IMediaService {
  importFile(sourcePath: string): Promise<string>;
  deleteAsset(assetId: string): Promise<void>;
  getAbsolutePath(relativePath: string): string;
  listAssets(): Promise<MediaAsset[]>;
}

export class FileImportError extends Error {
  constructor(message: string) { super(message); this.name = 'FileImportError'; }
}

export function createMediaService(_storage: unknown, _workspacePath: string): IMediaService {
  throw new Error('Not implemented');
}
