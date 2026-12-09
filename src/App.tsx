import { useEffect } from 'react';
import { SiteFooter } from '@/components/navigation/SiteFooter';
import { TopBar } from '@/components/navigation/TopBar';
import { AccountStatusModal } from '@/components/overlays/AccountStatusModal';
import { GlobalSearchModal } from '@/components/overlays/GlobalSearchModal';
import { HelpAboutModal } from '@/components/overlays/HelpAboutModal';
import { SettingsModal } from '@/components/overlays/SettingsModal';
import { ErrorBoundary } from '@/components/ui/ErrorBoundary';
import { PaleontologyLabView } from '@/features/laboratory/PaleontologyLabView';
import { MuseumExhibitionView } from '@/features/museum/MuseumExhibitionView';
import { SpeciesExplorerView } from '@/features/species/SpeciesExplorerView';
import { TimelineGeographyView } from '@/features/timeline/TimelineGeographyView';
import { WorldExplorerView } from '@/features/world/WorldExplorerView';
import { useExplorerStore } from '@/stores/useExplorerStore';

export default function App() {
  const activeSection = useExplorerStore((s) => s.activeSection);
  const reducedMotion = useExplorerStore((s) => s.preferences.reducedMotion);
  const initialize = useExplorerStore((s) => s.initialize);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = reducedMotion ? 'true' : 'false';
  }, [reducedMotion]);

  return (
    <div className="flex min-h-screen flex-col bg-[#0F1114] text-[#E8E4DC]">
      <TopBar />

      <main className="flex-1">
        <ErrorBoundary key={activeSection}>
          {activeSection === 'world' && <WorldExplorerView />}
          {activeSection === 'museum' && <MuseumExhibitionView />}
          {activeSection === 'timeline' && <TimelineGeographyView />}
          {activeSection === 'species' && <SpeciesExplorerView />}
          {activeSection === 'laboratory' && <PaleontologyLabView />}
        </ErrorBoundary>
      </main>

      <SiteFooter />

      {/* Overlays & Global Modals */}
      <GlobalSearchModal />
      <SettingsModal />
      <HelpAboutModal />
      <AccountStatusModal />
    </div>
  );
}
