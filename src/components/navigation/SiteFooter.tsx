import { useExplorerStore } from '@/stores/useExplorerStore';
import { contentRepository } from '@/services/repositories/contentRepository';

export function SiteFooter() {
  const selectedPeriodId = useExplorerStore((s) => s.selectedPeriodId);
  const setSettingsOpen = useExplorerStore((s) => s.setSettingsOpen);
  const setHelpOpen = useExplorerStore((s) => s.setHelpOpen);
  const setAccountOpen = useExplorerStore((s) => s.setAccountOpen);
  const period = contentRepository.getPeriodById(selectedPeriodId);

  return (
    <footer className="border-t border-[#E8E4DC]/10 bg-[#0F1114] px-4 py-6 text-xs text-[#A39E93] sm:px-6">
      <div className="mx-auto flex max-w-[1440px] flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-medium text-[#E8E4DC]">Prehistoric World Explorer</span>
          <span aria-hidden="true">·</span>
          <span>
            Active Period: <strong className="font-medium text-[#C89B54]">{period?.name ?? 'Jurassic'}</strong>
          </span>
          <span aria-hidden="true">·</span>
          <span>Local Offline-First Scientific Edition</span>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="whitespace-nowrap text-[#A39E93] transition-colors hover:text-[#E8E4DC] focus-visible:outline-2 focus-visible:outline-[#C89B54]"
          >
            Settings & Audio
          </button>
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="whitespace-nowrap text-[#A39E93] transition-colors hover:text-[#E8E4DC] focus-visible:outline-2 focus-visible:outline-[#C89B54]"
          >
            Guide & Sources
          </button>
          <button
            type="button"
            onClick={() => setAccountOpen(true)}
            className="whitespace-nowrap text-[#A39E93] transition-colors hover:text-[#E8E4DC] focus-visible:outline-2 focus-visible:outline-[#C89B54]"
          >
            Local Storage & Sync
          </button>
        </div>
      </div>
    </footer>
  );
}
