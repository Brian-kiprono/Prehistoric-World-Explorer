import { beforeEach, describe, expect, it } from 'vitest';
import {
  getDefaultCollection,
  getDefaultPreferences,
  userRepository,
} from '@/services/repositories/userRepository';

describe('userRepository local persistence', () => {
  beforeEach(async () => {
    window.localStorage.clear();
    await userRepository.clearAllLocalData();
  });

  it('loads default preferences and persists validated updates', () => {
    const initial = userRepository.loadPreferences();
    expect(initial.quality).toBe('balanced');
    expect(initial.audioEnabled).toBe(false);

    userRepository.savePreferences({
      ...initial,
      quality: 'high',
      non3dMode: true,
      audioVolume: 0.75,
    });

    const reloaded = userRepository.loadPreferences();
    expect(reloaded.quality).toBe('high');
    expect(reloaded.non3dMode).toBe(true);
    expect(reloaded.audioVolume).toBe(0.75);
  });

  it('safely falls back to defaults when localStorage contains malformed JSON', () => {
    window.localStorage.setItem('pwe_user_preferences_v1', '{not-valid-json');
    const prefs = userRepository.loadPreferences();
    expect(prefs).toEqual(getDefaultPreferences());
  });

  it('persists and clears local specimen collection state cleanly', async () => {
    const sample = {
      ...getDefaultCollection(),
      savedSpeciesIds: ['tyrannosaurus-rex'],
      savedFossilIds: ['fossil-trex-tooth'],
      completedExcavationSiteIds: ['site-hell-creek'],
    };
    await userRepository.saveCollection(sample);
    const loaded = await userRepository.loadCollection();
    expect(loaded.savedSpeciesIds).toEqual(['tyrannosaurus-rex']);
    expect(loaded.completedExcavationSiteIds).toEqual(['site-hell-creek']);

    await userRepository.clearAllLocalData();
    const afterClear = await userRepository.loadCollection();
    expect(afterClear.savedSpeciesIds).toEqual([]);
  });
});
