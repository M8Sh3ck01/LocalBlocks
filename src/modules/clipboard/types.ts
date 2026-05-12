import type { BlockNode } from '@/modules/core-types';

export interface IClipboardService {
  handlePaste(clipboardData: DataTransfer): Promise<BlockNode[]>;
}

export class PasteParseError extends Error {
  constructor(message: string) { super(message); this.name = 'PasteParseError'; }
}

export function createClipboardService(_mediaService: unknown): IClipboardService {
  throw new Error('Not implemented');
}
