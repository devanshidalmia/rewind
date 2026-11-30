import { useMemo } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Compass,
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
} from '../services/rediscovery';
import { MemoryItem, SOURCE_APP_LABELS } from '../types/memory';
import { MemoryCard } from './MemoryCard';
import { MemoryImage } from './MemoryImage';
import { PensieveMotif } from './PensieveMotif';

interface HomeDashboardProps {
  memories: MemoryItem[];
  featuredMemory: MemoryItem | null;
  eligibleMemories: MemoryItem[];
  eligibleRediscoverCount: number;
  demoCount: number;
  demoTotalCount: number;
  onShuffleFeatured: () => void;
  onOpenCapture: () => void;
  onSelectMemory: (memory: MemoryItem) => void;
  onNavigateCollection: () => void;
  onNavigateRediscover: () => void;
  onExploreDemoArchive: () => void;
}

export function HomeDashboard({
  memories,
  featuredMemory,
  eligibleMemories,
  eligibleRediscoverCount,
  demoCount,
  demoTotalCount,
  onShuffleFeatured,
  onOpenCapture,
  onSelectMemory,
  onNavigateCollection,
  onNavigateRediscover,
  onExploreDemoArchive,
}: HomeDashboardProps) {
  const recentMemories = [...memories]
    .sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    )
    .slice(0, 4);

  const oldestMemory =
    memories.length > 0
      ? [...memories].sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        )[0]
      : null;

  const daysUntilFirstRediscovery = oldestMemory
    ? Math.max(
        1,
        Math.ceil(
          REDISCOVER_MIN_AGE_DAYS - getAgeInDays(oldestMemory.createdAt)
        )
      )
    : REDISCOVER_MIN_AGE_DAYS;

  const resurfaceReason = useMemo(() => {
    if (!featuredMemory) return '';
    return explainResurfaceReason(featuredMemory, eligibleMemories);
  }, [featuredMemory, eligibleMemories]);

  const personalCount = memories.filter(
    (m) => !m.isDemo && !m.isSample
  ).length;

  return (
    <div className="space-y-14">
      {/* Calm Editorial Welcome */}
      <section className="flex flex-col justify-between gap-6 border-b border-[#E4DED3] pb-10 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-widest uppercase text-[#8A8479]">
            Personal Archive
          </p>
          <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-[#24221E] sm:text-4xl">
            Keep what sparked your curiosity, and meet it again later.
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-[#625D55]">
            <span className="tabular-nums font-medium text-[#24221E]">
              {memories.length}
            </span>{' '}
            {memories.length === 1 ? 'memory' : 'memories'} saved
            {demoCount > 0 && (
              <>
                {' '}
                <span aria-hidden="true" className="mx-1 text-[#C9C0B1]">
                  ·
                </span>{' '}
                <span className="tabular-nums text-[#637689]">
                  {demoCount} demo
                </span>
                {personalCount > 0 && (
                  <>
                    {' '}
                    <span className="text-[#8A8479]">
                      ({personalCount} personal)
                    </span>
                  </>
                )}
              </>
            )}
            {oldestMemory && (
              <>
                {' '}
                <span aria-hidden="true" className="mx-1 text-[#C9C0B1]">
                  ·
                </span>{' '}
                archive reaches back to{' '}
                <span className="tabular-nums">
                  {formatArchiveDate(oldestMemory.createdAt)}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-end shrink-0">
          {demoCount < demoTotalCount && (
            <button
              type="button"
              onClick={onExploreDemoArchive}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#253547]/25 bg-white px-4 py-2.5 text-sm font-medium text-[#1B2735] transition-colors hover:border-[#1B2735]/45 hover:bg-[#F3EFE6]/60 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Compass className="h-4 w-4 text-[#637689]" aria-hidden="true" />
              <span>Explore Demo Archive</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenCapture}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#5A7160] bg-transparent px-4 py-2.5 text-sm font-medium text-[#5A7160] transition-colors hover:bg-[#5A7160] hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Memory</span>
          </button>
        </div>
      </section>

      {/* Dominant Focal Anchor: The Pensieve Rediscover Spotlight */}
      <section aria-labelledby="rediscover-heading">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <h2
              id="rediscover-heading"
              className="font-serif text-2xl font-medium text-[#24221E]"
            >
              The Pensieve
            </h2>
            <p className="mt-1 text-sm text-[#625D55]">
              An older memory ({REDISCOVER_MIN_AGE_DAYS}+ days) surfaced from
              your archive for a second look.
            </p>
          </div>

          <button
            type="button"
            onClick={onNavigateRediscover}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1B2735] transition-colors hover:text-[#566F85] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Open The Pensieve</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {featuredMemory ? (
          <div className="overflow-hidden rounded-2xl border border-[#253547]/20 bg-white">
            {/* Restrained midnight-blue & silver vessel bar */}
            <div className="relative overflow-hidden bg-[#1B2735] px-6 py-4 text-[#FAF7F2] sm:px-9">
              <div
                key={`home-shimmer-${featuredMemory.id}`}
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#C7D0D9] to-transparent animate-pensieve-shimmer"
              />
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <PensieveMotif size="sm" tone="light" />
                  <div>
                    <p className="text-xs font-medium tracking-wider uppercase text-[#C7D0D9]">
                      From {formatRelativeAge(featuredMemory.createdAt)}
                    </p>
                    <p className="mt-0.5 text-xs text-[#919EAD]">
                      {resurfaceReason}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onShuffleFeatured}
                  disabled={eligibleRediscoverCount < 2}
                  title={
                    eligibleRediscoverCount < 2
                      ? 'Add or keep at least two entries older than 14 days to shuffle'
                      : 'Surface another older memory'
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#637689]/45 bg-[#253547]/80 px-3 py-1.5 text-xs font-medium text-[#FAF7F2] transition-colors hover:border-[#C7D0D9] hover:bg-[#253547] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Shuffle
                    className="h-3.5 w-3.5 text-[#C7D0D9]"
                    aria-hidden="true"
                  />
                  <span>Shuffle</span>
                </button>
              </div>
            </div>

            {featuredMemory.image && (
              <div className="aspect-[21/9] w-full overflow-hidden border-b border-[#F0ECE4] bg-[#F3EFE6]">
                <MemoryImage
                  src={featuredMemory.image}
                  alt={featuredMemory.title}
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <div
              key={`home-body-${featuredMemory.id}`}
              className="animate-pensieve-resurface p-6 sm:p-9"
            >
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#625D55]">
                <span className="font-medium text-[#5A7160]">
                  {featuredMemory.category}
                </span>
                <span aria-hidden="true" className="text-[#C9C0B1]">
                  ·
                </span>
                <span className="tabular-nums">
                  {formatArchiveDate(featuredMemory.createdAt)}
                </span>
                {featuredMemory.sourceApp !== 'manual' && (
                  <>
                    <span aria-hidden="true" className="text-[#C9C0B1]">
                      ·
                    </span>
                    <span className="text-[#566F85]">
                      {SOURCE_APP_LABELS[featuredMemory.sourceApp]}
                    </span>
                  </>
                )}
                {featuredMemory.isDemo && (
                  <>
                    <span aria-hidden="true" className="text-[#C9C0B1]">
                      ·
                    </span>
                    <span className="font-medium text-[#637689]">
                      Demo entry
                    </span>
                  </>
                )}
                {featuredMemory.isSample && (
                  <>
                    <span aria-hidden="true" className="text-[#C9C0B1]">
                      ·
                    </span>
                    <span className="text-[#8A8479]">Sample entry</span>
                  </>
                )}
              </div>

              <h3 className="mt-4 max-w-2xl font-serif text-2xl font-medium leading-snug text-[#24221E] sm:text-3xl">
                {featuredMemory.title}
              </h3>

              <p className="mt-4 max-w-[65ch] text-base leading-[1.7] text-[#24221E]/85">
                {featuredMemory.description}
              </p>

              {/* Latest reflection preview if present */}
              {featuredMemory.reflections.length > 0 && (
                <div className="mt-6 rounded-xl bg-[#FAF7F2] px-4 py-3.5">
                  <p className="text-xs font-medium text-[#566F85]">
                    Previous reflection ·{' '}
                    <span className="tabular-nums font-normal text-[#8A8479]">
                      {formatArchiveDate(
                        featuredMemory.reflections[
                          featuredMemory.reflections.length - 1
                        ].createdAt
                      )}
                    </span>
                  </p>
                  <p className="mt-1 text-sm italic leading-relaxed text-[#625D55]">
                    “
                    {
                      featuredMemory.reflections[
                        featuredMemory.reflections.length - 1
                      ].note
                    }
                    ”
                  </p>
                </div>
              )}

              <div className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-[#F0ECE4] pt-5">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#625D55]">
                  {featuredMemory.tags.map((tag) => (
                    <span key={tag}>#{tag}</span>
                  ))}
                  {featuredMemory.source && (
                    <>
                      {featuredMemory.tags.length > 0 && (
                        <span aria-hidden="true" className="text-[#C9C0B1]">
                          ·
                        </span>
                      )}
                      <span className="text-[#625D55]">
                        {featuredMemory.source}
                      </span>
                    </>
                  )}
                  {featuredMemory.url && (
                    <>
                      {(featuredMemory.tags.length > 0 ||
                        featuredMemory.source) && (
                        <span aria-hidden="true" className="text-[#C9C0B1]">
                          ·
                        </span>
                      )}
                      <a
                        href={featuredMemory.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#566F85] underline decoration-[#566F85]/35 underline-offset-4 hover:text-[#3D5265]"
                      >
                        <span>{formatUrlHost(featuredMemory.url)}</span>
                        <ArrowUpRight
                          className="h-3.5 w-3.5"
                          aria-hidden="true"
                        />
                      </a>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onSelectMemory(featuredMemory)}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#1B2735] px-4 py-2 text-sm font-medium text-[#FAF7F2] transition-colors hover:bg-[#253547] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  <span>Revisit & Reflect</span>
                </button>
              </div>
            </div>
          </div>
        ) : memories.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[#D3CBBE] bg-white/60 p-10 text-center">
            <p className="font-serif text-xl text-[#24221E]">
              Your archive is waiting for its first memory.
            </p>
            <p className="mt-2 text-sm text-[#625D55]">
              Capture an idea, moment, or recommendation, or explore a realistic
              28-memory Demo Archive spanning multiple years and sources.
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onOpenCapture}
                className="inline-flex items-center gap-2 rounded-lg bg-[#5A7160] px-4 py-2 text-sm font-medium text-white hover:bg-[#4A5E50] cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Add First Memory</span>
              </button>
              <button
                type="button"
                onClick={onExploreDemoArchive}
                className="inline-flex items-center gap-2 rounded-lg border border-[#253547]/25 bg-white px-4 py-2 text-sm font-medium text-[#1B2735] hover:bg-[#F3EFE6] cursor-pointer"
              >
                <Compass className="h-4 w-4 text-[#637689]" aria-hidden="true" />
                <span>Explore Demo Archive</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-[#E4DED3] bg-white p-8">
            <p className="font-serif text-xl font-medium text-[#24221E]">
              No older memories ready to rediscover yet
            </p>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[#625D55]">
              The Pensieve surfaces entries saved at least{' '}
              <span className="tabular-nums font-medium text-[#24221E]">
                {REDISCOVER_MIN_AGE_DAYS} days
              </span>{' '}
              ago so recent notes have time to settle. Your oldest memory will
              become eligible in{' '}
              <span className="tabular-nums font-medium text-[#24221E]">
                {daysUntilFirstRediscovery}{' '}
                {daysUntilFirstRediscovery === 1 ? 'day' : 'days'}
              </span>
              , or you can explore the Demo Archive to preview multi-year
              rediscovery right away.
            </p>
          </div>
        )}
      </section>

      {/* Recent Memories Preview */}
      {recentMemories.length > 0 && (
        <section
          aria-labelledby="recent-heading"
          className="border-t border-[#E4DED3] pt-12"
        >
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <h2
                id="recent-heading"
                className="font-serif text-2xl font-medium text-[#24221E]"
              >
                Recent Memories
              </h2>
              <p className="mt-1 text-sm text-[#625D55]">
                The latest notes added to your collection.
              </p>
            </div>

            <button
              type="button"
              onClick={onNavigateCollection}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#5A7160] transition-colors hover:text-[#4A5E50] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>View all ({memories.length})</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {recentMemories.map((memory) => (
              <MemoryCard
                key={memory.id}
                memory={memory}
                onSelect={onSelectMemory}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
