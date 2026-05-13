import type { IStorageService } from '@/modules/storage';
import type { Section, SectionId } from '@/modules/core-types';
import type { ISectionsService, ICreateSectionOptions } from './types';

export function createSectionsService(storage: IStorageService): ISectionsService {
  return new SectionsService(storage);
}

class SectionsService implements ISectionsService {
  constructor(private readonly storage: IStorageService) {}

  async createSection(options: ICreateSectionOptions): Promise<Section> {
    const section: Section = {
      id: crypto.randomUUID(),
      name: options.name,
      createdAt: Date.now(),
      displayOrder: 0, // Default to top
    };

    await this.storage.createSection(section);
    return section;
  }

  async renameSection(sectionId: SectionId, name: string): Promise<Section> {
    const section = await this.storage.getSection(sectionId);
    if (!section) throw new Error(`Section not found: ${sectionId}`);

    const updated = { ...section, name };
    await this.storage.updateSection(updated);
    return updated;
  }

  async deleteSection(sectionId: SectionId): Promise<void> {
    await this.storage.deleteSection(sectionId);
  }

  async listSections(): Promise<Section[]> {
    return this.storage.listSections();
  }
}
