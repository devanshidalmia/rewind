import { useMemo, useState } from 'react';
import { Compass, FolderCog, Plus, RotateCcw, Search, X } from 'lucide-react';
import { filterAndSortMemories } from '../services/memories';
import {
  MEMORY_CATEGORIES,
  MemoryCategory,
  MemoryItem,
  OriginScopeFilter,
  SortOption,
} from '../types/memory';
import { MemoryCard } from './MemoryCard';

interface CollectionViewProps {
  memories: MemoryItem[];
  demoCount: number;
  demoTotalCount: number;
  onSelectMemory: (memory: MemoryItem) => void;
  onOpenCapture: () => void;
  onOpenArchiveData: () => void;
  onResetSamples: () => void;
  onExploreDemoArchive: () => void;
}

const ORIGIN_SCOPE_OPTIONS: { id: OriginScopeFilter; label: string }[] = [
  { id: 'all', label: 'All entries' },
  { id: 'personal', label: 'Personal only' },
  { id: 'demo', label: 'Demo & Sample' },
];

export function CollectionView({
  memories,
  demoCount,
  demoTotalCount,
  onSelectMemory,
  onOpenCapture,
  onOpenArchiveData,
  onResetSamples,
  onExploreDemoArchive,
}: CollectionViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<
    MemoryCategory | 'All'
  >('All');
  const [originScope, setOriginScope] = useState<OriginScopeFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const sampleCount = useMemo(
    () => memories.filter((m) => m.isSample).length,
    [memories]
  );

  const personalCount = useMemo(
    () => memories.filter((m) => !m.isSample && !m.isDemo).length,
    [memories]
  );

  const scopedMemories = useMemo(() => {
    if (originScope === 'personal') {
      return memories.filter((m) => !m.isDemo && !m.isSample);
    }
    if (originScope === 'demo') {
      return memories.filter((m) => Boolean(m.isDemo || m.isSample));
    }
    return memories;
  }, [memories, originScope]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: scopedMemories.length };
    for (const cat of MEMORY_CATEGORIES) {
      counts[cat] = 0;
    }
    for (const m of scopedMemories) {
      counts[m.category] = (counts[m.category] ?? 0) + 1;
    }
    return counts;
  }, [scopedMemories]);

  const filteredMemories = useMemo(
    () =>
      filterAndSortMemories(memories, {
        searchQuery,
        category: selectedCategory,
        sortBy,
        originScope,
      }),
    [memories, searchQuery, selectedCategory, sortBy, originScope]
  );

  const hasActiveFilters =
    searchQuery.trim().length > 0 ||
    selectedCategory !== 'All' ||
    originScope !== 'all';

  const handleClearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setOriginScope('all');
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E4DED3] pb-8 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium tracking-widest uppercase text-[#8A8479]">
            Archive Index
          </p>
          <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-[#24221E] sm:text-4xl">
            My Collection
          </h1>
          <p className="mt-2 text-sm text-[#625D55]">
            <span className="tabular-nums font-medium text-[#24221E]">
              {filteredMemories.length}
            </span>{' '}
            of{' '}
            <span className="tabular-nums">{memories.length}</span>{' '}
            {memories.length === 1 ? 'memory' : 'memories'} shown
            {personalCount > 0 && (demoCount > 0 || sampleCount > 0) && (
              <>
                {' '}
                <span aria-hidden="true" className="mx-1 text-[#C9C0B1]">
                  ·
                </span>{' '}
                <span className="tabular-nums">{personalCount}</span> personal
              </>
            )}
            {demoCount > 0 && (
              <>
                {' '}
                <span aria-hidden="true" className="mx-1 text-[#C9C0B1]">
                  ·
                </span>{' '}
                <span className="tabular-nums text-[#637689]">
                  {demoCount} demo
                </span>
              </>
            )}
            {sampleCount > 0 && (
              <>
                {' '}
                <span aria-hidden="true" className="mx-1 text-[#C9C0B1]">
                  ·
                </span>{' '}
                <span className="tabular-nums">{sampleCount}</span> sample
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {demoCount < demoTotalCount && (
            <button
              type="button"
              onClick={onExploreDemoArchive}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#253547]/25 bg-white px-3.5 py-2 text-sm font-medium text-[#1B2735] transition-colors hover:border-[#1B2735]/45 hover:bg-[#F3EFE6]/60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Compass className="h-4 w-4 text-[#637689]" aria-hidden="true" />
              <span>Explore Demo Archive</span>
            </button>
          )}

          <div className="flex items-center gap-2">
            <label htmlFor="collection-sort" className="text-xs text-[#625D55]">
              Sort by
            </label>
            <select
              id="collection-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="rounded-lg border border-[#E4DED3] bg-white px-3 py-2 text-sm text-[#24221E] focus:border-[#5A7160] focus:outline-none cursor-pointer"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="alphabetical">Alphabetical (A–Z)</option>
              <option value="revisited">Recently revisited</option>
            </select>
          </div>

          <button
            type="button"
            onClick={onOpenArchiveData}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DED3] bg-white px-3.5 py-2 text-sm font-medium text-[#625D55] transition-colors hover:border-[#C9C0B1] hover:text-[#24221E] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FolderCog className="h-4 w-4 text-[#566F85]" aria-hidden="true" />
            <span>Archive & Backup</span>
          </button>
        </div>
      </div>

      {/* Search, Origin Scope, & Category Filter Controls */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8A8479]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title, note, tag, source, or link..."
              aria-label="Search saved memories"
              className="w-full rounded-xl border border-[#E4DED3] bg-white py-3 pl-10 pr-10 text-sm text-[#24221E] placeholder:text-[#9D968A] focus:border-[#5A7160] focus:outline-none focus:ring-2 focus:ring-[#5A7160]/15"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-[#8A8479] hover:text-[#24221E] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {(demoCount > 0 || sampleCount > 0) && (
            <div
              role="group"
              aria-label="Filter by personal or demo entries"
              className="inline-flex items-center rounded-xl border border-[#E4DED3] bg-white p-1 shrink-0 self-start sm:self-auto"
            >
              {ORIGIN_SCOPE_OPTIONS.map((opt) => {
                const isActive = originScope === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setOriginScope(opt.id)}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      isActive
                        ? 'bg-[#1B2735] text-[#FAF7F2]'
                        : 'text-[#625D55] hover:text-[#24221E]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Category segmented buttons */}
        <div
          role="tablist"
          aria-label="Filter by category"
          className="flex flex-wrap items-center gap-2"
        >
          {(['All', ...MEMORY_CATEGORIES] as const).map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setSelectedCategory(cat)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'border-[#5A7160] bg-[#5A7160] text-white'
                    : 'border-[#E4DED3] bg-white text-[#625D55] hover:border-[#C9C0B1] hover:text-[#24221E]'
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`tabular-nums ${
                    isActive ? 'text-white/80' : 'text-[#8A8479]'
                  }`}
                >
                  {categoryCounts[cat] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Grid or Empty States */}
      {memories.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#D3CBBE] bg-white/70 p-12 text-center">
          <h2 className="font-serif text-2xl font-medium text-[#24221E]">
            No memories archived yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#625D55]">
            Start saving meaningful ideas, moments, and discoveries, or explore
            our 28-entry Demo Archive across travel, books, music, and notes.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenCapture}
              className="inline-flex items-center gap-2 rounded-lg bg-[#5A7160] px-4 py-2 text-sm font-medium text-white hover:bg-[#4A5E50] cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add Memory</span>
            </button>
            <button
              type="button"
              onClick={onExploreDemoArchive}
              className="inline-flex items-center gap-2 rounded-lg border border-[#253547]/25 bg-white px-4 py-2 text-sm font-medium text-[#1B2735] hover:bg-[#F3EFE6] cursor-pointer"
            >
              <Compass className="h-4 w-4 text-[#637689]" aria-hidden="true" />
              <span>Explore Demo Archive</span>
            </button>
            <button
              type="button"
              onClick={onResetSamples}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E4DED3] bg-white px-4 py-2 text-sm font-medium text-[#625D55] hover:text-[#24221E] cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>Add Starter Samples</span>
            </button>
          </div>
        </div>
      ) : filteredMemories.length === 0 ? (
        <div className="rounded-2xl border border-[#E4DED3] bg-white p-12 text-center">
          <h2 className="font-serif text-xl font-medium text-[#24221E]">
            No matching memories found
          </h2>
          <p className="mt-2 text-sm text-[#625D55]">
            Nothing in your archive matches
            {searchQuery ? ` “${searchQuery}”` : ''}
            {selectedCategory !== 'All' ? ` under ${selectedCategory}` : ''}
            {originScope === 'personal'
              ? ' within your personal entries'
              : originScope === 'demo'
              ? ' within demo & sample entries'
              : ''}
            .
          </p>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="mt-5 inline-flex items-center gap-2 rounded-lg border border-[#E4DED3] bg-[#FAF7F2] px-4 py-2 text-sm font-medium text-[#24221E] hover:bg-[#F3EFE6] cursor-pointer"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {filteredMemories.map((memory) => (
            <MemoryCard
              key={memory.id}
              memory={memory}
              onSelect={onSelectMemory}
            />
          ))}
        </div>
      )}
    </div>
  );
}
