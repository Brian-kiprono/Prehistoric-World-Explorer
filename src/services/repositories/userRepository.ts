import { z } from 'zod';
import { appConfig } from '@/app/config/appConfig';
import { idbDelete, idbGet, idbSet } from '@/services/storage/indexedDbClient';
import type { UserCollectionState, UserPreferences } from '@/types/services';

const PREFS_STORAGE_KEY = 'pwe_user_preferences_v1';
const COLLECTION_IDB_KEY = 'user_collection_state';
const CURRENT_SCHEMA_VERSION = 1;

const UserPreferencesSchema = z.object({
  quality: z.enum(['high', 'balanced', 'low']),
  audioEnabled: z.boolean(),
  audioVolume: z.number().min(0).max(1),
  reducedMotion: z.boolean(),
  non3dMode: z.boolean(),
  showScientificUncertaintyNotes: z.boolean(),
});

const UserCollectionSchema = z.object({
  schemaVersion: z.number(),
  savedSpeciesIds: z.array(z.string()),
  savedFossilIds: z.array(z.string()),
  recentlyViewedIds: z.array(
    z.object({
      kind: z.enum(['species', 'fossil', 'period']),
      id: z.string(),
      viewedAt: z.string(),
    }),
  ),
  completedExcavationSiteIds: z.array(z.string()),
  discoveredMuseumWingIds: z.array(z.string()),
});

export function getDefaultPreferences(): UserPreferences {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  return {
    quality: appConfig.defaultQuality,
    audioEnabled: false,
    audioVolume: 0.35,
    reducedMotion: prefersReducedMotion,
    non3dMode: false,
    showScientificUncertaintyNotes: true,
  };
}

export function getDefaultCollection(): UserCollectionState {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    savedSpeciesIds: [],
    savedFossilIds: [],
    recentlyViewedIds: [],
    completedExcavationSiteIds: [],
    discoveredMuseumWingIds: [],
  };
}

export const userRepository = {
  loadPreferences(): UserPreferences {
    const fallback = getDefaultPreferences();
    if (typeof window === 'undefined') return fallback;
    try {
      const raw = window.localStorage.getItem(PREFS_STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = UserPreferencesSchema.safeParse(JSON.parse(raw));
      return parsed.success ? parsed.data : fallback;
    } catch {
      return fallback;
    }
  },

  savePreferences(prefs: UserPreferences): void {
    if (typeof window === 'undefined') return;
    try {
      const validated = UserPreferencesSchema.parse(prefs);
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(validated));
    } catch {
      // Ignore storage quota or serialization errors safely
    }
  },

  async loadCollection(): Promise<UserCollectionState> {
    const fallback = getDefaultCollection();
    const stored = await idbGet<unknown>(COLLECTION_IDB_KEY);
    if (!stored) return fallback;
    const parsed = UserCollectionSchema.safeParse(stored);
    if (parsed.success) {
      return parsed.data;
    }
    return fallback;
  },

  async saveCollection(collection: UserCollectionState): Promise<void> {
    const parsed = UserCollectionSchema.safeParse(collection);
    if (!parsed.success) return;
    await idbSet(COLLECTION_IDB_KEY, parsed.data);
  },

  async clearAllLocalData(): Promise<void> {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(PREFS_STORAGE_KEY);
      } catch {
        // Ignore
      }
    }
    await idbDelete(COLLECTION_IDB_KEY);
  },
};
