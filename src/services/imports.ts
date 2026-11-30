import {
  MEMORY_CATEGORIES,
  MemoryCategory,
  MemoryItem,
  MemorySourceApp,
} from '../types/memory';
import { generateId, getLocalDateKey, isHttpUrl } from './dates';
import { sanitizeMemoryItem } from './memories';

export interface DuplicateMatch {
  incoming: MemoryItem;
  existing: MemoryItem;
  reason: string;
}

export interface ParsedImportPreview {
  ok: boolean;
  items: MemoryItem[];
  skippedCount: number;
  sourceFileName: string;
  format: 'json' | 'text';
  error?: string;
}

export interface DuplicateDetectionResult {
  uniqueItems: MemoryItem[];
  duplicates: DuplicateMatch[];
}

export function buildArchiveExportJson(memories: MemoryItem[]): string {
  return JSON.stringify(
    {
      app: 'Rewind',
      version: 2,
      exportedAt: new Date().toISOString(),
      memories,
    },
    null,
    2
  );
}

function coerceDateIso(value: unknown, fallbackIso: string): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    // Handle Google Keep microsecond timestamps or standard ms/sec epochs
    const ms =
      value > 1e14
        ? Math.floor(value / 1000)
        : value < 1e11
        ? value * 1000
        : value;
    const d = new Date(ms);
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  if (typeof value === 'string' && value.trim()) {
    const d = new Date(value.trim());
    if (!Number.isNaN(d.getTime())) return d.toISOString();
  }
  return fallbackIso;
}

function coerceGenericJsonItem(
  raw: unknown,
  defaultSourceApp: MemorySourceApp,
  importedAt: string
): MemoryItem | null {
  // First try native Rewind schema
  const direct = sanitizeMemoryItem(raw);
  if (direct) {
    return {
      ...direct,
      sourceApp:
        direct.sourceApp === 'manual' && defaultSourceApp !== 'manual'
          ? defaultSourceApp
          : direct.sourceApp,
      importedAt: direct.importedAt ?? importedAt,
    };
  }

  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;

  // Support common note export schemas (e.g., Google Keep Takeout JSON)
  const rawTitle =
    typeof obj.title === 'string' && obj.title.trim()
      ? obj.title.trim()
      : typeof obj.name === 'string' && obj.name.trim()
      ? obj.name.trim()
      : '';
  const rawBody =
    typeof obj.textContent === 'string' && obj.textContent.trim()
      ? obj.textContent.trim()
      : typeof obj.content === 'string' && obj.content.trim()
      ? obj.content.trim()
      : typeof obj.body === 'string' && obj.body.trim()
      ? obj.body.trim()
      : typeof obj.text === 'string' && obj.text.trim()
      ? obj.text.trim()
      : '';

  if (!rawTitle && !rawBody) return null;

  const title =
    rawTitle ||
    rawBody.split(/\r?\n/)[0].slice(0, 72).trim() ||
    'Imported Note';
  const description = rawBody || rawTitle;

  const createdAt = coerceDateIso(
    obj.createdAt ??
      obj.created ??
      obj.date ??
      obj.userEditedTimestampUsec ??
      obj.createdTimestampUsec,
    importedAt
  );

  const rawTags = Array.isArray(obj.labels)
    ? obj.labels
        .map((l) =>
          l && typeof l === 'object' && typeof (l as Record<string, unknown>).name === 'string'
            ? ((l as Record<string, unknown>).name as string)
            : typeof l === 'string'
            ? l
            : ''
        )
        .filter(Boolean)
    : Array.isArray(obj.tags)
    ? obj.tags.filter((t): t is string => typeof t === 'string')
    : [];

  const urlCandidate =
    typeof obj.url === 'string' && isHttpUrl(obj.url)
      ? obj.url.trim()
      : Array.isArray(obj.annotations)
      ? obj.annotations
          .map((a) =>
            a && typeof a === 'object'
              ? (a as Record<string, unknown>).url
              : undefined
          )
          .find((u): u is string => typeof u === 'string' && isHttpUrl(u))
      : undefined;

  return sanitizeMemoryItem({
    id: generateId('mem'),
    title,
    description,
    category: 'Ideas',
    tags: rawTags,
    sourceApp: defaultSourceApp,
    source: typeof obj.source === 'string' ? obj.source : undefined,
    url: urlCandidate,
    createdAt,
    importedAt,
    isSample: false,
    reflections: [],
    aiMetadata: { status: 'not_analyzed' },
  });
}

