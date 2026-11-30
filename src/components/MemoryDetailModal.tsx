import { useEffect, useState } from 'react';
import { ArrowUpRight, Pencil, Trash2, X } from 'lucide-react';
import {
  formatArchiveDate,
  formatRelativeAge,
  formatUrlHost,
} from '../services/dates';
import { findRelatedMemories } from '../services/rediscovery';
import { MemoryItem, SOURCE_APP_LABELS } from '../types/memory';
import { MemoryImage } from './MemoryImage';

interface MemoryDetailModalProps {
  memory: MemoryItem | null;
  allMemories?: MemoryItem[];
  onClose: () => void;
  onEdit: (memory: MemoryItem) => void;
  onDelete: (memoryId: string) => void;
  onAddReflection: (memoryId: string, note: string) => void;
  onSelectRelated?: (memory: MemoryItem) => void;
}

export function MemoryDetailModal({
  memory,
  allMemories = [],
  onClose,
  onEdit,
  onDelete,
  onAddReflection,
  onSelectRelated,
}: MemoryDetailModalProps) {
  const [reflectionText, setReflectionText] = useState('');
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  useEffect(() => {
    setReflectionText('');
    setConfirmingDelete(false);
  }, [memory?.id]);

  useEffect(() => {
    if (!memory) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [memory, onClose]);

  if (!memory) return null;

  const handleReflectionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = reflectionText.trim();
    if (!trimmed) return;
    onAddReflection(memory.id, trimmed);
    setReflectionText('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#24221E]/35 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="detail-modal-title"
    >
      <div
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E4DED3] bg-[#FAF7F2] p-6 shadow-xl sm:p-9"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top metadata & close */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#625D55]">
            <span className="font-medium text-[#5A7160]">{memory.category}</span>
            <span aria-hidden="true" className="text-[#C9C0B1]">
              ·
            </span>
            <span className="tabular-nums">
              Created {formatArchiveDate(memory.createdAt)} (
              {formatRelativeAge(memory.createdAt)})
            </span>
            {memory.importedAt && (
              <>
                <span aria-hidden="true" className="text-[#C9C0B1]">
                  ·
                </span>
                <span className="tabular-nums text-[#625D55]">
                  Imported {formatArchiveDate(memory.importedAt)}
                </span>
              </>
            )}
            {memory.isDemo && (
              <>
                <span aria-hidden="true" className="text-[#C9C0B1]">
                  ·
                </span>
                <span className="font-medium text-[#637689]">Demo entry</span>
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
            {memory.lastRevisitedAt && (
              <>
                <span aria-hidden="true" className="text-[#C9C0B1]">
                  ·
                </span>
                <span className="tabular-nums text-[#566F85]">
                  Last revisited {formatArchiveDate(memory.lastRevisitedAt)}
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close memory details"
            className="-mr-1 -mt-1 rounded-lg p-2 text-[#625D55] transition-colors hover:bg-[#EFEAE0] hover:text-[#24221E] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Title & Optional Image & Body */}
        <h2
          id="detail-modal-title"
          className="mt-4 font-serif text-2xl font-medium leading-snug text-[#24221E] sm:text-3xl"
        >
          {memory.title}
        </h2>

        {memory.image && (
          <div className="mt-5 overflow-hidden rounded-xl border border-[#E4DED3] bg-[#F3EFE6]">
            <MemoryImage
              src={memory.image}
              alt={memory.title}
              className="max-h-80 w-full object-cover"
            />
          </div>
        )}

        <div className="mt-5 max-w-[65ch] whitespace-pre-line text-base leading-[1.7] text-[#24221E]/90">
          {memory.description}
        </div>

        {/* Source, Origin App, URL & Tags */}
        {(memory.source ||
          memory.url ||
          memory.sourceApp !== 'manual' ||
          memory.tags.length > 0) && (
          <div className="mt-6 flex flex-col gap-3 border-t border-[#E4DED3] pt-5 text-sm">
            {memory.sourceApp !== 'manual' && (
              <div className="flex flex-wrap items-center gap-2 text-[#625D55]">
                <span className="text-xs font-medium uppercase tracking-wider text-[#8A8479]">
                  Origin
                </span>
                <span className="text-[#24221E]">
                  {SOURCE_APP_LABELS[memory.sourceApp]}
                  {memory.isDemo ? ' (Demo archive)' : ''}
                </span>
              </div>
            )}

            {memory.source && (
              <div className="flex flex-wrap items-center gap-2 text-[#625D55]">
                <span className="text-xs font-medium uppercase tracking-wider text-[#8A8479]">
                  Source
                </span>
                <span className="text-[#24221E]">{memory.source}</span>
              </div>
            )}

            {memory.url && (
              <div className="flex flex-wrap items-center gap-2 text-[#625D55]">
                <span className="text-xs font-medium uppercase tracking-wider text-[#8A8479]">
                  Link
                </span>
                <a
                  href={memory.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-medium text-[#566F85] underline decoration-[#566F85]/40 underline-offset-4 transition-colors hover:text-[#3D5265]"
                >
                  <span>{formatUrlHost(memory.url)}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
            )}

            {memory.tags.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#625D55]">
                <span className="font-medium uppercase tracking-wider text-[#8A8479]">
                  Tags
                </span>
                {memory.tags.map((tag) => (
                  <span key={tag} className="text-[#24221E]">
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Revisit Reflections */}
        <div className="mt-7 border-t border-[#E4DED3] pt-6">
          <div className="flex items-baseline justify-between">
            <h3 className="font-serif text-lg font-medium text-[#24221E]">
              Reflections on Revisiting
            </h3>
            <span className="text-xs tabular-nums text-[#8A8479]">
              {memory.reflections.length}{' '}
              {memory.reflections.length === 1 ? 'note' : 'notes'}
            </span>
          </div>

          {memory.reflections.length > 0 ? (
            <ul className="mt-4 space-y-3">
              {memory.reflections.map((ref) => (
                <li
                  key={ref.id}
                  className="rounded-xl border border-[#E4DED3] bg-white px-4 py-3.5"
                >
                  <p className="text-sm leading-relaxed text-[#24221E]">
                    {ref.note}
                  </p>
                  <p className="mt-2 text-xs tabular-nums text-[#8A8479]">
                    Added {formatArchiveDate(ref.createdAt)} (
                    {formatRelativeAge(ref.createdAt)})
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-[#625D55]">
              No revisit notes yet. Add a thought on how this feels today.
            </p>
          )}

          <form onSubmit={handleReflectionSubmit} className="mt-4 space-y-2.5">
            <label htmlFor="detail-reflection-input" className="sr-only">
              Add a reflection note
            </label>
            <textarea
              id="detail-reflection-input"
              rows={2}
              value={reflectionText}
              onChange={(e) => setReflectionText(e.target.value)}
              placeholder="Write a brief reflection while revisiting this memory..."
              className="w-full resize-none rounded-lg border border-[#E4DED3] bg-white px-3.5 py-2.5 text-sm leading-relaxed text-[#24221E] placeholder:text-[#9D968A] focus:border-[#566F85] focus:outline-none focus:ring-2 focus:ring-[#566F85]/15"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={!reflectionText.trim()}
                className="rounded-lg bg-[#566F85] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#465B6E] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Save Reflection
              </button>
            </div>
          </form>
        </div>

        {/* Related Memories (strictly from real shared tags/category) */}
        {allMemories.length > 1 && onSelectRelated && (() => {
          const related = findRelatedMemories(memory, allMemories, 3);
          if (related.length === 0) return null;
          return (
            <div className="mt-6 border-t border-[#E4DED3] pt-5">
              <h3 className="font-serif text-base font-medium text-[#24221E]">
                Related Memories
              </h3>
              <ul className="mt-3 space-y-2">
                {related.map((match) => (
                  <li key={match.memory.id}>
                    <button
                      type="button"
                      onClick={() => onSelectRelated(match.memory)}
                      className="flex w-full items-baseline justify-between gap-3 rounded-xl border border-[#E4DED3] bg-white px-4 py-2.5 text-left transition-colors hover:border-[#C9C0B1] hover:bg-[#F3EFE6]/50 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#24221E]">
                          {match.memory.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[#637689]">
                          {match.reason}
                          {match.memory.isDemo ? ' · Demo' : ''}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs tabular-nums text-[#8A8479]">
                        {formatRelativeAge(match.memory.createdAt)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          );
        })()}

        {/* Footer actions: Edit / Delete */}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[#E4DED3] pt-5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEdit(memory)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DED3] bg-white px-3.5 py-2 text-xs font-medium text-[#625D55] transition-colors hover:border-[#C9C0B1] hover:text-[#24221E] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Edit</span>
            </button>

            {!confirmingDelete ? (
              <button
                type="button"
                onClick={() => setConfirmingDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-transparent px-3 py-2 text-xs font-medium text-[#8A8479] transition-colors hover:bg-[#F3EFE6] hover:text-[#9B4D3F] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Delete</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onDelete(memory.id)}
                  className="rounded-lg bg-[#9B4D3F] px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-[#823D31] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmingDelete(false)}
                  className="rounded-lg px-2.5 py-2 text-xs font-medium text-[#625D55] hover:text-[#24221E] cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E4DED3] bg-white px-4 py-2 text-xs font-medium text-[#24221E] transition-colors hover:bg-[#F3EFE6] whitespace-nowrap shrink-0 cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
