import { MemorySourceDefinition } from '../types/memory';

export const MEMORY_SOURCES: MemorySourceDefinition[] = [
  {
    id: 'src-notion',
    appKey: 'notion',
    name: 'Notion',
    status: 'available_for_import',
    statusLabel: 'Available for import',
    description:
      'Export pages or notes from Notion as Markdown (.md) or plain text (.txt) and import them here with dates preserved.',
    importAccept: '.md,.markdown,.txt,.json',
  },
  {
    id: 'src-google-keep',
    appKey: 'google_keep',
    name: 'Google Keep',
    status: 'available_for_import',
    statusLabel: 'Available for import',
    description:
      'Import exported Google Takeout Keep notes (.json or .txt), keeping original timestamps, labels, and links.',
    importAccept: '.json,.txt',
  },
  {
    id: 'src-google-drive',
    appKey: 'google_drive',
    name: 'Google Drive',
    status: 'planned',
    statusLabel: 'Planned',
    description:
      'Direct Google Drive sync is planned for a future release. Today, you can download documents as .txt or .md and import them manually.',
    importAccept: '.txt,.md,.markdown',
  },
  {
    id: 'src-google-photos',
    appKey: 'google_photos',
    name: 'Google Photos',
    status: 'planned',
    statusLabel: 'Planned',
    description:
      'Planned web integration for bringing in photo moments alongside original capture dates.',
  },
  {
    id: 'src-apple-notes',
    appKey: 'apple_notes',
    name: 'Apple Notes',
    status: 'requires_native_app',
    statusLabel: 'Requires native app',
    description:
      'Direct Apple Notes access requires the upcoming Mac and iPhone apps. Exported .txt or .md notes can still be imported manually.',
    importAccept: '.txt,.md,.markdown',
  },
  {
    id: 'src-apple-photos',
    appKey: 'apple_photos',
    name: 'Apple Photos',
    status: 'requires_native_app',
    statusLabel: 'Requires native app',
    description:
      'Reading your Apple Photos library directly requires native macOS and iOS permissions.',
  },
  {
    id: 'src-instagram-saved',
    appKey: 'instagram_saved',
    name: 'Instagram Saved',
    status: 'not_yet_supported',
    statusLabel: 'Not yet supported',
    description:
      'Instagram does not provide a sync API for saved posts. You can still save links individually via Add Memory.',
  },
];
