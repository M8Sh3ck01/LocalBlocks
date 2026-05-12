import type { BlockNode, Template } from '@/modules/core-types';

export interface ITemplatesService {
  getTemplate(id: string): Promise<Template>;
  listTemplates(): Promise<Template[]>;
  createTemplate(name: string, description: string | undefined, blocks: BlockNode[]): Promise<Template>;
  deleteTemplate(id: string): Promise<void>;
  cloneBlocks(blocks: BlockNode[]): BlockNode[];
}

export class TemplateNotFoundError extends Error {
  constructor(id: string) { super(`Template not found: ${id}`); this.name = 'TemplateNotFoundError'; }
}

export function createTemplatesService(_storage: unknown): ITemplatesService {
  throw new Error('Not implemented');
}
