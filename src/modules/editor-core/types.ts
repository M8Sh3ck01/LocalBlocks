import type { BlockNode, BlockId } from '@/modules/core-types';

export interface IEditorAPI {
  getBlocks(): BlockNode[];
  setBlocks(blocks: BlockNode[]): void;
  insertBlocks(blocks: BlockNode[], position: number): void;
  updateBlock(blockId: BlockId, updatedBlock: BlockNode): void;
  deleteBlock(blockId: BlockId): void;
  focus(): void;
}

export class EditorNotInitializedError extends Error {
  constructor() { super('Editor not initialized'); this.name = 'EditorNotInitializedError'; }
}
