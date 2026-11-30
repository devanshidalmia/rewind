import { useEffect, useRef, useState } from 'react';
import { ImagePlus, Trash2, X } from 'lucide-react';
import {
  fromLocalDateInputValue,
  getLocalDateKey,
  isHttpUrl,
  isValidImageSource,
  readAndCompressImageFile,
  toLocalDateInputValue,
} from '../services/dates';
import { MemoryPayload } from '../services/memories';
import {
  MEMORY_CATEGORIES,
  MemoryCategory,
  MemoryItem,
} from '../types/memory';
import { MemoryImage } from './MemoryImage';

export type CaptureFormPayload = MemoryPayload;

interface CaptureModalProps {
  isOpen: boolean;
  editingMemory?: MemoryItem | null;
  onClose: () => void;
  onSave: (payload: CaptureFormPayload, existingId?: string) => void;
}

export function CaptureModal({
  isOpen,
  editingMemory,
  onClose,
  onSave,
}: CaptureModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<MemoryCategory>('Ideas');
  const [dateValue, setDateValue] = useState(getLocalDateKey());
  const [source, setSource] = useState('');
  const [url, setUrl] = useState('');
  const [image, setImage] = useState('');
  const [imageUrlDraft, setImageUrlDraft] = useState('');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isProcessingImage, setIsProcessingImage] = useState(false);

  const imageFileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (editingMemory) {
      setTitle(editingMemory.title);
      setDescription(editingMemory.description);
      setCategory(editingMemory.category);
      setDateValue(toLocalDateInputValue(editingMemory.createdAt));
      setSource(editingMemory.source ?? '');
      setUrl(editingMemory.url ?? '');
      setImage(editingMemory.image ?? '');
      setImageUrlDraft(
        editingMemory.image && isHttpUrl(editingMemory.image)
          ? editingMemory.image
          : ''
      );
      setTags(editingMemory.tags);
      setTagInput('');
    } else {
      setTitle('');
      setDescription('');
      setCategory('Ideas');
      setDateValue(getLocalDateKey());
      setSource('');
      setUrl('');
      setImage('');
      setImageUrlDraft('');
      setTags([]);
      setTagInput('');
    }
    setError(null);
    setIsProcessingImage(false);
  }, [isOpen, editingMemory]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const parseTagsFromString = (raw: string, currentTags: string[]) => {
    const incoming = raw
      .split(',')
      .map((t) => t.trim().toLowerCase().replace(/^#/, ''))
      .filter(Boolean);
    const merged = [...currentTags];
    for (const tag of incoming) {
      if (!merged.includes(tag)) {
        merged.push(tag);
      }
    }
    return merged;
  };

  const handleAddTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      if (tagInput.trim()) {
        setTags((prev) => parseTagsFromString(tagInput, prev));
        setTagInput('');
      }
    } else if (e.key === 'Backspace' && !tagInput && tags.length > 0) {
      setTags((prev) => prev.slice(0, -1));
    }
  };

  const handleRemoveTag = (tagToRemove: string) => {
    setTags((prev) => prev.filter((t) => t !== tagToRemove));
  };

  const handleImageFileSelect = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setIsProcessingImage(true);
    try {
      const compressed = await readAndCompressImageFile(file);
      setImage(compressed);
      setImageUrlDraft('');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to attach this image.'
      );
    } finally {
      setIsProcessingImage(false);
      if (imageFileInputRef.current) {
        imageFileInputRef.current.value = '';
      }
    }
  };

  const handleImageUrlChange = (value: string) => {
    setImageUrlDraft(value);
    if (!value.trim()) {
      if (isHttpUrl(image)) {
        setImage('');
      }
      return;
    }
    if (isHttpUrl(value)) {
      setImage(value.trim());
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedDescription = description.trim();
    const trimmedUrl = url.trim();
    const trimmedImageDraft = imageUrlDraft.trim();

    if (!trimmedTitle) {
      setError('Please give this memory a title.');
      return;
    }
    if (!trimmedDescription) {
      setError(
        'Please add a brief note or description so your future self remembers why this mattered.'
      );
      return;
    }
    if (!dateValue) {
      setError('Please select a valid creation date.');
      return;
    }
    if (trimmedUrl && !isHttpUrl(trimmedUrl)) {
      setError(
        'Please enter a valid URL starting with http:// or https://, or leave the Link URL field empty.'
      );
      return;
    }
    if (trimmedImageDraft && !isHttpUrl(trimmedImageDraft)) {
      setError(
        'Please enter a valid image URL starting with http:// or https://, or upload an image file.'
      );
      return;
    }

    const finalTags = tagInput.trim()
      ? parseTagsFromString(tagInput, tags)
      : tags;

    const finalImage =
      image && isValidImageSource(image)
        ? image
        : trimmedImageDraft && isHttpUrl(trimmedImageDraft)
        ? trimmedImageDraft
        : undefined;

    onSave(
      {
        title: trimmedTitle,
        description: trimmedDescription,
        category,
        tags: finalTags,
        source: source.trim() ? source.trim() : undefined,
        url: trimmedUrl || undefined,
        image: finalImage,
        createdAt: fromLocalDateInputValue(
          dateValue,
          editingMemory?.createdAt
        ),
      },
      editingMemory?.id
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#24221E]/35 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="capture-modal-title"
    >
      <div
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E4DED3] bg-[#FAF7F2] p-6 shadow-xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#E4DED3] pb-4">
          <div>
            <h2
              id="capture-modal-title"
              className="font-serif text-2xl font-medium text-[#24221E]"
            >
              {editingMemory ? 'Edit Memory' : 'Capture a Memory'}
            </h2>
            <p className="mt-1 text-sm text-[#625D55]">
              {editingMemory
                ? 'Refine the details of this archived note.'
                : 'Save an idea, moment, discovery, or recommendation worth revisiting.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-lg p-2 text-[#625D55] transition-colors hover:bg-[#EFEAE0] hover:text-[#24221E] cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-[#9B4D3F]/30 bg-[#9B4D3F]/8 px-4 py-3 text-sm text-[#9B4D3F]"
            >
              {error}
            </div>
          )}

          {/* Category segmented selector */}
          <div>
            <span
              id="capture-category-label"
              className="block text-sm font-medium text-[#24221E]"
            >
              Category
            </span>
            <div
              role="radiogroup"
              aria-labelledby="capture-category-label"
              className="mt-2 flex flex-wrap gap-2"
            >
              {MEMORY_CATEGORIES.map((cat) => {
                const selected = category === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setCategory(cat)}
                    className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selected
                        ? 'border-[#5A7160] bg-[#5A7160] text-white'
                        : 'border-[#E4DED3] bg-white text-[#625D55] hover:border-[#C9C0B1] hover:text-[#24221E]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Title */}
          <div>
            <label
              htmlFor="memory-title"
              className="block text-sm font-medium text-[#24221E]"
            >
              Title <span className="text-[#9B4D3F]">*</span>
            </label>
            <input
              id="memory-title"
              type="text"
              required
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g., Walking paths without headphones"
              autoFocus
              className="mt-1.5 w-full rounded-lg border border-[#E4DED3] bg-white px-3.5 py-2.5 text-[15px] text-[#24221E] placeholder:text-[#9D968A] focus:border-[#5A7160] focus:outline-none focus:ring-2 focus:ring-[#5A7160]/15"
            />
          </div>

          {/* Description */}
          <div>
            <label
              htmlFor="memory-description"
              className="block text-sm font-medium text-[#24221E]"
            >
              Notes & Context <span className="text-[#9B4D3F]">*</span>
            </label>
            <textarea
              id="memory-description"
              rows={4}
              required
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (error) setError(null);
              }}
              placeholder="What caught your attention, or what do you want to remember about this?"
              className="mt-1.5 w-full resize-y rounded-lg border border-[#E4DED3] bg-white px-3.5 py-2.5 text-[15px] leading-relaxed text-[#24221E] placeholder:text-[#9D968A] focus:border-[#5A7160] focus:outline-none focus:ring-2 focus:ring-[#5A7160]/15"
            />
          </div>

          {/* Creation Date & Source row */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="memory-date"
                className="block text-sm font-medium text-[#24221E]"
              >
                Creation Date
              </label>
              <input
                id="memory-date"
                type="date"
                max={getLocalDateKey()}
                value={dateValue}
                onChange={(e) => {
                  setDateValue(e.target.value);
                  if (error) setError(null);
                }}
                className="mt-1.5 w-full rounded-lg border border-[#E4DED3] bg-white px-3.5 py-2.5 text-sm tabular-nums text-[#24221E] focus:border-[#5A7160] focus:outline-none focus:ring-2 focus:ring-[#5A7160]/15"
              />
            </div>

            <div>
              <label
                htmlFor="memory-source"
                className="block text-sm font-medium text-[#24221E]"
              >
                Source / Attribution{' '}
                <span className="font-normal text-[#8A8479]">(optional)</span>
              </label>
              <input
                id="memory-source"
                type="text"
                value={source}
                onChange={(e) => setSource(e.target.value)}
                placeholder="Book, person, or place"
                className="mt-1.5 w-full rounded-lg border border-[#E4DED3] bg-white px-3.5 py-2.5 text-sm text-[#24221E] placeholder:text-[#9D968A] focus:border-[#566F85] focus:outline-none focus:ring-2 focus:ring-[#566F85]/15"
              />
            </div>
          </div>

          {/* Optional Link URL */}
          <div>
            <label
              htmlFor="memory-url"
              className="block text-sm font-medium text-[#24221E]"
            >
              Link URL{' '}
              <span className="font-normal text-[#8A8479]">(optional)</span>
            </label>
            <input
              id="memory-url"
              type="url"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (error) setError(null);
              }}
              placeholder="https://example.com/article"
              className="mt-1.5 w-full rounded-lg border border-[#E4DED3] bg-white px-3.5 py-2.5 text-sm text-[#24221E] placeholder:text-[#9D968A] focus:border-[#566F85] focus:outline-none focus:ring-2 focus:ring-[#566F85]/15"
            />
          </div>

          {/* Optional Image */}
          <div>
            <span className="block text-sm font-medium text-[#24221E]">
              Image{' '}
              <span className="font-normal text-[#8A8479]">(optional)</span>
            </span>

            {image ? (
              <div className="mt-2 overflow-hidden rounded-xl border border-[#E4DED3] bg-white">
                <MemoryImage
                  src={image}
                  alt={title ? `Preview for ${title}` : 'Attached memory image'}
                  className="max-h-48 w-full object-cover"
                />
                <div className="flex items-center justify-between border-t border-[#E4DED3] px-3.5 py-2">
                  <span className="text-xs text-[#625D55]">
                    {isHttpUrl(image) ? 'Linked image URL' : 'Saved locally'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setImage('');
                      setImageUrlDraft('');
                    }}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#9B4D3F] hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Remove image</span>
                  </button>
                </div>
              </div>
            ) : (
              <div className="mt-1.5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
                <input
                  ref={imageFileInputRef}
                  id="memory-image-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileSelect}
                  className="sr-only"
                />
                <label
                  htmlFor="memory-image-upload"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-[#E4DED3] bg-white px-3.5 py-2 text-xs font-medium text-[#24221E] transition-colors hover:border-[#C9C0B1] hover:bg-[#F3EFE6] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <ImagePlus
                    className="h-4 w-4 text-[#5A7160]"
                    aria-hidden="true"
                  />
                  <span>
                    {isProcessingImage ? 'Preparing...' : 'Upload Image'}
                  </span>
                </label>

                <input
                  id="memory-image-url"
                  type="url"
                  aria-label="Or paste an image URL"
                  value={imageUrlDraft}
                  onChange={(e) => handleImageUrlChange(e.target.value)}
                  placeholder="Or paste an image URL (https://...)"
                  className="w-full rounded-lg border border-[#E4DED3] bg-white px-3.5 py-2 text-sm text-[#24221E] placeholder:text-[#9D968A] focus:border-[#566F85] focus:outline-none focus:ring-2 focus:ring-[#566F85]/15"
                />
              </div>
            )}
          </div>

          {/* Optional Tags */}
          <div>
            <label
              htmlFor="memory-tags"
              className="block text-sm font-medium text-[#24221E]"
            >
              Tags{' '}
              <span className="font-normal text-[#8A8479]">
                (optional — press Enter or comma)
              </span>
            </label>
            <div className="mt-1.5 rounded-lg border border-[#E4DED3] bg-white px-3 py-2 focus-within:border-[#5A7160] focus-within:ring-2 focus-within:ring-[#5A7160]/15">
              {tags.length > 0 && (
                <div className="mb-2 flex flex-wrap gap-2">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1.5 rounded-md bg-[#F3EFE6] px-2.5 py-1 text-xs font-medium text-[#24221E]"
                    >
                      #{tag}
                      <button
                        type="button"
                        onClick={() => handleRemoveTag(tag)}
                        aria-label={`Remove tag ${tag}`}
                        className="text-[#625D55] hover:text-[#24221E] cursor-pointer"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <input
                id="memory-tags"
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={handleAddTagKeyDown}
                placeholder="design, books, calm..."
                className="w-full bg-transparent text-sm text-[#24221E] placeholder:text-[#9D968A] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#E4DED3] pt-5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#E4DED3] bg-white px-4 py-2 text-sm font-medium text-[#625D55] transition-colors hover:bg-[#F3EFE6] hover:text-[#24221E] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isProcessingImage}
              className="rounded-lg bg-[#5A7160] px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#4A5E50] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {editingMemory ? 'Save Changes' : 'Save Memory'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