export function parseJsonImport(
  rawText: string,
  fileName: string,
  defaultSourceApp: MemorySourceApp = 'json_import'
): ParsedImportPreview {
  try {
    const parsed = JSON.parse(rawText);
    const importedAt = new Date().toISOString();

    let list: unknown[];
    if (Array.isArray(parsed)) {
      list = parsed;
    } else if (
      parsed &&
      typeof parsed === 'object' &&
      Array.isArray((parsed as Record<string, unknown>).memories)
    ) {
      list = (parsed as Record<string, unknown>).memories as unknown[];
    } else if (
      parsed &&
      typeof parsed === 'object' &&
      (typeof (parsed as Record<string, unknown>).title === 'string' ||
        typeof (parsed as Record<string, unknown>).textContent === 'string')
    ) {
      // Single note JSON (e.g., single Google Keep Takeout file)
      list = [parsed];
    } else {
      return {
        ok: false,
        items: [],
        skippedCount: 0,
        sourceFileName: fileName,
        format: 'json',
        error:
          'Invalid JSON structure. Expected a Rewind archive export or note JSON.',
      };
    }

    const items: MemoryItem[] = [];
    let skippedCount = 0;

    for (const raw of list) {
      const normalized = coerceGenericJsonItem(raw, defaultSourceApp, importedAt);
      if (normalized) {
        items.push(normalized);
      } else {
        skippedCount += 1;
      }
    }

    if (items.length === 0) {
      return {
        ok: false,
        items: [],
        skippedCount,
        sourceFileName: fileName,
        format: 'json',
        error: 'No valid memory entries were found in this JSON file.',
      };
    }

    return {
      ok: true,
      items,
      skippedCount,
      sourceFileName: fileName,
      format: 'json',
    };
  } catch {
    return {
      ok: false,
      items: [],
      skippedCount: 0,
      sourceFileName: fileName,
      format: 'json',
      error: 'Could not parse JSON. Please verify the file is valid JSON.',
    };
  }
}

function parseFrontmatter(content: string): {
  meta: Record<string, string>;
  body: string;
} {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    return { meta: {}, body: content };
  }
  const meta: Record<string, string> = {};
  for (const line of match[1].split(/\r?\n/)) {
    const colonIdx = line.indexOf(':');
    if (colonIdx === -1) continue;
    const key = line.slice(0, colonIdx).trim().toLowerCase();
    const val = line
      .slice(colonIdx + 1)
      .trim()
      .replace(/^["']|["']$/g, '');
    if (key && val) {
      meta[key] = val;
    }
  }
  return { meta, body: match[2] };
}

function cleanFileBaseName(fileName: string): string {
  return fileName
    .replace(/\.(md|markdown|txt)$/i, '')
    .replace(/[-_]+/g, ' ')
    .trim();
}

export function parseTextOrMarkdownImport(
  rawText: string,
  fileName: string,
  fileLastModifiedMs: number,
  sourceApp: MemorySourceApp = 'text_import'
): ParsedImportPreview {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      ok: false,
      items: [],
      skippedCount: 0,
      sourceFileName: fileName,
      format: 'text',
      error: 'This text file is empty.',
    };
  }

  const importedAt = new Date().toISOString();
  const fallbackDate =
    fileLastModifiedMs > 0
      ? new Date(fileLastModifiedMs).toISOString()
      : importedAt;

  const { meta, body } = parseFrontmatter(trimmed);
  const lines = body.trim().split(/\r?\n/);

  let title = meta.title ?? '';
  let bodyStartIndex = 0;

  if (!title && lines[0]?.startsWith('#')) {
    title = lines[0].replace(/^#+\s*/, '').trim();
    bodyStartIndex = 1;
  }
  if (!title) {
    title = cleanFileBaseName(fileName) || 'Imported Note';
  }

  // Extract inline date if frontmatter didn't have one (e.g., "Date: 2025-04-10")
  let createdAt = coerceDateIso(
    meta.created ?? meta.date ?? meta.createdat,
    fallbackDate
  );

  const remainingLines = lines.slice(bodyStartIndex);
  const filteredLines: string[] = [];
  let extractedUrl = meta.url && isHttpUrl(meta.url) ? meta.url : undefined;
  let extractedSource = meta.source;

  for (let i = 0; i < remainingLines.length; i++) {
    const line = remainingLines[i].trim();
    if (i < 5 && /^date:\s*(.+)$/i.test(line) && !meta.date) {
      const candidate = line.replace(/^date:\s*/i, '').trim();
      const parsed = new Date(candidate);
      if (!Number.isNaN(parsed.getTime())) {
        createdAt = parsed.toISOString();
        continue;
      }
    }
    if (i < 5 && /^source:\s*(.+)$/i.test(line) && !extractedSource) {
      extractedSource = line.replace(/^source:\s*/i, '').trim();
      continue;
    }
    if (i < 5 && /^url:\s*(.+)$/i.test(line) && !extractedUrl) {
      const candidate = line.replace(/^url:\s*/i, '').trim();
      if (isHttpUrl(candidate)) {
        extractedUrl = candidate;
        continue;
      }
    }
    filteredLines.push(remainingLines[i]);
  }

  const description = filteredLines.join('\n').trim() || title;

  const rawTags = meta.tags
    ? meta.tags
        .replace(/^\[|\]$/g, '')
        .split(',')
        .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
        .filter(Boolean)
    : [];

  const category: MemoryCategory =
    meta.category &&
    (MEMORY_CATEGORIES as string[]).includes(meta.category)
      ? (meta.category as MemoryCategory)
      : 'Ideas';

  const item = sanitizeMemoryItem({
    id: generateId('mem'),
    title,
    description,
    category,
    tags: rawTags,
    sourceApp,
    source: extractedSource ?? `Imported from ${fileName}`,
    url: extractedUrl,
    createdAt,
    importedAt,
    isSample: false,
    reflections: [],
    aiMetadata: { status: 'not_analyzed' },
  });

  if (!item) {
    return {
      ok: false,
      items: [],
      skippedCount: 1,
      sourceFileName: fileName,
      format: 'text',
      error: 'Could not extract a memory from this text file.',
    };
  }

  return {
    ok: true,
    items: [item],
    skippedCount: 0,
    sourceFileName: fileName,
    format: 'text',
  };
}

