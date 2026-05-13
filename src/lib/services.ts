import { createPagesService } from '@/modules/pages';
import { createStorageService } from '@/modules/storage';

const workspacePath = 'LocalBlocks';

// Initialize storage first
export const storageService = createStorageService({ workspacePath });

// Initialize domain services with storage
export const pagesService = createPagesService(storageService);
