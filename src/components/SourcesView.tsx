import { useRef, useState } from 'react';
import { Check, Compass, FileUp, FolderOpen, Trash2, X } from 'lucide-react';
import { MEMORY_SOURCES } from '../data/sources';
import { formatArchiveDate } from '../services/dates';
import {
  ParsedImportPreview,
  detectDuplicates,
  parseImportFile,
} from '../services/imports';
import {
  MemoryItem,
  MemorySourceApp,
  MemorySourceDefinition,
  SOURCE_APP_LABELS,
  SourceIntegrationStatus,
} from '../types/memory';

interface SourcesViewProps {
  memories: MemoryItem[];
  demoCount: number;
  demoTotalCount: number;
  onExploreDemoArchive: () => void;
  onRemoveDemoMemories: () => void;
  onCommitImport: (
    incomingItems: MemoryItem[],
    options: { mode: 'merge' | 'replace'; skipDuplicates: boolean; skippedInvalid: number }
  ) => void;
  onOpenArchiveData: () => void;
}

const STATUS_TEXT_STYLE: Record<SourceIntegrationStatus, string> = {
  available_for_import: 'text-[#5A7160]',
  planned: 'text-[#566F85]',
  requires_native_app: 'text-[#625D55]',
  not_yet_supported: 'text-[#8A8479]',
};

