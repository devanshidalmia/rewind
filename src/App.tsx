import { useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Check } from 'lucide-react';
import { ArchiveDataModal } from './components/ArchiveDataModal';
import { CaptureFormPayload, CaptureModal } from './components/CaptureModal';
import { CollectionView } from './components/CollectionView';
import { Header } from './components/Header';
import { HomeDashboard } from './components/HomeDashboard';
import { MemoryDetailModal } from './components/MemoryDetailModal';
import { RediscoverView } from './components/RediscoverView';
import { SourcesView } from './components/SourcesView';
import { createDemoArchive } from './data/demoArchive';
import { generateId } from './services/dates';
import { applyImportBatch } from './services/imports';
import {
  appendReflectionToMemory,
  createMemoryFromCapture,
  mergeDemoArchive,
  removeDemoArchive,
  updateMemoryFromCapture,
} from './services/memories';
import {
  getEligibleRediscoverMemories,
  pickDailyRediscovery,
} from './services/rediscovery';
import { localStorageArchiveAdapter } from './services/storage';
import { MemoryItem, ToastNotification, ViewTab } from './types/memory';

export default function App() {
  const initialArchiveRef = useRef<ReturnType<
    typeof localStorageArchiveAdapter.loadArchive
  > | null>(null);
  if (!initialArchiveRef.current) {
    initialArchiveRef.current = localStorageArchiveAdapter.loadArchive();
  }
  const initialArchive = initialArchiveRef.current;

  const [memories, setMemories] = useState<MemoryItem[]>(
    initialArchive.memories
  );
  const [storageAvailable] = useState<boolean>(initialArchive.storageAvailable);
  const [activeView, setActiveView] = useState<ViewTab>('home');

  const [isCaptureOpen, setIsCaptureOpen] = useState(false);
  const [isArchiveDataOpen, setIsArchiveDataOpen] = useState(false);
  const [editingMemory, setEditingMemory] = useState<MemoryItem | null>(null);
  const [selectedMemoryId, setSelectedMemoryId] = useState<string | null>(null);

  const [rediscoverHistory, setRediscoverHistory] = useState<string[]>(() => {
    const initialPick = pickDailyRediscovery(initialArchive.memories, {
      markSeen: true,
    });
    return initialPick.memory ? [initialPick.memory.id] : [];
  });
  const [cycledAllToday, setCycledAllToday] = useState(false);

  const [toast, setToast] = useState<ToastNotification | null>(null);

  const demoTotalCount = useMemo(() => createDemoArchive().length, []);
  const demoCount = useMemo(
    () => memories.filter((m) => m.isDemo).length,
    [memories]
  );

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ id: generateId('toast'), type, message });
  };

  useEffect(() => {
    if (!initialArchive.storageAvailable) {
      showToast(
        'Browser storage is unavailable. Changes will not persist after closing this tab.',
        'error'
      );
    } else if (initialArchive.recoveredFromCorruption) {
      showToast(
        'Saved archive data was unreadable and has been reset safely.',
        'error'
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const commitMemories = (nextMemories: MemoryItem[]): boolean => {
    const result = localStorageArchiveAdapter.saveMemories(nextMemories);
    if (!result.ok) {
      showToast(
        result.error ?? 'Could not save changes to browser storage.',
        'error'
      );
      return false;
    }
    setMemories(nextMemories);
    return true;
  };

  useEffect(() => {
    if (!toast) return;
    const duration = toast.type === 'error' ? 4500 : 3000;
    const timer = window.setTimeout(() => setToast(null), duration);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const eligibleRediscoverMemories = useMemo(
    () => getEligibleRediscoverMemories(memories),
    [memories]
  );

  const currentRediscoverId =
    rediscoverHistory[rediscoverHistory.length - 1] ?? null;

  const featuredMemory = useMemo(() => {
    if (eligibleRediscoverMemories.length === 0) return null;
    const found = eligibleRediscoverMemories.find(
      (m) => m.id === currentRediscoverId
    );
    return found ?? eligibleRediscoverMemories[0];
  }, [eligibleRediscoverMemories, currentRediscoverId]);

  const selectedMemory = useMemo(
    () => memories.find((m) => m.id === selectedMemoryId) ?? null,
    [memories, selectedMemoryId]
  );

  const handleShuffleRediscovery = () => {
    const pick = pickDailyRediscovery(memories, {
      excludeId: featuredMemory?.id,
      markSeen: true,
    });
    if (!pick.memory) return;
    const nextId = pick.memory.id;
    setCycledAllToday(pick.cycledAllToday);
    setRediscoverHistory((prev) => [...prev.slice(-15), nextId]);
  };

  const handleStepBackRediscovery = () => {
    setRediscoverHistory((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  };

  const handleOpenNewCapture = () => {
    setEditingMemory(null);
    setIsCaptureOpen(true);
  };

  const handleOpenEdit = (memory: MemoryItem) => {
    setSelectedMemoryId(null);
    setEditingMemory(memory);
    setIsCaptureOpen(true);
  };

  const handleSaveMemory = (
    payload: CaptureFormPayload,
    existingId?: string
  ) => {
    if (existingId) {
      const next = memories.map((m) =>
        m.id === existingId ? updateMemoryFromCapture(m, payload) : m
      );
      if (commitMemories(next)) {
        setIsCaptureOpen(false);
        setEditingMemory(null);
        showToast('Memory updated');
      }
      return;
    }

    const newMemory = createMemoryFromCapture(payload);
    const next = [newMemory, ...memories];
    if (commitMemories(next)) {
      setIsCaptureOpen(false);
      setEditingMemory(null);
      if (!featuredMemory) {
        const pick = pickDailyRediscovery(next, { markSeen: true });
        if (pick.memory) {
          setRediscoverHistory([pick.memory.id]);
        }
      }
      showToast('Memory saved to your archive');
    }
  };

  const handleDeleteMemory = (memoryId: string) => {
    const remaining = memories.filter((m) => m.id !== memoryId);
    if (!commitMemories(remaining)) return;

    setSelectedMemoryId(null);
    setRediscoverHistory((prev) => {
      const cleaned = prev.filter((id) => id !== memoryId);
      if (cleaned.length > 0) return cleaned;
      const pick = pickDailyRediscovery(remaining, { markSeen: true });
      return pick.memory ? [pick.memory.id] : [];
    });
    showToast('Memory deleted');
  };

  const handleAddReflection = (memoryId: string, note: string) => {
    const next = memories.map((m) =>
      m.id === memoryId ? appendReflectionToMemory(m, note) : m
    );
    if (commitMemories(next)) {
      showToast('Reflection saved');
    }
  };

  const handleCommitImport = (
    incomingItems: MemoryItem[],
    options: {
      mode: 'merge' | 'replace';
      skipDuplicates: boolean;
      skippedInvalid: number;
    }
  ) => {
    const { nextMemories, addedCount, skippedDuplicates } = applyImportBatch(
      memories,
      incomingItems,
      {
        mode: options.mode,
        skipDuplicates: options.skipDuplicates,
      }
    );

    if (commitMemories(nextMemories)) {
      const pick = pickDailyRediscovery(nextMemories, { markSeen: false });
      setRediscoverHistory(pick.memory ? [pick.memory.id] : []);
      const notes: string[] = [];
      if (skippedDuplicates > 0) {
        notes.push(`${skippedDuplicates} duplicate skipped`);
      }
      if (options.skippedInvalid > 0) {
        notes.push(`${options.skippedInvalid} invalid skipped`);
      }
      const suffix = notes.length > 0 ? ` (${notes.join(', ')})` : '';
      showToast(
        `Imported ${addedCount} ${
          addedCount === 1 ? 'memory' : 'memories'
        }${suffix}`
      );
    }
  };

  const handleExploreDemoArchive = () => {
    const demoEntries = createDemoArchive();
    const { nextMemories, addedCount } = mergeDemoArchive(
      memories,
      demoEntries
    );

    if (addedCount === 0) {
      showToast(`All ${demoEntries.length} demo memories are already in your archive`);
      return;
    }

    if (commitMemories(nextMemories)) {
      const pick = pickDailyRediscovery(nextMemories, { markSeen: false });
      if (pick.memory) {
        setRediscoverHistory((prev) =>
          prev.length > 0 ? prev : [pick.memory!.id]
        );
      }
      setCycledAllToday(false);
      showToast(
        `Added ${addedCount} demo ${
          addedCount === 1 ? 'memory' : 'memories'
        } to explore Rewind`
      );
    }
  };

  const handleRemoveDemoMemories = () => {
    const { nextMemories, removedCount } = removeDemoArchive(memories);
    if (removedCount === 0) return;

    if (commitMemories(nextMemories)) {
      const remainingIds = new Set(nextMemories.map((m) => m.id));
      if (selectedMemoryId && !remainingIds.has(selectedMemoryId)) {
        setSelectedMemoryId(null);
      }
      setRediscoverHistory((prev) => {
        const cleaned = prev.filter((id) => remainingIds.has(id));
        if (cleaned.length > 0) return cleaned;
        const pick = pickDailyRediscovery(nextMemories, { markSeen: false });
        return pick.memory ? [pick.memory.id] : [];
      });
      setCycledAllToday(false);
      showToast(
        `Removed ${removedCount} demo ${
          removedCount === 1 ? 'entry' : 'entries'
        } (personal memories kept)`
      );
    }
  };

  const handleRemoveSampleMemories = () => {
    const remaining = memories.filter((m) => !m.isSample);
    if (commitMemories(remaining)) {
      const pick = pickDailyRediscovery(remaining, { markSeen: false });
      setRediscoverHistory(pick.memory ? [pick.memory.id] : []);
      setCycledAllToday(false);
      showToast('Starter sample memories removed');
    }
  };

  const handleRestoreSampleMemories = () => {
    const seeded = localStorageArchiveAdapter.resetToSampleArchive();
    const existingIds = new Set(memories.map((m) => m.id));
    const samplesToAdd = seeded.filter((s) => !existingIds.has(s.id));
    const merged = [...memories, ...samplesToAdd];
    if (commitMemories(merged)) {
      const pick = pickDailyRediscovery(merged, { markSeen: false });
      setRediscoverHistory(pick.memory ? [pick.memory.id] : []);
      showToast('Starter sample memories added');
    }
  };

  const handleNavigate = (view: ViewTab) => {
    setActiveView(view);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF7F2] text-[#24221E]">
      <Header
        activeView={activeView}
        onNavigate={handleNavigate}
        onOpenCapture={handleOpenNewCapture}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        {activeView === 'home' && (
          <HomeDashboard
            memories={memories}
            featuredMemory={featuredMemory}
            eligibleMemories={eligibleRediscoverMemories}
            eligibleRediscoverCount={eligibleRediscoverMemories.length}
            demoCount={demoCount}
            demoTotalCount={demoTotalCount}
            onShuffleFeatured={handleShuffleRediscovery}
            onOpenCapture={handleOpenNewCapture}
            onSelectMemory={(m) => setSelectedMemoryId(m.id)}
            onNavigateCollection={() => handleNavigate('collection')}
            onNavigateRediscover={() => handleNavigate('rediscover')}
            onExploreDemoArchive={handleExploreDemoArchive}
          />
        )}

        {activeView === 'collection' && (
          <CollectionView
            memories={memories}
            demoCount={demoCount}
            demoTotalCount={demoTotalCount}
            onSelectMemory={(m) => setSelectedMemoryId(m.id)}
            onOpenCapture={handleOpenNewCapture}
            onOpenArchiveData={() => setIsArchiveDataOpen(true)}
            onResetSamples={handleRestoreSampleMemories}
            onExploreDemoArchive={handleExploreDemoArchive}
          />
        )}

        {activeView === 'rediscover' && (
          <RediscoverView
            memory={featuredMemory}
            allMemories={memories}
            eligibleMemories={eligibleRediscoverMemories}
            eligibleCount={eligibleRediscoverMemories.length}
            cycledAllToday={cycledAllToday}
            canStepBack={rediscoverHistory.length > 1}
            onShuffle={handleShuffleRediscovery}
            onStepBack={handleStepBackRediscovery}
            onEdit={handleOpenEdit}
            onSelectMemory={(m) => setSelectedMemoryId(m.id)}
            onAddReflection={handleAddReflection}
            onOpenCapture={handleOpenNewCapture}
            onNavigateCollection={() => handleNavigate('collection')}
            onExploreDemoArchive={handleExploreDemoArchive}
          />
        )}

        {activeView === 'sources' && (
          <SourcesView
            memories={memories}
            demoCount={demoCount}
            demoTotalCount={demoTotalCount}
            onExploreDemoArchive={handleExploreDemoArchive}
            onRemoveDemoMemories={handleRemoveDemoMemories}
            onCommitImport={handleCommitImport}
            onOpenArchiveData={() => setIsArchiveDataOpen(true)}
          />
        )}
      </main>

      <footer className="border-t border-[#E4DED3] bg-[#FAF7F2]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-[#8A8479] sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>
              Rewind · Saved locally in this browser (not synced across devices)
            </span>
            <span aria-hidden="true" className="text-[#C9C0B1]">
              ·
            </span>
            <button
              type="button"
              onClick={() => setIsArchiveDataOpen(true)}
              className="font-medium text-[#566F85] underline decoration-[#566F85]/35 underline-offset-4 hover:text-[#3D5265] cursor-pointer"
            >
              Archive & Backup
            </button>
          </div>
          <span className="tabular-nums">
            {memories.length} archived{' '}
            {memories.length === 1 ? 'entry' : 'entries'}
          </span>
        </div>
      </footer>

      {/* Capture / Edit Modal */}
      <CaptureModal
        isOpen={isCaptureOpen}
        editingMemory={editingMemory}
        onClose={() => {
          setIsCaptureOpen(false);
          setEditingMemory(null);
        }}
        onSave={handleSaveMemory}
      />

      {/* Reading & Reflection Detail Modal */}
      <MemoryDetailModal
        memory={selectedMemory}
        allMemories={memories}
        onClose={() => setSelectedMemoryId(null)}
        onEdit={handleOpenEdit}
        onDelete={handleDeleteMemory}
        onAddReflection={handleAddReflection}
        onSelectRelated={(m) => setSelectedMemoryId(m.id)}
      />

      {/* Archive Backup & Demo/Sample Data Modal */}
      <ArchiveDataModal
        isOpen={isArchiveDataOpen}
        memories={memories}
        demoCount={demoCount}
        demoTotalCount={demoTotalCount}
        storageAvailable={storageAvailable}
        onClose={() => setIsArchiveDataOpen(false)}
        onCommitImport={handleCommitImport}
        onExploreDemoArchive={handleExploreDemoArchive}
        onRemoveDemoMemories={handleRemoveDemoMemories}
        onRemoveSampleMemories={handleRemoveSampleMemories}
        onRestoreSampleMemories={handleRestoreSampleMemories}
      />

      {/* Status & Error Toast */}
      {toast && (
        <div
          role={toast.type === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`fixed bottom-6 right-6 z-50 inline-flex max-w-sm items-center gap-2.5 rounded-lg border px-4 py-3 text-sm font-medium shadow-lg ${
            toast.type === 'error'
              ? 'border-[#9B4D3F] bg-[#9B4D3F] text-white'
              : 'border-[#E4DED3] bg-[#24221E] text-[#FAF7F2]'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-white" aria-hidden="true" />
          ) : (
            <Check
              className="h-4 w-4 shrink-0 text-[#93B09A]"
              aria-hidden="true"
            />
          )}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  );
}
