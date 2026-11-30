interface PensieveMotifProps {
  size?: 'sm' | 'md';
  tone?: 'light' | 'dark';
}

/**
 * Restrained architectural concentric motif evoking memory resurfacing.
 * Uses delicate 1px concentric rings and subtle ripple animation.
 */
export function PensieveMotif({
  size = 'md',
  tone = 'light',
}: PensieveMotifProps) {
  const dimensions = size === 'sm' ? 'h-9 w-9' : 'h-12 w-12';
  const strokePrimary =
    tone === 'light' ? 'stroke-[#C7D0D9]' : 'stroke-[#1B2735]';
  const strokeSecondary =
    tone === 'light' ? 'stroke-[#919EAD]' : 'stroke-[#637689]';

  return (
    <div
      aria-hidden="true"
      className={`relative inline-flex shrink-0 items-center justify-center ${dimensions}`}
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        className="h-full w-full"
      >
        <circle
          cx="32"
          cy="32"
          r="28"
          strokeWidth="1"
          className={`${strokeSecondary} opacity-35`}
        />
        <circle
          cx="32"
          cy="32"
          r="21"
          strokeWidth="1"
          strokeDasharray="6 4"
          className={`${strokePrimary} opacity-65 animate-pensieve-drift origin-center`}
        />
        <circle
          cx="32"
          cy="32"
          r="13.5"
          strokeWidth="1.15"
          className={`${strokePrimary} animate-pensieve-ripple origin-center`}
        />
        <circle
          cx="32"
          cy="32"
          r="3.2"
          className={
            tone === 'light'
              ? 'fill-[#C7D0D9] opacity-85'
              : 'fill-[#566F85] opacity-80'
          }
        />
      </svg>
    </div>
  );
}
