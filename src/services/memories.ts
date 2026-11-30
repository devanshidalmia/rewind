import {
  MEMORY_CATEGORIES,
  MemoryAiMetadata,
  MemoryAttachment,
  MemoryCategory,
  MemoryItem,
  MemorySourceApp,
  OriginScopeFilter,
  ReflectionNote,
  SOURCE_APP_LABELS,
  SortOption,
} from '../types/memory';
import { generateId, isHttpUrl, isValidImageSource } from './dates';

const VALID_SOURCE_APPS = Object.keys(SOURCE_APP_LABELS) as MemorySourceApp[];

export interface MemoryPayload {
  title: string;
  description: string;
  category: MemoryCategory;
  tags: string[];
  source?: string;
  url?: string;
  image?: string;
  createdAt: string;
}

function normalizeCategory(value: unknown): MemoryCategory {
  if (
    typeof value === 'string' &&
    (MEMORY_CATEGORIES as string[]).includes(value)
  ) {
    return value as MemoryCategory;
  }
  return 'Ideas';
}

function normalizeSourceApp(value: unknown): MemorySourceApp {
  if (
    typeof value === 'string' &&
    (VALID_SOURCE_APPS as string[]).includes(value)
  ) {
    return value as MemorySourceApp;
  }
  return 'manual';
}

function sanitizeReflections(raw: unknown): ReflectionNote[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === 'object'
    )
    .map((item) => {
      const note = typeof item.note === 'string' ? item.note.trim() : '';
      const createdAt =
        typeof item.createdAt === 'string' &&
        !Number.isNaN(new Date(item.createdAt).getTime())
          ? item.createdAt
          : new Date().toISOString();
      const id =
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim()
          : generateId('ref');
      return { id, note, createdAt };
    })
    .filter((item) => item.note.length > 0);
}

function sanitizeAttachments(
  rawAttachments: unknown,
  legacyImage?: string
): MemoryAttachment[] | undefined {
  const list: MemoryAttachment[] = [];

  if (Array.isArray(rawAttachments)) {
    for (const entry of rawAttachments) {
      if (!entry || typeof entry !== 'object') continue;
      const obj = entry as Record<string, unknown>;
      const urlOrData =
        typeof obj.urlOrData === 'string' ? obj.urlOrData.trim() : '';
      if (!isValidImageSource(urlOrData)) continue;
      list.push({
        id:
          typeof obj.id === 'string' && obj.id.trim()
            ? obj.id.trim()
            : generateId('att'),
        type: 'image',
        urlOrData,
        caption:
          typeof obj.caption === 'string' && obj.caption.trim()
            ? obj.caption.trim()
            : undefined,
      });
    }
  }

  if (
    legacyImage &&
    isValidImageSource(legacyImage) &&
    !list.some((a) => a.urlOrData === legacyImage)
  ) {
    list.unshift({
      id: generateId('att'),
      type: 'image',
      urlOrData: legacyImage,
    });
  }

  return list.length > 0 ? list : undefined;
}

function sanitizeAiMetadata(raw: unknown): MemoryAiMetadata {
  if (!raw || typeof raw !== 'object') {
    return { status: 'not_analyzed' };
  }
  const obj = raw as Record<string, unknown>;
  const status =
    obj.status === 'ready' || obj.status === 'pending'
      ? obj.status
      : 'not_analyzed';

  return {
    status,
    summary:
      typeof obj.summary === 'string' && obj.summary.trim()
        ? obj.summary.trim()
        : undefined,
    suggestedTags: Array.isArray(obj.suggestedTags)
      ? obj.suggestedTags.filter((t): t is string => typeof t === 'string')
      : undefined,
    themes: Array.isArray(obj.themes)
      ? obj.themes.filter((t): t is string => typeof t === 'string')
      : undefined,
    analyzedAt:
      typeof obj.analyzedAt === 'string' &&
      !Number.isNaN(new Date(obj.analyzedAt).getTime())
        ? obj.analyzedAt
        : undefined,
    provider:
      typeof obj.provider === 'string' && obj.provider.trim()
        ? obj.provider.trim()
        : undefined,
  };
}

export function sanitizeMemoryItem(raw: unknown): MemoryItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  const title = typeof obj.title === 'string' ? obj.title.trim() : '';
  const description =
    typeof obj.description === 'string' ? obj.description.trim() : '';
  if (!title || !description) return null;

  const id =
    typeof obj.id === 'string' && obj.id.trim()
      ? obj.id.trim()
      : generateId('mem');

  const createdAt =
    typeof obj.createdAt === 'string' &&
    !Number.isNaN(new Date(obj.createdAt).getTime())
      ? obj.createdAt
      : new Date().toISOString();

  const importedAt =
    typeof obj.importedAt === 'string' &&
    !Number.isNaN(new Date(obj.importedAt).getTime())
      ? obj.importedAt
      : undefined;

  const lastRevisitedAt =
    typeof obj.lastRevisitedAt === 'string' &&
    !Number.isNaN(new Date(obj.lastRevisitedAt).getTime())
      ? obj.lastRevisitedAt
      : undefined;

  const tags = Array.isArray(obj.tags)
    ? Array.from(
        new Set(
          obj.tags
            .filter((t): t is string => typeof t === 'string')
            .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
            .filter(Boolean)
        )
      )
    : [];

  let source =
    typeof obj.source === 'string' && obj.source.trim()
      ? obj.source.trim()
      : undefined;

  let url =
    typeof obj.url === 'string' && isHttpUrl(obj.url)
      ? obj.url.trim()
      : undefined;

  if (!url && source && isHttpUrl(source)) {
    url = source;
    source = undefined;
  }

  const rawImage =
    typeof obj.image === 'string' && isValidImageSource(obj.image)
      ? obj.image.trim()
      : undefined;

  const attachments = sanitizeAttachments(obj.attachments, rawImage);
  const primaryImage = rawImage ?? attachments?.[0]?.urlOrData;

  const isSample =
    typeof obj.isSample === 'boolean'
      ? obj.isSample
      : id.startsWith('mem-seed-');

  const isDemo =
    typeof obj.isDemo === 'boolean'
      ? obj.isDemo
      : id.startsWith('mem-demo-');

  return {
    id,
    title,
    description,
    category: normalizeCategory(obj.category),
    tags,
    sourceApp: normalizeSourceApp(obj.sourceApp),
    source,
    url,
    image: primaryImage,
    attachments,
    isSample,
    isDemo,
    createdAt,
    importedAt,
    lastRevisitedAt,
    reflections: sanitizeReflections(obj.reflections),
    aiMetadata: sanitizeAiMetadata(obj.aiMetadata),
  };
}

