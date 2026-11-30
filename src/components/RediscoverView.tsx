import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Pencil,
  Plus,
  Shuffle,
} from 'lucide-react';
import {
  formatArchiveDate,
  formatRelativeAge,
  formatUrlHost,
  getAgeInDays,
} from '../services/dates';
import {
  REDISCOVER_MIN_AGE_DAYS,
  explainResurfaceReason,
  findRelatedMemories,
} from '../services/rediscovery';
import { MemoryItem, SOURCE_APP_LABELS } from '../types/memory';
import { MemoryImage } from './MemoryImage';
import { PensieveMotif } from './PensieveMotif';

interface RediscoverViewProps {
  memory: MemoryItem | null;
  allMemories: MemoryItem[];
  eligibleMemories: MemoryItem[];
  eligibleCount: number;
  cycledAllToday: boolean;
  canStepBack: boolean;
  onShuffle: () => void;
  onStepBack: () => void;
  onEdit: (memory: MemoryItem) => void;
  onSelectMemory: (memory: MemoryItem) => void;
  onAddReflection: (memoryId: string, note: string) => void;
  onOpenCapture: () => void;
  onNavigateCollection: () => void;
  onExploreDemoArchive: () => void;
}

export function RediscoverView({
  memory,
  allMemories,
  eligibleMemories,
  eligibleCount,
  cycledAllToday,
  canStepBack,
  onShuffle,
  onStepBack,
  onEdit,
  onSelectMemory,
  onAddReflection,
  onOpenCapture,
  onNavigateCollection,
  onExploreDemoArchive,
}: RediscoverViewProps) {
  const [reflectionNote, setReflectionNote] = useState('');

  const resurfaceReason = useMemo(() => {
    if (!memory) return '';
    return explainResurfaceReason(memory, eligibleMemories);
  }, [memory, eligibleMemories]);

  const relatedMemories = useMemo(() => {
    if (!memory) return [];
    return findRelatedMemories(memory, allMemories, 3);
  }, [memory, allMemories]);

  if (allMemories.length === 0) {
    return (
      <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-[#253547]/20 bg-white">
        <div className="bg-[#1B2735] px-8 py-7 text-[#FAF7F2]">
          <div className="flex items-center gap-4">
            <PensieveMotif size="md" tone="light" />
            <div>
              <p className="text-xs font-medium tracking-widest uppercase text-[#919EAD]">
                The Pensieve · Rewind
              </p>
              <h1 className="mt-1 font-serif text-2xl font-medium text-[#FAF7F2] sm:text-3xl">
                A quiet place to revisit what mattered
              </h1>
            </div>
          </div>
        </div>
        <div className="p-10 text-center">
          <p className="mx-auto max-w-md text-sm leading-relaxed text-[#625D55]">
            Once you save ideas, moments, or discoveries, The Pensieve brings
            entries older than {REDISCOVER_MIN_AGE_DAYS} days back to the
            surface here.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onOpenCapture}
              className="inline-flex items-center gap-2 rounded-lg bg-[#5A7160] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#4A5E50] cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add First Memory</span>
            </button>
            <button
              type="button"
              onClick={onExploreDemoArchive}
              className="inline-flex items-center gap-2 rounded-lg border border-[#E4DED3] bg-[#FAF7F2] px-4 py-2.5 text-sm font-medium text-[#1B2735] hover:bg-[#F3EFE6] cursor-pointer"
            >
              <span>Explore Demo Archive</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (!memory || eligibleCount === 0) {
    const oldestMemory = [...allMemories].sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
    )[0];
    const daysRemaining = oldestMemory
      ? Math.max(
          1,
          Math.ceil(
            REDISCOVER_MIN_AGE_DAYS - getAgeInDays(oldestMemory.createdAt)
          )
        )
      : REDISCOVER_MIN_AGE_DAYS;

    return (
      <div className="mx-auto max-w-2xl overflow-hidden rounded-2xl border border-[#E4DED3] bg-white">
        <div className="bg-[#1B2735] px-8 py-7 text-[#FAF7F2]">
          <div className="flex items-center gap-4">
            <PensieveMotif size="md" tone="light" />
            <div>
              <p className="text-xs font-medium tracking-widest uppercase text-[#919EAD]">
                The Pensieve
              </p>
              <h1 className="mt-1 font-serif text-2xl font-medium text-[#FAF7F2] sm:text-3xl">
                No older memories eligible yet
              </h1>
            </div>
          </div>
        </div>

        <div className="p-8 text-center sm:p-10">
          <p className="mx-auto max-w-lg text-sm leading-relaxed text-[#625D55]">
            To keep rediscovery meaningful, The Pensieve only resurfaces
            memories saved at least{' '}
            <span className="tabular-nums font-medium text-[#24221E]">
              {REDISCOVER_MIN_AGE_DAYS} days
            </span>{' '}
            ago. You currently have{' '}
            <span className="tabular-nums font-medium text-[#24221E]">
              {allMemories.length}
            </span>{' '}
            recent {allMemories.length === 1 ? 'entry' : 'entries'}, and your
            oldest memory will qualify in{' '}
            <span className="tabular-nums font-medium text-[#24221E]">
              {daysRemaining} {daysRemaining === 1 ? 'day' : 'days'}
            </span>
            .
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onNavigateCollection}
              className="rounded-lg border border-[#E4DED3] bg-[#FAF7F2] px-4 py-2 text-sm font-medium text-[#24221E] hover:bg-[#F3EFE6] cursor-pointer"
            >
              Browse My Collection
            </button>
            <button
              type="button"
              onClick={onOpenCapture}
              className="inline-flex items-center gap-2 rounded-lg bg-[#5A7160] px-4 py-2 text-sm font-medium text-white hover:bg-[#4A5E50] cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add an Older Memory</span>
            </button>
            <button
              type="button"
              onClick={onExploreDemoArchive}
              className="rounded-lg border border-[#253547]/20 bg-white px-4 py-2 text-sm font-medium text-[#1B2735] hover:bg-[#FAF7F2] cursor-pointer"
            >
              Explore Demo Archive
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmitReflection = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = reflectionNote.trim();
    if (!trimmed) return;
    onAddReflection(memory.id, trimmed);
    setReflectionNote('');
  };

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      {/* The Pensieve Midnight Blue Vessel Header */}
      <section
        aria-label="The Pensieve rediscovery controls"
        className="relative overflow-hidden rounded-2xl border border-[#253547] bg-[#1B2735] px-6 py-7 text-[#FAF7F2] sm:px-9 sm:py-8"
      >
        {/* Subtle silver shimmer line on resurface */}
        <div
          key={`shimmer-${memory.id}`}
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C7D0D9] to-transparent animate-pensieve-shimmer"
        />

        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <PensieveMotif size="md" tone="light" />
            <div>
              <p className="text-xs font-medium tracking-widest uppercase text-[#919EAD]">
                The Pensieve · {eligibleCount}{' '}
                {eligibleCount === 1 ? 'older entry' : 'older entries'} eligible
              </p>
              <h1 className="mt-1.5 font-serif text-2xl font-medium tracking-tight text-[#FAF7F2] sm:text-3xl">
                Revisit from {formatRelativeAge(memory.createdAt)}
              </h1>
              <p className="mt-2 max-w-xl text-xs leading-relaxed text-[#C7D0D9]/90 sm:text-sm">
                <span className="font-medium text-[#C7D0D9]">
                  Why this resurfaced:
                </span>{' '}
                {resurfaceReason}
              </p>
              {cycledAllToday && (
                <p className="mt-1.5 text-xs text-[#919EAD]">
                  You&apos;ve seen all eligible older memories today — starting a
                  fresh round.
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {canStepBack && (
              <button
                type="button"
                onClick={onStepBack}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#637689]/45 bg-[#253547]/70 px-3.5 py-2 text-sm font-medium text-[#C7D0D9] transition-colors hover:border-[#919EAD] hover:text-[#FAF7F2] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </button>
            )}
            <button
              type="button"
              onClick={onShuffle}
              disabled={eligibleCount < 2}
              title={
                eligibleCount < 2
                  ? 'Only one older memory is currently eligible'
                  : 'Resurface another older memory'
              }
              className="inline-flex items-center gap-2 rounded-lg border border-[#C7D0D9]/30 bg-[#FAF7F2] px-4 py-2 text-sm font-medium text-[#1B2735] transition-colors hover:bg-[#EFEAE0] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Shuffle className="h-4 w-4 text-[#566F85]" aria-hidden="true" />
              <span>Shuffle Another</span>
            </button>
          </div>
        </div>
      </section>

      {/* Main Reading Sheet */}
      <article
        key={memory.id}
        className="animate-pensieve-resurface overflow-hidden rounded-2xl border border-[#E4DED3] bg-white"
      >
        {memory.image && (
          <div className="aspect-[21/9] w-full overflow-hidden border-b border-[#F0ECE4] bg-[#F3EFE6]">
            <MemoryImage
              src={memory.image}
              alt={memory.title}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        <div className="p-7 sm:p-11">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#625D55]">
              <span className="font-medium text-[#5A7160]">
                {memory.category}
              </span>
              <span aria-hidden="true" className="text-[#C9C0B1]">
                ·
              </span>
              <span className="tabular-nums">
                Original date {formatArchiveDate(memory.createdAt)}
              </span>
              {memory.sourceApp !== 'manual' && (
                <>
                  <span aria-hidden="true" className="text-[#C9C0B1]">
                    ·
                  </span>
                  <span className="text-[#566F85]">
                    {SOURCE_APP_LABELS[memory.sourceApp]}
                  </span>
                </>
              )}
              {memory.isDemo && (
                <>
                  <span aria-hidden="true" className="text-[#C9C0B1]">
                    ·
                  </span>
                  <span className="font-medium text-[#637689]">Demo</span>
                </>
              )}
              {memory.isSample && (
                <>
                  <span aria-hidden="true" className="text-[#C9C0B1]">
                    ·
                  </span>
                  <span className="text-[#8A8479]">Sample entry</span>
                </>
              )}
              <span aria-hidden="true" className="text-[#C9C0B1]">
                ·
              </span>
              <span className="tabular-nums text-[#566F85]">
                {memory.lastRevisitedAt
                  ? `Last revisited ${formatArchiveDate(memory.lastRevisitedAt)}`
                  : 'Not yet revisited'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => onEdit(memory)}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8A8479] transition-colors hover:text-[#24221E] cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit</span>
            </button>
          </div>

          <h2 className="mt-5 font-serif text-3xl font-medium leading-tight text-[#24221E] sm:text-[2.15rem]">
            {memory.title}
          </h2>

          <div className="mt-6 max-w-[65ch] whitespace-pre-line text-base leading-[1.75] text-[#24221E]/90">
            {memory.description}
          </div>

          {(memory.source || memory.url || memory.tags.length > 0) && (
            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-[#F0ECE4] pt-5 text-xs text-[#625D55]">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                {memory.tags.map((tag) => (
                  <span key={tag} className="text-[#24221E]">
                    #{tag}
                  </span>
                ))}
              </div>

              {(memory.source || memory.url) && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[#566F85]">
                  {memory.source && (
                    <span className="text-[#625D55]">
                      Source: {memory.source}
                    </span>
                  )}
                  {memory.url && (
                    <a
                      href={memory.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium underline decoration-[#566F85]/35 underline-offset-4 hover:text-[#3D5265]"
                    >
                      <span>{formatUrlHost(memory.url)}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </article>

      {/* Reflection Timeline & Composer */}
      <section
        aria-labelledby="reflections-section-heading"
        className="rounded-2xl border border-[#E4DED3] bg-[#F3EFE6]/60 p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3
              id="reflections-section-heading"
              className="font-serif text-xl font-medium text-[#24221E]"
            >
              Reflections Over Time
            </h3>
            <p className="mt-1 text-sm text-[#625D55]">
              What does this spark for you today? Adding a note logs this
              revisit without changing your original entry.
            </p>
          </div>
          <span className="text-xs tabular-nums text-[#8A8479]">
            {memory.reflections.length}{' '}
            {memory.reflections.length === 1 ? 'reflection' : 'reflections'}
          </span>
        </div>

        {memory.reflections.length > 0 && (
          <ul className="mt-5 space-y-3">
            {memory.reflections.map((ref) => (
              <li
                key={ref.id}
                className="rounded-xl border border-[#E4DED3] bg-white px-5 py-4"
              >
                <p className="text-[15px] leading-relaxed text-[#24221E]">
                  {ref.note}
                </p>
                <p className="mt-2 text-xs tabular-nums text-[#8A8479]">
                  Reflected {formatArchiveDate(ref.createdAt)} (
                  {formatRelativeAge(ref.createdAt)})
                </p>
              </li>
            ))}
          </ul>
        )}

        <form onSubmit={handleSubmitReflection} className="mt-5 space-y-3">
          <label htmlFor="rediscover-reflection-input" className="sr-only">
            Write a reflection note
          </label>
          <textarea
            id="rediscover-reflection-input"
            rows={3}
            value={reflectionNote}
            onChange={(e) => setReflectionNote(e.target.value)}
            placeholder="Jot down a fresh thought, how your perspective changed, or a next step..."
            className="w-full resize-y rounded-xl border border-[#E4DED3] bg-white px-4 py-3 text-sm leading-relaxed text-[#24221E] placeholder:text-[#9D968A] focus:border-[#566F85] focus:outline-none focus:ring-2 focus:ring-[#566F85]/15"
          />
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={!reflectionNote.trim()}
              className="rounded-lg bg-[#1B2735] px-5 py-2.5 text-sm font-medium text-[#FAF7F2] transition-colors hover:bg-[#253547] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Save Reflection
            </button>
          </div>
        </form>
      </section>

      {/* Related Memories (strictly from real shared tags, category, or origin) */}
      {relatedMemories.length > 0 && (
        <section
          aria-labelledby="related-memories-heading"
          className="space-y-4 pt-2"
        >
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <h3
                id="related-memories-heading"
                className="font-serif text-xl font-medium text-[#24221E]"
              >
                Related in Your Archive
              </h3>
              <p className="mt-0.5 text-sm text-[#625D55]">
                Connected through shared tags or subject matter.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            {relatedMemories.map((match) => (
              <button
                key={match.memory.id}
                type="button"
                onClick={() => onSelectMemory(match.memory)}
                className="group flex flex-col justify-between rounded-xl border border-[#E4DED3] bg-white p-5 text-left transition-all duration-150 hover:border-[#637689]/60 hover:shadow-[0_4px_18px_-8px_rgba(27,39,53,0.14)] cursor-pointer"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-[#625D55]">
                    <span className="font-medium text-[#5A7160]">
                      {match.memory.category}
                    </span>
                    <span aria-hidden="true" className="text-[#C9C0B1]">
                      ·
                    </span>
                    <span className="tabular-nums">
                      {formatRelativeAge(match.memory.createdAt)}
                    </span>
                    {match.memory.isDemo && (
                      <>
                        <span aria-hidden="true" className="text-[#C9C0B1]">
                          ·
                        </span>
                        <span className="text-[#637689]">Demo</span>
                      </>
                    )}
                  </div>
                  <h4 className="mt-2 font-serif text-base font-medium leading-snug text-[#24221E] transition-colors group-hover:text-[#1B2735]">
                    {match.memory.title}
                  </h4>
                </div>
                <p className="mt-3 border-t border-[#F0ECE4] pt-2.5 text-xs text-[#637689]">
                  {match.reason}
                </p>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
