import { createSeedMemories } from '../data/seedMemories';
import { MemoryItem } from '../types/memory';
import { getLocalDateKey } from './dates';
import { sanitizeMemoryItem } from './memories';

const STORAGE_KEY = 'rewind_archive_v1';
const INITIALIZED_KEY = 'rewind_archive_initialized_v1';
const CORRUPTED_BACKUP_KEY = 'rewind_corrupted_backup_v1';
const DAILY_REDISCOVER_KEY = 'rewind_daily_rediscover_v1';

export interface LoadArchiveResult {
  memories: MemoryItem[];
  storageAvailable: boolean;
  recoveredFromCorruption: boolean;
}

export interface SaveArchiveResult {
  ok: boolean;
  error?: string;
}

export interface DailyRediscoverState {
  date: string;
  seenIds: string[];
}

export interface ArchiveStorageAdapter {
  loadArchive: () => LoadArchiveResult;
  saveMemories: (memories: MemoryItem[]) => SaveArchiveResult;
  resetToSampleArchive: () => MemoryItem[];
  loadDailyRediscoverState: () => DailyRediscoverState;
  saveDailyRediscoverState: (state: DailyRediscoverState) => void;
}

function isLocalStorageAvailable(): boolean {
  try {
    const testKey = '__rewind_storage_test__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

export const localStorageArchiveAdapter: ArchiveStorageAdapter = {
  loadArchive(): LoadArchiveResult {
    const storageAvailable = isLocalStorageAvailable();
    if (!storageAvailable) {
      return {
        memories: createSeedMemories(),
        storageAvailable: false,
        recoveredFromCorruption: false,
      };
    }

    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      const initialized =
        window.localStorage.getItem(INITIALIZED_KEY) === 'true';

      if (raw === null && !initialized) {
        const seeded = createSeedMemories();
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
        window.localStorage.setItem(INITIALIZED_KEY, 'true');
        return {
          memories: seeded,
          storageAvailable: true,
          recoveredFromCorruption: false,
        };
      }

      if (raw === null) {
        return {
          memories: [],
          storageAvailable: true,
          recoveredFromCorruption: false,
        };
      }

      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        throw new Error('Archive data is not an array');
      }

      const sanitized = parsed
        .map(sanitizeMemoryItem)
        .filter((item): item is MemoryItem => item !== null);

      if (!initialized) {
        window.localStorage.setItem(INITIALIZED_KEY, 'true');
      }

      return {
        memories: sanitized,
        storageAvailable: true,
        recoveredFromCorruption: false,
      };
    } catch {
      try {
        const brokenRaw = window.localStorage.getItem(STORAGE_KEY);
        if (brokenRaw) {
          window.localStorage.setItem(CORRUPTED_BACKUP_KEY, brokenRaw);
        }
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
        window.localStorage.setItem(INITIALIZED_KEY, 'true');
      } catch {
        // Ignore secondary backup failures
      }
      return {
        memories: [],
        storageAvailable: true,
        recoveredFromCorruption: true,
      };
    }
  },

  saveMemories(memories: MemoryItem[]): SaveArchiveResult {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(memories));
      window.localStorage.setItem(INITIALIZED_KEY, 'true');
      return { ok: true };
    } catch (err) {
      const isQuota =
        err instanceof DOMException &&
        (err.name === 'QuotaExceededError' ||
          err.name === 'NS_ERROR_DOM_QUOTA_REACHED');
      return {
        ok: false,
        error: isQuota
          ? 'Browser storage is full. Try removing an image or exporting and clearing older entries.'
          : 'Unable to save to browser storage. Changes may not persist after closing this tab.',
      };
    }
  },

  resetToSampleArchive(): MemoryItem[] {
    const seeded = createSeedMemories();
    this.saveMemories(seeded);
    return seeded;
  },

  loadDailyRediscoverState(): DailyRediscoverState {
    const today = getLocalDateKey();
    try {
      const raw = window.localStorage.getItem(DAILY_REDISCOVER_KEY);
      if (!raw) return { date: today, seenIds: [] };
      const parsed = JSON.parse(raw) as Partial<DailyRediscoverState>;
      if (parsed.date !== today || !Array.isArray(parsed.seenIds)) {
        return { date: today, seenIds: [] };
      }
      return {
        date: today,
        seenIds: parsed.seenIds.filter(
          (id): id is string => typeof id === 'string'
        ),
      };
    } catch {
      return { date: today, seenIds: [] };
    }
  },

  saveDailyRediscoverState(state: DailyRediscoverState): void {
    try {
      window.localStorage.setItem(DAILY_REDISCOVER_KEY, JSON.stringify(state));
    } catch {
      // Non-critical cache
    }
  },
};
