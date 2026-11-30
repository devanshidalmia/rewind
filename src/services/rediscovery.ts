import { MemoryItem, SOURCE_APP_LABELS } from '../types/memory';
import { formatRelativeAge, getAgeInDays } from './dates';
import { ArchiveStorageAdapter, localStorageArchiveAdapter } from './storage';

export const REDISCOVER_MIN_AGE_DAYS = 14;

export interface RediscoverPickResult {
  memory: MemoryItem | null;
  eligibleCount: number;
  cycledAllToday: boolean;
}

export interface RelatedMemoryMatch {
  memory: MemoryItem;
  reason: string;
  sharedTags: string[];
}

export function getEligibleRediscoverMemories(
  memories: MemoryItem[]
): MemoryItem[] {
  return memories.filter(
    (m) => getAgeInDays(m.createdAt) >= REDISCOVER_MIN_AGE_DAYS
  );
}

function weightedPickFromPool(pool: MemoryItem[]): MemoryItem {
  const now = Date.now();
  const DAY_MS = 1000 * 60 * 60 * 24;

  const weighted = pool.map((memory) => {
    const ageDays = Math.max(
      REDISCOVER_MIN_AGE_DAYS,
      (now - new Date(memory.createdAt).getTime()) / DAY_MS
    );

    const lastTouchedMs = memory.lastRevisitedAt
      ? new Date(memory.lastRevisitedAt).getTime()
      : new Date(memory.createdAt).getTime();
    const dormantDays = Math.max(1, (now - lastTouchedMs) / DAY_MS);

    const ageWeight = Math.pow(ageDays, 1.35);
    const dormancyMultiplier = memory.lastRevisitedAt
      ? Math.min(2.4, 0.7 + dormantDays / 90)
      : 1.9;

    const score = Math.max(1, ageWeight * dormancyMultiplier);
    return { memory, score };
  });

  const totalScore = weighted.reduce((sum, item) => sum + item.score, 0);
  let threshold = Math.random() * totalScore;

  for (const item of weighted) {
    threshold -= item.score;
    if (threshold <= 0) {
      return item.memory;
    }
  }
  return weighted[0].memory;
}

export function pickDailyRediscovery(
  memories: MemoryItem[],
  options: {
    excludeId?: string | null;
    markSeen?: boolean;
    storage?: ArchiveStorageAdapter;
  } = {}
): RediscoverPickResult {
  const {
    excludeId = null,
    markSeen = true,
    storage = localStorageArchiveAdapter,
  } = options;

  const eligible = getEligibleRediscoverMemories(memories);
  if (eligible.length === 0) {
    return { memory: null, eligibleCount: 0, cycledAllToday: false };
  }

  const daily = storage.loadDailyRediscoverState();
  const eligibleIds = new Set(eligible.map((m) => m.id));
  const validSeenToday = daily.seenIds.filter((id) => eligibleIds.has(id));

  if (!markSeen && !excludeId && validSeenToday.length > 0) {
    const lastId = validSeenToday[validSeenToday.length - 1];
    const existing = eligible.find((m) => m.id === lastId);
    if (existing) {
      return {
        memory: existing,
        eligibleCount: eligible.length,
        cycledAllToday: false,
      };
    }
  }

  let unseenPool = eligible.filter(
    (m) => !validSeenToday.includes(m.id) && m.id !== excludeId
  );
  let cycledAllToday = false;

  if (unseenPool.length === 0) {
    cycledAllToday = validSeenToday.length >= eligible.length;
    const withoutCurrent = excludeId
      ? eligible.filter((m) => m.id !== excludeId)
      : eligible;
    unseenPool = withoutCurrent.length > 0 ? withoutCurrent : eligible;
  }

  const picked = weightedPickFromPool(unseenPool);

  if (markSeen) {
    const nextSeen = cycledAllToday
      ? [picked.id]
      : Array.from(new Set([...validSeenToday, picked.id]));
    storage.saveDailyRediscoverState({
      date: daily.date,
      seenIds: nextSeen,
    });
  }

  return {
    memory: picked,
    eligibleCount: eligible.length,
    cycledAllToday,
  };
}

/**
 * Computes an honest, factual explanation of why this memory surfaced
 * using only real timestamps and revisit metadata (never invented context).
 */
export function explainResurfaceReason(
  memory: MemoryItem,
  eligibleMemories: MemoryItem[]
): string {
  const ageLabel = formatRelativeAge(memory.createdAt).toLowerCase();
  const originLabel =
    memory.sourceApp !== 'manual'
      ? ` via ${SOURCE_APP_LABELS[memory.sourceApp]}`
      : '';

  const oldestId =
    eligibleMemories.length > 0
      ? [...eligibleMemories].sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        )[0].id
      : null;

  if (!memory.lastRevisitedAt) {
    if (oldestId === memory.id && eligibleMemories.length > 1) {
      return `Saved ${ageLabel}${originLabel} — one of the earliest entries in your archive, not yet revisited.`;
    }
    return `Saved ${ageLabel}${originLabel} and not yet revisited.`;
  }

  const revisitedLabel = formatRelativeAge(memory.lastRevisitedAt).toLowerCase();
  const reflectionNote =
    memory.reflections.length > 0
      ? ` with ${memory.reflections.length} ${
          memory.reflections.length === 1 ? 'reflection' : 'reflections'
        }`
      : '';

  return `Saved ${ageLabel}${originLabel} · last revisited ${revisitedLabel}${reflectionNote}.`;
}

/**
 * Finds related memories strictly from real shared tags, shared category,
 * or shared non-manual source application. Never fabricates connections.
 */
export function findRelatedMemories(
  target: MemoryItem,
  allMemories: MemoryItem[],
  limit = 3
): RelatedMemoryMatch[] {
  const targetTags = new Set(target.tags.map((t) => t.toLowerCase()));

  const candidates: {
    memory: MemoryItem;
    score: number;
    sharedTags: string[];
    reason: string;
  }[] = [];

  for (const candidate of allMemories) {
    if (candidate.id === target.id) continue;

    const sharedTags = candidate.tags.filter((t) =>
      targetTags.has(t.toLowerCase())
    );
    const sameCategory = candidate.category === target.category;
    const sameNonManualApp =
      target.sourceApp !== 'manual' && candidate.sourceApp === target.sourceApp;

    if (sharedTags.length === 0 && !sameCategory) {
      continue;
    }

    const score =
      sharedTags.length * 10 + (sameCategory ? 2 : 0) + (sameNonManualApp ? 1 : 0);

    let reason: string;
    if (sharedTags.length === 1) {
      reason = `Shared tag: #${sharedTags[0]}`;
    } else if (sharedTags.length > 1) {
      reason = `Shared tags: ${sharedTags
        .slice(0, 2)
        .map((t) => `#${t}`)
        .join(', ')}`;
    } else if (sameNonManualApp) {
      reason = `Same category (${candidate.category}) · ${SOURCE_APP_LABELS[candidate.sourceApp]}`;
    } else {
      reason = `Same category: ${candidate.category}`;
    }

    candidates.push({ memory: candidate, score, sharedTags, reason });
  }

  return candidates
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return (
        new Date(b.memory.createdAt).getTime() -
        new Date(a.memory.createdAt).getTime()
      );
    })
    .slice(0, limit)
    .map(({ memory, reason, sharedTags }) => ({
      memory,
      reason,
      sharedTags,
    }));
}