export function SourcesView({
  memories,
  demoCount,
  demoTotalCount,
  onExploreDemoArchive,
  onRemoveDemoMemories,
  onCommitImport,
  onOpenArchiveData,
}: SourcesViewProps) {
  const [selectedSourceApp, setSelectedSourceApp] =
    useState<MemorySourceApp>('json_import');
  const [preview, setPreview] = useState<ParsedImportPreview | null>(null);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmRemoveDemo, setConfirmRemoveDemo] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const personalCount = memories.filter(
    (m) => !m.isDemo && !m.isSample
  ).length;

  const handleChooseFileForSource = (
    appKey: MemorySourceApp,
    accept = '.json,.md,.markdown,.txt'
  ) => {
    setSelectedSourceApp(appKey);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.accept = accept;
      fileInputRef.current.click();
    }
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);

    try {
      const parsed = await parseImportFile(file, selectedSourceApp);
      if (!parsed.ok) {
        setError(parsed.error ?? 'Could not import this file.');
        setPreview(null);
        return;
      }
      setImportMode('merge');
      setSkipDuplicates(true);
      setPreview(parsed);
    } catch {
      setError('Unable to read the selected file.');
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
    setPreview(null);
  };

  return (
    <div className="space-y-12">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E4DED3] pb-8 sm:flex-row sm:items-end">
        <div className="max-w-2xl">
          <p className="text-xs font-medium tracking-widest uppercase text-[#8A8479]">
            Archive Inputs
          </p>
          <h1 className="mt-2 font-serif text-3xl font-medium tracking-tight text-[#24221E] sm:text-4xl">
            Memory Sources
          </h1>
          <p className="mt-2.5 text-[15px] leading-relaxed text-[#625D55]">
            Where your notes, highlights, and moments originate. File imports
            work on the web today; direct library integrations are scoped
            honestly for web and upcoming Mac and iPhone releases.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenArchiveData}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-[#E4DED3] bg-white px-4 py-2 text-sm font-medium text-[#24221E] transition-colors hover:border-[#C9C0B1] hover:bg-[#F3EFE6] whitespace-nowrap shrink-0 cursor-pointer sm:self-end"
        >
          <FolderOpen className="h-4 w-4 text-[#566F85]" aria-hidden="true" />
          <span>Export & Backup</span>
        </button>
      </div>

      {/* Explore Demo Archive Workbench */}
      <section
        aria-labelledby="demo-archive-heading"
        className="overflow-hidden rounded-2xl border border-[#253547]/20 bg-white"
      >
        <div className="bg-[#1B2735] px-6 py-4 text-[#FAF7F2] sm:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-medium tracking-widest uppercase text-[#C7D0D9]">
              Simulated Multi-Source Preview
            </p>
            <span className="text-xs tabular-nums text-[#919EAD]">
              {demoCount} of {demoTotalCount} demo entries active ·{' '}
              {personalCount} personal{' '}
              {personalCount === 1 ? 'memory' : 'memories'} preserved
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8">
          <div className="max-w-xl">
            <h2
              id="demo-archive-heading"
              className="font-serif text-xl font-medium text-[#24221E]"
            >
              Explore Demo Archive
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#625D55]">
              External accounts aren&apos;t connected yet. Populate Rewind with{' '}
              <span className="tabular-nums font-medium text-[#24221E]">
                {demoTotalCount} fictional memories
              </span>{' '}
              spanning several years — travel photographs, book notes, places,
              music, and journal reflections labeled with Google Photos, Google
              Drive, Apple Notes, Notion, and Instagram Saved. All entries are
              clearly marked as Demo data and can be removed anytime without
              affecting your personal notes.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onExploreDemoArchive}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1B2735] px-4 py-2.5 text-sm font-medium text-[#FAF7F2] transition-colors hover:bg-[#253547] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Compass className="h-4 w-4 text-[#C7D0D9]" aria-hidden="true" />
              <span>
                {demoCount >= demoTotalCount
                  ? 'Explore Demo Archive (Loaded)'
                  : 'Explore Demo Archive'}
              </span>
            </button>

            {demoCount > 0 && !confirmRemoveDemo && (
              <button
                type="button"
                onClick={() => setConfirmRemoveDemo(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E4DED3] bg-[#FAF7F2] px-3.5 py-2.5 text-xs font-medium text-[#9B4D3F] transition-colors hover:border-[#9B4D3F]/40 hover:bg-[#9B4D3F]/8 whitespace-nowrap shrink-0 cursor-pointer"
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
                  className="rounded-lg bg-[#9B4D3F] px-3.5 py-2.5 text-xs font-medium text-white hover:bg-[#823D31] whitespace-nowrap shrink-0 cursor-pointer"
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
      </section>

      {/* Hidden shared file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.md,.markdown,.txt"
        onChange={handleFileSelected}
        className="sr-only"
        aria-label="Choose a JSON, Markdown, or text file to import"
      />

      {/* File Import Workbench */}
      <section
        aria-labelledby="import-workbench-heading"
        className="rounded-2xl border border-[#E4DED3] bg-white p-6 sm:p-8"
      >
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="max-w-xl">
            <h2
              id="import-workbench-heading"
              className="font-serif text-xl font-medium text-[#24221E]"
            >
              Import from JSON or Text Files
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#625D55]">
              Upload a Rewind JSON export, a Google Keep Takeout JSON, or a{' '}
              <code className="text-xs text-[#24221E]">.md</code> /{' '}
              <code className="text-xs text-[#24221E]">.txt</code> note. Original
              dates and sources are preserved, and potential duplicates are
              flagged before saving.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <label htmlFor="import-source-select" className="sr-only">
              Source application label
            </label>
            <select
              id="import-source-select"
              value={selectedSourceApp}
              onChange={(e) =>
                setSelectedSourceApp(e.target.value as MemorySourceApp)
              }
              className="rounded-lg border border-[#E4DED3] bg-[#FAF7F2] px-3 py-2 text-xs font-medium text-[#24221E] focus:border-[#5A7160] focus:outline-none cursor-pointer"
            >
              <option value="json_import">General JSON file</option>
              <option value="text_import">General Text / Markdown</option>
              <option value="notion">From Notion export</option>
              <option value="google_keep">From Google Keep export</option>
              <option value="google_drive">From Google Drive export</option>
              <option value="apple_notes">From Apple Notes export</option>
            </select>

            <button
              type="button"
              onClick={() => handleChooseFileForSource(selectedSourceApp)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#5A7160] px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-[#4A5E50] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileUp className="h-4 w-4" aria-hidden="true" />
              <span>Choose File</span>
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-[#9B4D3F]/30 bg-[#9B4D3F]/8 px-4 py-3 text-sm text-[#9B4D3F]"
          >
            {error}
          </div>
        )}

        {/* Pre-import duplicate & metadata preview */}
        {preview && duplicateReport && (
          <div className="mt-6 rounded-xl border border-[#E4DED3] bg-[#FAF7F2] p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-[#566F85]">
                  Import Review · {preview.sourceFileName}
                </p>
                <h3 className="mt-1 font-serif text-lg font-medium text-[#24221E]">
                  Found{' '}
                  <span className="tabular-nums">{preview.items.length}</span>{' '}
                  {preview.items.length === 1 ? 'memory' : 'memories'} from{' '}
                  {SOURCE_APP_LABELS[preview.items[0].sourceApp]}
                </h3>
                {preview.skippedCount > 0 && (
                  <p className="mt-1 text-xs text-[#625D55]">
                    {preview.skippedCount} incomplete{' '}
                    {preview.skippedCount === 1 ? 'entry was' : 'entries were'}{' '}
                    skipped during parsing.
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => setPreview(null)}
                aria-label="Discard import preview"
                className="rounded-lg p-1.5 text-[#625D55] hover:bg-[#EFEAE0] hover:text-[#24221E] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Duplicate warning if detected */}
            {duplicateReport.duplicates.length > 0 ? (
              <div className="rounded-lg border border-[#E4DED3] bg-white p-4 text-sm">
                <p className="font-medium text-[#24221E]">
                  <span className="tabular-nums">
                    {duplicateReport.duplicates.length}
                  </span>{' '}
                  potential{' '}
                  {duplicateReport.duplicates.length === 1
                    ? 'duplicate'
                    : 'duplicates'}{' '}
                  detected
                </p>
                <ul className="mt-2 space-y-1 text-xs text-[#625D55]">
                  {duplicateReport.duplicates.slice(0, 3).map((dup, idx) => (
                    <li key={`${dup.incoming.id}-${idx}`}>
                      “{dup.incoming.title}” — {dup.reason}
                    </li>
                  ))}
                  {duplicateReport.duplicates.length > 3 && (
                    <li className="text-[#8A8479]">
                      And {duplicateReport.duplicates.length - 3} more…
                    </li>
                  )}
                </ul>

                {importMode === 'merge' && (
                  <label className="mt-3 inline-flex items-center gap-2 text-xs font-medium text-[#24221E] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={skipDuplicates}
                      onChange={(e) => setSkipDuplicates(e.target.checked)}
                      className="h-4 w-4 rounded border-[#C9C0B1] accent-[#5A7160]"
                    />
                    <span>Skip detected duplicates when merging</span>
                  </label>
                )}
              </div>
            ) : (
              <p className="flex items-center gap-1.5 text-xs text-[#5A7160]">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>No duplicates found against your current archive.</span>
              </p>
            )}

            {/* Sample of parsed entries */}
            <div className="space-y-2">
              <p className="text-xs font-medium text-[#625D55]">
                Preview ({Math.min(3, preview.items.length)} of{' '}
                {preview.items.length}):
              </p>
              <ul className="space-y-2">
                {preview.items.slice(0, 3).map((item) => (
                  <li
                    key={item.id}
                    className="rounded-lg border border-[#E4DED3] bg-white px-3.5 py-2.5 text-xs"
                  >
                    <p className="font-medium text-[#24221E]">{item.title}</p>
                    <p className="mt-0.5 text-[#625D55]">
                      {item.category} · Original date{' '}
                      <span className="tabular-nums">
                        {formatArchiveDate(item.createdAt)}
                      </span>
                      {item.source ? ` · ${item.source}` : ''}
                    </p>
                  </li>
                ))}
              </ul>
            </div>

            {/* Merge vs Replace + Actions */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#E4DED3] pt-4">
              {preview.format === 'json' ? (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setImportMode('merge')}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      importMode === 'merge'
                        ? 'border-[#566F85] bg-[#566F85] text-white'
                        : 'border-[#E4DED3] bg-white text-[#625D55]'
                    }`}
                  >
                    Merge with archive
                  </button>
                  <button
                    type="button"
                    onClick={() => setImportMode('replace')}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      importMode === 'replace'
                        ? 'border-[#566F85] bg-[#566F85] text-white'
                        : 'border-[#E4DED3] bg-white text-[#625D55]'
                    }`}
                  >
                    Replace archive
                  </button>
                </div>
              ) : (
                <span className="text-xs text-[#625D55]">
                  Adds to your existing collection
                </span>
              )}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setPreview(null)}
                  className="rounded-lg border border-[#E4DED3] bg-white px-3.5 py-2 text-xs font-medium text-[#625D55] hover:text-[#24221E] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmImport}
                  className="rounded-lg bg-[#5A7160] px-4 py-2 text-xs font-medium text-white hover:bg-[#4A5E50] cursor-pointer"
                >
                  Confirm Import
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Sources Directory */}
      <section aria-labelledby="sources-directory-heading" className="space-y-5">
        <div>
          <h2
            id="sources-directory-heading"
            className="font-serif text-2xl font-medium text-[#24221E]"
          >
            Connected & Upcoming Applications
          </h2>
          <p className="mt-1 text-sm text-[#625D55]">
            Clear status for each source across web and future native Mac and
            iPhone apps.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {MEMORY_SOURCES.map((source: MemorySourceDefinition) => (
            <div
              key={source.id}
              className="flex flex-col justify-between rounded-xl border border-[#E4DED3] bg-white p-6"
            >
              <div>
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="font-serif text-xl font-medium text-[#24221E]">
                    {source.name}
                  </h3>
                  <span
                    className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                      STATUS_TEXT_STYLE[source.status]
                    }`}
                  >
                    {source.statusLabel}
                  </span>
                </div>

                <p className="mt-2.5 text-sm leading-relaxed text-[#625D55]">
                  {source.description}
                </p>
              </div>

              {source.importAccept && (
                <div className="mt-5 border-t border-[#F0ECE4] pt-4">
                  <button
                    type="button"
                    onClick={() =>
                      handleChooseFileForSource(
                        source.appKey,
                        source.importAccept
                      )
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5A7160] transition-colors hover:text-[#4A5E50] cursor-pointer"
                  >
                    <FileUp className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      Import {source.name} export ({source.importAccept})
                    </span>
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
