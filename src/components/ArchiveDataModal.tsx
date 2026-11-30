import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Compass,
  Download,
  HardDrive,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { getLocalDateKey } from '../services/dates';
import {
  ParsedImportPreview,
  buildArchiveExportJson,
  detectDuplicates,
  parseImportFile,
} from '../services/imports';
import { MemoryItem } from '../types/memory';

interface ArchiveDataModalProps {
  isOpen: boolean;
  memories: MemoryItem[];
  demoCount: number;
  demoTotalCount: number;
  storageAvailable: boolean;
  onClose: () => void;
  onCommitImport: (
    incomingItems: MemoryItem[],
    options: { mode: 'merge' | 'replace'; skipDuplicates: boolean; skippedInvalid: number }
  ) => void;
  onExploreDemoArchive: () => void;
  onRemoveDemoMemories: () => void;
  onRemoveSampleMemories: () => void;
  onRestoreSampleMemories: () => void;
}

export function ArchiveDataModal({
  isOpen,
  memories,
  demoCount,
  demoTotalCount,
  storageAvailable,
  onClose,
  onCommitImport,
  onExploreDemoArchive,
  onRemoveDemoMemories,
  onRemoveSampleMemories,
  onRestoreSampleMemories,
}: ArchiveDataModalProps) {
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [preview, setPreview] = useState<ParsedImportPreview | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmRemoveSamples, setConfirmRemoveSamples] = useState(false);
  const [confirmRemoveDemo, setConfirmRemoveDemo] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setImportError(null);
    setPreview(null);
    setImportMode('merge');
    setSkipDuplicates(true);
    setConfirmRemoveSamples(false);
    setConfirmRemoveDemo(false);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sampleCount = memories.filter((m) => m.isSample).length;
  const userCount = memories.filter((m) => !m.isSample && !m.isDemo).length;

  const handleExport = () => {
    const json = buildArchiveExportJson(memories);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `rewind-archive-${getLocalDateKey()}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const sourceHint = file.name.toLowerCase().endsWith('.json')
        ? 'json_import'
        : 'text_import';
      const result = await parseImportFile(file, sourceHint);
      if (!result.ok) {
        setImportError(result.error ?? 'Unable to import file.');
        setPreview(null);
        return;
      }
      setPreview(result);
    } catch {
      setImportError('Could not read the selected file.');
      setPreview(null);
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const duplicateReport = preview
    ? detectDuplicates(preview.items, memories)
    : null;

  const handleConfirmImport = () => {
    if (!preview) return;
    onCommitImport(preview.items, {
      mode: importMode,
      skipDuplicates,
      skippedInvalid: preview.skippedCount,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#24221E]/35 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="archive-data-title"
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E4DED3] bg-[#FAF7F2] p-6 shadow-xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E4DED3] pb-4">
          <div>
            <h2
              id="archive-data-title"
              className="font-serif text-2xl font-medium text-[#24221E]"
            >
              Archive & Backup
            </h2>
            <p className="mt-1 text-sm text-[#625D55]">
              Export, import, and manage how your archive is stored.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Archive and Backup dialog"
            className="rounded-lg p-2 text-[#625D55] transition-colors hover:bg-[#EFEAE0] hover:text-[#24221E] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-6 space-y-6">
          {/* Storage Explanation */}
          <div className="rounded-xl border border-[#E4DED3] bg-white p-4">
            <div className="flex items-start gap-3">
              <HardDrive
                className="mt-0.5 h-4 w-4 shrink-0 text-[#566F85]"
                aria-hidden="true"
              />
              <div className="text-sm leading-relaxed text-[#625D55]">
                <p className="font-medium text-[#24221E]">
                  Stored locally in this browser
                </p>
                <p className="mt-1">
                  Your memories stay saved across refreshes in this browser&apos;s{' '}
                  <code className="text-xs text-[#24221E]">localStorage</code>,
                  and are <strong className="font-medium text-[#24221E]">not</strong>{' '}
                  automatically synced across other browsers or devices. Export a
                  JSON backup regularly if you want a portable copy.
                </p>
                {!storageAvailable && (
                  <p className="mt-2 font-medium text-[#9B4D3F]">
                    Warning: localStorage appears unavailable in this browsing
                    session. Changes may not persist after closing this tab.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Export & Import */}
          <div className="space-y-4 border-t border-[#E4DED3] pt-5">
            <h3 className="font-serif text-lg font-medium text-[#24221E]">
              Export & Import
            </h3>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4DED3] bg-white p-4">
              <div>
                <p className="text-sm font-medium text-[#24221E]">
                  Export archive
                </p>
                <p className="text-xs text-[#625D55]">
                  Download all{' '}
                  <span className="tabular-nums font-medium">
                    {memories.length}
                  </span>{' '}
                  {memories.length === 1 ? 'memory' : 'memories'} and their
                  reflections as JSON.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExport}
                disabled={memories.length === 0}
                className="inline-flex items-center gap-2 rounded-lg bg-[#5A7160] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#4A5E50] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export JSON</span>
              </button>
            </div>

            <div className="rounded-xl border border-[#E4DED3] bg-white p-4 space-y-3">
              <div>
                <p className="text-sm font-medium text-[#24221E]">
                  Import from JSON, Markdown, or Text
                </p>
                <p className="text-xs text-[#625D55]">
                  Preserves original dates and sources, and checks for potential
                  duplicates before adding.
                </p>
              </div>

              {importError && (
                <p
                  role="alert"
                  className="rounded-lg border border-[#9B4D3F]/30 bg-[#9B4D3F]/8 px-3 py-2 text-xs text-[#9B4D3F]"
                >
                  {importError}
                </p>
              )}

              {!preview ? (
                <div>
                  <input
                    ref={fileInputRef}
                    id="import-archive-file"
                    type="file"
                    accept="application/json,.json,.md,.markdown,.txt"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                  <label
                    htmlFor="import-archive-file"
                    className="inline-flex items-center gap-2 rounded-lg border border-[#E4DED3] bg-[#FAF7F2] px-4 py-2 text-xs font-medium text-[#24221E] transition-colors hover:border-[#C9C0B1] hover:bg-[#F3EFE6] cursor-pointer"
                  >
                    <Upload
                      className="h-3.5 w-3.5 text-[#566F85]"
                      aria-hidden="true"
                    />
                    <span>Choose File (.json, .md, .txt)</span>
                  </label>
                </div>
              ) : (
                duplicateReport && (
                  <div className="space-y-3 rounded-lg border border-[#E4DED3] bg-[#FAF7F2] p-3.5 text-xs">
                    <p className="font-medium text-[#24221E]">
                      Ready to import{' '}
                      <span className="tabular-nums">
                        {preview.items.length}
                      </span>{' '}
                      {preview.items.length === 1 ? 'memory' : 'memories'} from{' '}
                      {preview.sourceFileName}
                    </p>

                    {duplicateReport.duplicates.length > 0 ? (
                      <div className="space-y-2 rounded-md border border-[#E4DED3] bg-white p-2.5 text-[#625D55]">
                        <p className="font-medium text-[#24221E]">
                          {duplicateReport.duplicates.length} potential{' '}
                          {duplicateReport.duplicates.length === 1
                            ? 'duplicate'
                            : 'duplicates'}{' '}
                          detected
                        </p>
                        {importMode === 'merge' && (
                          <label className="inline-flex items-center gap-2 text-[#24221E] cursor-pointer">
                            <input
                              type="checkbox"
                              checked={skipDuplicates}
                              onChange={(e) =>
                                setSkipDuplicates(e.target.checked)
                              }
                              className="h-3.5 w-3.5 rounded accent-[#5A7160]"
                            />
                            <span>Skip detected duplicates</span>
                          </label>
                        )}
                      </div>
                    ) : (
                      <p className="inline-flex items-center gap-1.5 text-[#5A7160]">
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>No duplicates detected</span>
                      </p>
                    )}

                    {preview.format === 'json' && (
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setImportMode('merge')}
                          className={`rounded-md border px-2.5 py-1 font-medium cursor-pointer ${
                            importMode === 'merge'
                              ? 'border-[#566F85] bg-[#566F85] text-white'
                              : 'border-[#E4DED3] bg-white text-[#625D55]'
                          }`}
                        >
                          Merge
                        </button>
                        <button
                          type="button"
                          onClick={() => setImportMode('replace')}
                          className={`rounded-md border px-2.5 py-1 font-medium cursor-pointer ${
                            importMode === 'replace'
                              ? 'border-[#566F85] bg-[#566F85] text-white'
                              : 'border-[#E4DED3] bg-white text-[#625D55]'
                          }`}
                        >
                          Replace archive
                        </button>
                      </div>
                    )}

                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setPreview(null)}
                        className="rounded-md px-2.5 py-1.5 font-medium text-[#625D55] hover:text-[#24221E] cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={handleConfirmImport}
                        className="rounded-md bg-[#5A7160] px-3.5 py-1.5 font-medium text-white hover:bg-[#4A5E50] cursor-pointer"
                      >
                        Confirm Import
                      </button>
                    </div>
                  </div>
                )
              )}
            </div>
          </div>

          {/* Demo Archive Management */}
          <div className="space-y-3 border-t border-[#E4DED3] pt-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-serif text-lg font-medium text-[#24221E]">
                Demo Archive
              </h3>
              <span className="text-xs tabular-nums text-[#625D55]">
                {demoCount} / {demoTotalCount} demo · {userCount} personal
              </span>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4DED3] bg-white p-4">
              <p className="max-w-sm text-xs leading-relaxed text-[#625D55]">
                {demoCount > 0
                  ? 'Remove all Demo Archive entries without affecting your personal memories.'
                  : `Add ${demoTotalCount} fictional multi-year memories across travel, books, music, and notes to explore Rewind.`}
              </p>

              <div className="flex flex-wrap items-center gap-2">
                {demoCount < demoTotalCount && (
                  <button
                    type="button"
                    onClick={onExploreDemoArchive}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#1B2735] px-3.5 py-2 text-xs font-medium text-[#FAF7F2] transition-colors hover:bg-[#253547] whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Compass
                      className="h-3.5 w-3.5 text-[#C7D0D9]"
                      aria-hidden="true"
                    />
                    <span>Explore Demo Archive</span>
                  </button>
                )}

                {demoCount > 0 && !confirmRemoveDemo && (
                  <button
                    type="button"
                    onClick={() => setConfirmRemoveDemo(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DED3] bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#9B4D3F] transition-colors hover:border-[#9B4D3F]/40 hover:bg-[#9B4D3F]/8 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove Demo Entries</span>
                  </button>
                )}

                {demoCount > 0 && confirmRemoveDemo && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onRemoveDemoMemories();
                        setConfirmRemoveDemo(false);
                      }}
                      className="rounded-lg bg-[#9B4D3F] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#823D31] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Confirm Remove ({demoCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRemoveDemo(false)}
                      className="rounded-lg px-2.5 py-2 text-xs font-medium text-[#625D55] hover:text-[#24221E] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Starter Sample Memories Management */}
          <div className="space-y-3 border-t border-[#E4DED3] pt-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="font-serif text-lg font-medium text-[#24221E]">
                Starter Samples
              </h3>
              <span className="text-xs tabular-nums text-[#625D55]">
                {sampleCount} starter sample · {userCount} personal
              </span>
            </div>

            {sampleCount > 0 ? (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4DED3] bg-white p-4">
                <p className="max-w-sm text-xs leading-relaxed text-[#625D55]">
                  Remove the initial starter sample entries so only your own
                  memories remain.
                </p>
                {!confirmRemoveSamples ? (
                  <button
                    type="button"
                    onClick={() => setConfirmRemoveSamples(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DED3] bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#9B4D3F] transition-colors hover:border-[#9B4D3F]/40 hover:bg-[#9B4D3F]/8 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove Samples</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onRemoveSampleMemories();
                        setConfirmRemoveSamples(false);
                      }}
                      className="rounded-lg bg-[#9B4D3F] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#823D31] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Confirm Remove ({sampleCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRemoveSamples(false)}
                      className="rounded-lg px-2.5 py-2 text-xs font-medium text-[#625D55] hover:text-[#24221E] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E4DED3] bg-white p-4">
                <p className="max-w-sm text-xs leading-relaxed text-[#625D55]">
                  No starter sample entries are currently in your archive.
                </p>
                <button
                  type="button"
                  onClick={onRestoreSampleMemories}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DED3] bg-[#FAF7F2] px-3.5 py-2 text-xs font-medium text-[#24221E] transition-colors hover:bg-[#F3EFE6] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add Starter Samples</span>
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="mt-6 flex justify-end border-t border-[#E4DED3] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#E4DED3] bg-white px-4 py-2 text-xs font-medium text-[#24221E] hover:bg-[#F3EFE6] cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
