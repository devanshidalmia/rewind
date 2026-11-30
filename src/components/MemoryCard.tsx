import { ArrowUpRight } from 'lucide-react';
import {
  formatArchiveDate,
  formatRelativeAge,
  formatUrlHost,
} from '../services/dates';
import { MemoryItem, SOURCE_APP_LABELS } from '../types/memory';
import { MemoryImage } from './MemoryImage';

interface MemoryCardProps {
  memory: MemoryItem;
  onSelect: (memory: MemoryItem) => void;
}

const CATEGORY_ACCENT: Record<MemoryItem['category'], string> = {
  Ideas: 'text-[#5A7160]',
  Moments: 'text-[#566F85]',
  Discoveries: 'text-[#5A7160]',
  Recommendations: 'text-[#566F85]',
  Inspiration: 'text-[#5A7160]',
};

export function MemoryCard({ memory, onSelect }: MemoryCardProps) {
  const reflectionCount = memory.reflections.length;
  const showSourceApp = memory.sourceApp !== 'manual';

  return (
    <article
      onClick={() => onSelect(memory)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(memory);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`Open memory: ${memory.title}`}
      className="group flex h-full flex-col justify-between overflow-hidden rounded-xl border border-[#E4DED3] bg-white text-left transition-all duration-150 hover:border-[#C9C0B1] hover:shadow-[0_4px_20px_-8px_rgba(36,34,30,0.08)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5A7160] cursor-pointer"
    >
      <div>
        {memory.image && (
          <div className="aspect-[16/9] w-full overflow-hidden border-b border-[#F0ECE4] bg-[#F3EFE6]">
            <MemoryImage
              src={memory.image}
              alt={memory.title}
              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            />
          </div>
        )}

        <div className="p-6">
          {/* Clean unboxed metadata kicker */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#625D55]">
            <span className={`font-medium ${CATEGORY_ACCENT[memory.category]}`}>
              {memory.category}
            </span>
            <span aria-hidden="true" className="text-[#C9C0B1]">
              ·
            </span>
            <span
              className="tabular-nums"
              title={formatArchiveDate(memory.createdAt)}
            >
              {formatRelativeAge(memory.createdAt)}
            </span>
            {showSourceApp && (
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
                <span className="text-[#8A8479]">Sample</span>
              </>
            )}
            {reflectionCount > 0 && (
              <>
                <span aria-hidden="true" className="text-[#C9C0B1]">
                  ·
                </span>
                <span className="tabular-nums text-[#566F85]">
                  {reflectionCount}{' '}
                  {reflectionCount === 1 ? 'reflection' : 'reflections'}
                </span>
              </>
            )}
          </div>

          <h3 className="mt-3 font-serif text-xl font-medium leading-snug text-[#24221E] transition-colors group-hover:text-[#4A5E50]">
            {memory.title}
          </h3>

          <p className="mt-2.5 line-clamp-3 text-[15px] leading-relaxed text-[#625D55]">
            {memory.description}
          </p>
        </div>
      </div>

      {/* Footer metadata: tags, source, URL */}
      {(memory.source || memory.url || memory.tags.length > 0) && (
        <div className="mx-6 mb-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[#F0ECE4] pt-3.5 text-xs text-[#8A8479]">
          {memory.tags.length > 0 ? (
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              {memory.tags.slice(0, 4).map((tag) => (
                <span key={tag} className="text-[#625D55]">
                  #{tag}
                </span>
              ))}
              {memory.tags.length > 4 && (
                <span className="tabular-nums">+{memory.tags.length - 4}</span>
              )}
            </div>
          ) : (
            <span />
          )}

          {(memory.url || memory.source) && (
            <span className="inline-flex max-w-[200px] items-center gap-1 truncate text-[#566F85]">
              {memory.url ? (
                <>
                  <span className="truncate">{formatUrlHost(memory.url)}</span>
                  <ArrowUpRight
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                </>
              ) : (
                <span className="truncate">{memory.source}</span>
              )}
            </span>
          )}
        </div>
      )}
    </article>
  );
}
