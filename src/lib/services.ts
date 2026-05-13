import { createPagesService } from '@/modules/pages';
import { createSectionsService } from '@/modules/sections';
import { createStorageService } from '@/modules/storage';

const workspacePath = 'LocalBlocks';

// Initialize storage first
export const storageService = createStorageService({ workspacePath });

// Initialize domain services with storage
export const pagesService = createPagesService(storageService);
export const sectionsService = createSectionsService(storageService);
