import { create } from 'zustand';
import { contentRepository } from '@/services/repositories/contentRepository';
import {
  getDefaultCollection,
  getDefaultPreferences,
  userRepository,
} from '@/services/repositories/userRepository';
import { soundscapeEngine } from '@/services/audio/soundscapeEngine';
import type { EnvironmentBiomeId } from '@/types/environments';
import type { PeriodId } from '@/types/geology';
import type { AppSection, UserCollectionState, UserPreferences } from '@/types/services';

interface ExplorerState {
  activeSection: AppSection;
  selectedPeriodId: PeriodId;
  activeBiomeId: EnvironmentBiomeId;
  selectedSpeciesId: string;
  selectedFossilId: string;
  comparisonSpeciesIds: string[];
  activeMuseumWingId: string;
  activeLabTab: 'excavation' | 'archive' | 'strata' | 'notebook';
  preferences: UserPreferences;
  collection: UserCollectionState;
  isSearchOpen: boolean;
  isSettingsOpen: boolean;
  isHelpOpen: boolean;
  isAccountOpen: boolean;
  webglError: string | null;

  initialize: () => Promise<void>;
  setSection: (section: AppSection) => void;
  selectPeriod: (periodId: PeriodId, syncEnvironment?: boolean) => void;
  selectBiome: (biomeId: EnvironmentBiomeId) => void;
  selectSpecies: (speciesId: string, navigateToViewer?: boolean) => void;
  selectFossil: (fossilId: string, navigateToLab?: boolean) => void;
  selectMuseumWing: (wingId: string) => void;
  setLabTab: (tab: 'excavation' | 'archive' | 'strata' | 'notebook') => void;
  toggleCompareSpecies: (speciesId: string) => void;
  toggleSaveSpecies: (speciesId: string) => void;
  toggleSaveFossil: (fossilId: string) => void;
  markExcavationComplete: (siteId: string) => void;
  updatePreferences: (patch: Partial<UserPreferences>) => void;
  resetLocalData: () => Promise<void>;
  setSearchOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  setHelpOpen: (open: boolean) => void;
  setAccountOpen: (open: boolean) => void;
  setWebglError: (err: string | null) => void;
}