export function createMemoryFromCapture(payload: MemoryPayload): MemoryItem {
  const attachments: MemoryAttachment[] | undefined = payload.image
    ? [
        {
          id: generateId('att'),
          type: 'image',
          urlOrData: payload.image,
        },
      ]
    : undefined;

  return {
    id: generateId('mem'),
    title: payload.title,
    description: payload.description,
    category: payload.category,
    tags: payload.tags,
    sourceApp: 'manual',
    source: payload.source,
    url: payload.url,
    image: payload.image,
    attachments,
    isSample: false,
    isDemo: false,
    createdAt: payload.createdAt,
    reflections: [],
    aiMetadata: { status: 'not_analyzed' },
  };
}

export function updateMemoryFromCapture(
  existing: MemoryItem,
  payload: MemoryPayload
): MemoryItem {
  const attachments: MemoryAttachment[] | undefined = payload.image
    ? [
        {
          id: existing.attachments?.[0]?.id ?? generateId('att'),
          type: 'image',
          urlOrData: payload.image,
        },
      ]
    : undefined;

  return {
    ...existing,
    title: payload.title,
    description: payload.description,
    category: payload.category,
    tags: payload.tags,
    source: payload.source,
    url: payload.url,
    image: payload.image,
    attachments,
    createdAt: payload.createdAt,
  };
}

export function appendReflectionToMemory(
  memory: MemoryItem,
  note: string,
  timestamp = new Date().toISOString()
): MemoryItem {
  return {
    ...memory,
    lastRevisitedAt: timestamp,
    reflections: [
      ...memory.reflections,
      {
        id: generateId('ref'),
        note,
        createdAt: timestamp,
      },
    ],
  };
}

export function mergeDemoArchive(
  existingMemories: MemoryItem[],
  demoEntries: MemoryItem[]
): { nextMemories: MemoryItem[]; addedCount: number } {
  const existingIds = new Set(existingMemories.map((m) => m.id));
  const now = new Date().toISOString();
  const missingDemoEntries = demoEntries
    .filter((entry) => !existingIds.has(entry.id))
    .map((entry) => ({
      ...entry,
      isDemo: true,
      importedAt: entry.importedAt ?? now,
    }));

  if (missingDemoEntries.length === 0) {
    return { nextMemories: existingMemories, addedCount: 0 };
  }

  return {
    nextMemories: [...existingMemories, ...missingDemoEntries],
    addedCount: missingDemoEntries.length,
  };
}

export function removeDemoArchive(existingMemories: MemoryItem[]): {
  nextMemories: MemoryItem[];
  removedCount: number;
} {
  const nextMemories = existingMemories.filter((m) => !m.isDemo);
  return {
    nextMemories,
    removedCount: existingMemories.length - nextMemories.length,
  };
}

export function filterAndSortMemories(
  memories: MemoryItem[],
  options: {
    searchQuery: string;
    category: MemoryCategory | 'All';
    sortBy: SortOption;
    originScope?: OriginScopeFilter;
  }
): MemoryItem[] {
  const query = options.searchQuery.trim().toLowerCase();
  const scope = options.originScope ?? 'all';

  const matched = memories.filter((memory) => {
    if (scope === 'personal' && (memory.isDemo || memory.isSample)) {
      return false;
    }
    if (scope === 'demo' && !memory.isDemo && !memory.isSample) {
      return false;
    }
    if (options.category !== 'All' && memory.category !== options.category) {
      return false;
    }
    if (!query) return true;

    const haystack = [
      memory.title,
      memory.description,
      memory.category,
      SOURCE_APP_LABELS[memory.sourceApp],
      memory.source ?? '',
      memory.url ?? '',
      ...memory.tags,
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(query);
  });

  return [...matched].sort((a, b) => {
    if (options.sortBy === 'oldest') {
      return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    }
    if (options.sortBy === 'alphabetical') {
      return a.title.localeCompare(b.title, undefined, {
        sensitivity: 'base',
      });
    }
    if (options.sortBy === 'revisited') {
      const aTime = a.lastRevisitedAt
        ? new Date(a.lastRevisitedAt).getTime()
        : 0;
      const bTime = b.lastRevisitedAt
        ? new Date(b.lastRevisitedAt).getTime()
        : 0;
      if (aTime !== bTime) return bTime - aTime;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}
