import type { Section, SectionId } from '@/modules/core-types';

export interface ICreateSectionOptions {
  name: string;
}

export interface ISectionsService {
  createSection(options: ICreateSectionOptions): Promise<Section>;
  renameSection(sectionId: SectionId, name: string): Promise<Section>;
  deleteSection(sectionId: SectionId): Promise<void>;
  listSections(): Promise<Section[]>;
}