export const useExplorerStore = create<ExplorerState>((set, get) => ({
  activeSection: 'world',
  selectedPeriodId: 'jurassic',
  activeBiomeId: 'jurassic-forest',
  selectedSpeciesId: 'tyrannosaurus-rex',
  selectedFossilId: 'fossil-trex-tooth',
  comparisonSpeciesIds: ['tyrannosaurus-rex', 'allosaurus-fragilis'],
  activeMuseumWingId: 'wing-age-of-dinosaurs',
  activeLabTab: 'excavation',
  preferences: getDefaultPreferences(),
  collection: getDefaultCollection(),
  isSearchOpen: false,
  isSettingsOpen: false,
  isHelpOpen: false,
  isAccountOpen: false,
  webglError: null,

  initialize: async () => {
    const prefs = userRepository.loadPreferences();
    const collection = await userRepository.loadCollection();
    soundscapeEngine.setVolume(prefs.audioVolume);
    set({ preferences: prefs, collection });
  },

  setSection: (section) => {
    const { preferences, activeBiomeId } = get();
    if (preferences.audioEnabled) {
      soundscapeEngine.startAmbience(section === 'museum' ? 'museum' : activeBiomeId);
      soundscapeEngine.playInteractionTone('select');
    }
    set({ activeSection: section });
  },

  selectPeriod: (periodId, syncEnvironment = true) => {
    const period = contentRepository.getPeriodById(periodId);
    const { collection, preferences } = get();
    const nextRecent = [
      { kind: 'period' as const, id: periodId, viewedAt: new Date().toISOString() },
      ...collection.recentlyViewedIds.filter((r) => !(r.kind === 'period' && r.id === periodId)),
    ].slice(0, 15);
    const nextCollection = { ...collection, recentlyViewedIds: nextRecent };
    void userRepository.saveCollection(nextCollection);

    const nextBiome =
      syncEnvironment && period
        ? (period.linkedEnvironmentId as EnvironmentBiomeId)
        : get().activeBiomeId;

    if (preferences.audioEnabled && syncEnvironment) {
      soundscapeEngine.startAmbience(nextBiome);
    }

    set({
      selectedPeriodId: periodId,
      activeBiomeId: nextBiome,
      collection: nextCollection,
    });
  },

  selectBiome: (biomeId) => {
    const env = contentRepository.getEnvironmentById(biomeId);
    const { preferences } = get();
    if (preferences.audioEnabled) {
      soundscapeEngine.startAmbience(biomeId);
      soundscapeEngine.playInteractionTone('select');
    }
    set({
      activeBiomeId: biomeId,
      selectedPeriodId: env.periodId,
    });
  },

  selectSpecies: (speciesId, navigateToViewer = false) => {
    const { collection, preferences, activeSection } = get();
    const nextRecent = [
      { kind: 'species' as const, id: speciesId, viewedAt: new Date().toISOString() },
      ...collection.recentlyViewedIds.filter((r) => !(r.kind === 'species' && r.id === speciesId)),
    ].slice(0, 15);
    const nextCollection = { ...collection, recentlyViewedIds: nextRecent };
    void userRepository.saveCollection(nextCollection);
    if (preferences.audioEnabled) {
      soundscapeEngine.playInteractionTone('select');
    }
    set({
      selectedSpeciesId: speciesId,
      collection: nextCollection,
      activeSection: navigateToViewer ? 'species' : activeSection,
    });
  },

  selectFossil: (fossilId, navigateToLab = false) => {
    const { collection, preferences, activeSection } = get();
    const nextRecent = [
      { kind: 'fossil' as const, id: fossilId, viewedAt: new Date().toISOString() },
      ...collection.recentlyViewedIds.filter((r) => !(r.kind === 'fossil' && r.id === fossilId)),
    ].slice(0, 15);
    const nextCollection = { ...collection, recentlyViewedIds: nextRecent };
    void userRepository.saveCollection(nextCollection);
    if (preferences.audioEnabled) {
      soundscapeEngine.playInteractionTone('select');
    }
    set({
      selectedFossilId: fossilId,
      collection: nextCollection,
      activeSection: navigateToLab ? 'laboratory' : activeSection,
      activeLabTab: navigateToLab ? 'archive' : get().activeLabTab,
    });
  },

  selectMuseumWing: (wingId) => {
    const { collection } = get();
    const discovered = collection.discoveredMuseumWingIds.includes(wingId)
      ? collection.discoveredMuseumWingIds
      : [...collection.discoveredMuseumWingIds, wingId];
    const nextCollection = { ...collection, discoveredMuseumWingIds: discovered };
    void userRepository.saveCollection(nextCollection);
    set({ activeMuseumWingId: wingId, collection: nextCollection });
  },

  setLabTab: (tab) => set({ activeLabTab: tab }),

  toggleCompareSpecies: (speciesId) => {
    const current = get().comparisonSpeciesIds;
    if (current.includes(speciesId)) {
      if (current.length <= 1) return;
      set({ comparisonSpeciesIds: current.filter((id) => id !== speciesId) });
      return;
    }
    const next = [...current, speciesId].slice(-3); // Compare up to 3 species side-by-side
    set({ comparisonSpeciesIds: next });
  },

  toggleSaveSpecies: (speciesId) => {
    const { collection, preferences } = get();
    const exists = collection.savedSpeciesIds.includes(speciesId);
    const savedSpeciesIds = exists
      ? collection.savedSpeciesIds.filter((id) => id !== speciesId)
      : [...collection.savedSpeciesIds, speciesId];
    const nextCollection = { ...collection, savedSpeciesIds };
    void userRepository.saveCollection(nextCollection);
    if (!exists && preferences.audioEnabled) {
      soundscapeEngine.playInteractionTone('discover');
    }
    set({ collection: nextCollection });
  },

  toggleSaveFossil: (fossilId) => {
    const { collection, preferences } = get();
    const exists = collection.savedFossilIds.includes(fossilId);
    const savedFossilIds = exists
      ? collection.savedFossilIds.filter((id) => id !== fossilId)
      : [...collection.savedFossilIds, fossilId];
    const nextCollection = { ...collection, savedFossilIds };
    void userRepository.saveCollection(nextCollection);
    if (!exists && preferences.audioEnabled) {
      soundscapeEngine.playInteractionTone('discover');
    }
    set({ collection: nextCollection });
  },

  markExcavationComplete: (siteId) => {
    const { collection, preferences } = get();
    if (collection.completedExcavationSiteIds.includes(siteId)) return;
    const nextCollection = {
      ...collection,
      completedExcavationSiteIds: [...collection.completedExcavationSiteIds, siteId],
    };
    void userRepository.saveCollection(nextCollection);
    if (preferences.audioEnabled) {
      soundscapeEngine.playInteractionTone('discover');
    }
    set({ collection: nextCollection });
  },

  updatePreferences: (patch) => {
    const { preferences, activeBiomeId, activeSection } = get();
    const next = { ...preferences, ...patch };
    userRepository.savePreferences(next);
    if (patch.audioVolume !== undefined) {
      soundscapeEngine.setVolume(next.audioVolume);
    }
    if (patch.audioEnabled !== undefined) {
      soundscapeEngine.setEnabled(
        next.audioEnabled,
        activeSection === 'museum' ? 'museum' : activeBiomeId,
      );
    }
    set({ preferences: next });
  },

  resetLocalData: async () => {
    await userRepository.clearAllLocalData();
    const prefs = getDefaultPreferences();
    const collection = getDefaultCollection();
    soundscapeEngine.setEnabled(false);
    set({ preferences: prefs, collection });
  },

  setSearchOpen: (open) => set({ isSearchOpen: open }),
  setSettingsOpen: (open) => set({ isSettingsOpen: open }),
  setHelpOpen: (open) => set({ isHelpOpen: open }),
  setAccountOpen: (open) => set({ isAccountOpen: open }),
  setWebglError: (err) => set({ webglError: err }),
}));
