import { Search } from 'lucide-react';
import { useExplorerStore } from '@/stores/useExplorerStore';
import type { AppSection } from '@/types/services';

const NAV_ITEMS: Array<{ id: AppSection; label: string }> = [
  { id: 'world', label: 'World' },
  { id: 'museum', label: 'Museum' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'species', label: 'Species' },
  { id: 'laboratory', label: 'Laboratory' },
];

export function TopBar() {
  const activeSection = useExplorerStore((s) => s.activeSection);
  const setSection = useExplorerStore((s) => s.setSection);
  const setSearchOpen = useExplorerStore((s) => s.setSearchOpen);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E8E4DC]/12 bg-[#0F1114]">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-8 px-4 sm:px-6">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => setSection('world')}
          className="font-display shrink-0 whitespace-nowrap text-xl font-semibold tracking-tight text-[#E8E4DC] transition-colors hover:text-[#C89B54] focus-visible:outline-2 focus-visible:outline-[#C89B54] sm:text-2xl"
        >
          Prehistoric World
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Primary sections"
          className="hidden items-center gap-6 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`shrink-0 whitespace-nowrap border-b-2 py-1 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#C89B54] ${
                  isActive
                    ? 'border-[#C89B54] text-[#E8E4DC]'
                    : 'border-transparent text-[#A39E93] hover:text-[#E8E4DC]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-md border border-[#C89B54]/45 bg-[#C89B54]/14 px-4 py-2 text-xs font-medium text-[#E8E4DC] transition-colors hover:bg-[#C89B54]/24 focus-visible:outline-2 focus-visible:outline-[#C89B54]"
          >
            <Search className="h-3.5 w-3.5 text-[#C89B54]" aria-hidden="true" />
            <span>Search</span>
          </button>
        </div>
      </div>

      {/* Mobile compact single-row sub-navigation */}
      <nav
        aria-label="Mobile sections"
        className="flex items-center justify-between gap-1 overflow-x-auto border-t border-[#E8E4DC]/8 px-3 py-1.5 md:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[36px] shrink-0 whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                isActive
                  ? 'bg-[#1E2229] text-[#C89B54]'
                  : 'text-[#A39E93] hover:text-[#E8E4DC]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