export async function parseImportFile(
  file: File,
  sourceAppHint: MemorySourceApp
): Promise<ParsedImportPreview> {
  const lowerName = file.name.toLowerCase();
  const text = await file.text();

  if (lowerName.endsWith('.json') || file.type === 'application/json') {
    return parseJsonImport(text, file.name, sourceAppHint);
  }

  if (
    lowerName.endsWith('.txt') ||
    lowerName.endsWith('.md') ||
    lowerName.endsWith('.markdown') ||
    file.type.startsWith('text/')
  ) {
    return parseTextOrMarkdownImport(
      text,
      file.name,
      file.lastModified,
      sourceAppHint
    );
  }

  return {
    ok: false,
    items: [],
    skippedCount: 0,
    sourceFileName: file.name,
    format: 'text',
    error: 'Unsupported file type. Please choose a .json, .md, or .txt file.',
  };
}

function normalizeText(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function normalizeUrl(value?: string): string {
  if (!value) return '';
  return value.trim().toLowerCase().replace(/\/+$/, '');
}

export function detectDuplicates(
  incomingItems: MemoryItem[],
  existingItems: MemoryItem[]
): DuplicateDetectionResult {
  const uniqueItems: MemoryItem[] = [];
  const duplicates: DuplicateMatch[] = [];

  for (const incoming of incomingItems) {
    const incomingTitle = normalizeText(incoming.title);
    const incomingDesc = normalizeText(incoming.description);
    const incomingUrl = normalizeUrl(incoming.url);
    const incomingDay = getLocalDateKey(new Date(incoming.createdAt));

    let matchedExisting: MemoryItem | undefined;
    let reason = '';

    // 1. Exact ID match
    matchedExisting = existingItems.find((e) => e.id === incoming.id);
    if (matchedExisting) {
      reason = 'Matching entry ID';
    }

    // 2. Exact URL match (when URL exists)
    if (!matchedExisting && incomingUrl) {
      matchedExisting = existingItems.find(
        (e) => normalizeUrl(e.url) === incomingUrl
      );
      if (matchedExisting) {
        reason = 'Matching link URL';
      }
    }

    // 3. Matching title + same creation day OR identical title + description
    if (!matchedExisting) {
      matchedExisting = existingItems.find((e) => {
        const sameTitle = normalizeText(e.title) === incomingTitle;
        if (!sameTitle) return false;
        const sameDay =
          getLocalDateKey(new Date(e.createdAt)) === incomingDay;
        const sameBody = normalizeText(e.description) === incomingDesc;
        return sameDay || sameBody;
      });
      if (matchedExisting) {
        reason = 'Matching title and date or note content';
      }
    }

    if (matchedExisting) {
      duplicates.push({ incoming, existing: matchedExisting, reason });
    } else {
      uniqueItems.push(incoming);
    }
  }

  return { uniqueItems, duplicates };
}

export function applyImportBatch(
  existingMemories: MemoryItem[],
  incomingItems: MemoryItem[],
  options: { mode: 'merge' | 'replace'; skipDuplicates: boolean }
): { nextMemories: MemoryItem[]; addedCount: number; skippedDuplicates: number } {
  const now = new Date().toISOString();

  if (options.mode === 'replace') {
    const prepared = incomingItems.map((item) => ({
      ...item,
      importedAt: item.importedAt ?? now,
    }));
    return {
      nextMemories: prepared,
      addedCount: prepared.length,
      skippedDuplicates: 0,
    };
  }

  const { uniqueItems, duplicates } = detectDuplicates(
    incomingItems,
    existingMemories
  );
  const existingIds = new Set(existingMemories.map((m) => m.id));

  const itemsToAdd = (
    options.skipDuplicates ? uniqueItems : incomingItems
  ).map((item) => ({
    ...item,
    // Ensure a fresh ID if user explicitly chooses to keep a duplicate with colliding ID
    id: existingIds.has(item.id) ? generateId('mem') : item.id,
    importedAt: item.importedAt ?? now,
  }));

  return {
    nextMemories: [...itemsToAdd, ...existingMemories],
    addedCount: itemsToAdd.length,
    skippedDuplicates: options.skipDuplicates ? duplicates.length : 0,
  };
}
