export type MemoryCategory =
  | 'Ideas'
  | 'Moments'
  | 'Discoveries'
  | 'Recommendations'
  | 'Inspiration';

export const MEMORY_CATEGORIES: MemoryCategory[] = [
  'Ideas',
  'Moments',
  'Discoveries',
  'Recommendations',
  'Inspiration',
];

export type MemorySourceApp =
  | 'manual'
  | 'google_photos'
  | 'apple_photos'
  | 'google_drive'
  | 'apple_notes'
  | 'google_keep'
  | 'notion'
  | 'instagram_saved'
  | 'json_import'
  | 'text_import';

export const SOURCE_APP_LABELS: Record<MemorySourceApp, string> = {
  manual: 'Manual entry',
  google_photos: 'Google Photos',
  apple_photos: 'Apple Photos',
  google_drive: 'Google Drive',
  apple_notes: 'Apple Notes',
  google_keep: 'Google Keep',
  notion: 'Notion',
  instagram_saved: 'Instagram Saved',
  json_import: 'JSON import',
  text_import: 'Text / Markdown import',
};

export type SourceIntegrationStatus =
  | 'available_for_import'
  | 'planned'
  | 'requires_native_app'
  | 'not_yet_supported';

export interface MemorySourceDefinition {
  id: string;
  appKey: MemorySourceApp;
  name: string;
  status: SourceIntegrationStatus;
  statusLabel:
    | 'Available for import'
    | 'Planned'
    | 'Requires native app'
    | 'Not yet supported';
  description: string;
  importAccept?: string;
}

export interface MemoryAttachment {
  id: string;
  type: 'image';
  urlOrData: string;
  caption?: string;
}

export interface ReflectionNote {
  id: string;
  note: string;
  createdAt: string;
}

export interface MemoryAiMetadata {
  status: 'not_analyzed' | 'pending' | 'ready';
  summary?: string;
  suggestedTags?: string[];
  themes?: string[];
  analyzedAt?: string;
  provider?: string;
}

export interface MemoryItem {
  id: string;
  title: string;
  description: string;
  category: MemoryCategory;
  tags: string[];
  sourceApp: MemorySourceApp;
  source?: string;
  url?: string;
  image?: string;
  attachments?: MemoryAttachment[];
  isSample?: boolean;
  isDemo?: boolean;
  createdAt: string;
  importedAt?: string;
  lastRevisitedAt?: string;
  reflections: ReflectionNote[];
  aiMetadata?: MemoryAiMetadata;
}

export type ViewTab = 'home' | 'collection' | 'rediscover' | 'sources';

export type SortOption = 'newest' | 'oldest' | 'alphabetical' | 'revisited';

export type OriginScopeFilter = 'all' | 'personal' | 'demo';

export interface ToastNotification {
  id: string;
  type: 'success' | 'error';
  message: string;
}
