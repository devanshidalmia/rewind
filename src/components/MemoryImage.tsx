import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';

interface MemoryImageProps {
  src: string;
  alt: string;
  className?: string;
}

export function MemoryImage({ src, alt, className = '' }: MemoryImageProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  if (hasError) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-1.5 bg-[#F3EFE6] px-4 py-6 text-center text-xs text-[#8A8479] ${className}`}
      >
        <ImageOff className="h-5 w-5 text-[#8A8479]" aria-hidden="true" />
        <span>Image unavailable</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}
