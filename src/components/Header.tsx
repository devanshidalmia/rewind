import { Plus } from 'lucide-react';
import { ViewTab } from '../types/memory';

interface HeaderProps {
  activeView: ViewTab;
  onNavigate: (view: ViewTab) => void;
  onOpenCapture: () => void;
}

const NAV_ITEMS: { id: ViewTab; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'collection', label: 'My Collection' },
  { id: 'rediscover', label: 'Rediscover' },
  { id: 'sources', label: 'Sources' },
];

export function Header({ activeView, onNavigate, onOpenCapture }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-[#E4DED3] bg-[#FAF7F2]/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="font-serif text-2xl font-medium tracking-tight text-[#24221E] transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5A7160] whitespace-nowrap shrink-0 cursor-pointer"
        >
          Rewind
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-1 text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#5A7160] ${
                  isActive
                    ? 'text-[#24221E]'
                    : 'text-[#625D55] hover:text-[#24221E]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 -bottom-[15px] h-[2px] bg-[#5A7160]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary CTA */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenCapture}
            className="inline-flex items-center gap-2 rounded-lg bg-[#5A7160] px-4 py-2 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#4A5E50] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5A7160] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Memory</span>
          </button>
        </div>
      </div>

      {/* Mobile navigation strip */}
      <nav
        aria-label="Mobile navigation"
        className="flex md:hidden items-center justify-around border-t border-[#E4DED3]/70 px-2"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative py-2.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer sm:text-sm ${
                isActive ? 'text-[#24221E]' : 'text-[#625D55]'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-[#5A7160]"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
