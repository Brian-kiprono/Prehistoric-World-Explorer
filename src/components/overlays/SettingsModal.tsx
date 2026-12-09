import { useEffect, useState } from 'react';
import { Volume2, VolumeX, X } from 'lucide-react';
import { QUALITY_PRESETS } from '@/app/config/appConfig';
import { useExplorerStore } from '@/stores/useExplorerStore';
import type { QualityPreset } from '@/types/services';

export function SettingsModal() {
  const isOpen = useExplorerStore((s) => s.isSettingsOpen);
  const setSettingsOpen = useExplorerStore((s) => s.setSettingsOpen);
  const preferences = useExplorerStore((s) => s.preferences);
  const updatePreferences = useExplorerStore((s) => s.updatePreferences);
  const resetLocalData = useExplorerStore((s) => s.resetLocalData);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSettingsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, setSettingsOpen]);

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Application Settings"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
    >
      <div className="w-full max-w-lg rounded-lg border border-[#E8E4DC]/16 bg-[#16191E] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#E8E4DC]/12 pb-3">
          <h2 className="font-display text-2xl font-semibold text-[#E8E4DC]">
            Display, Audio & Accessibility
          </h2>
          <button
            type="button"
            aria-label="Close settings"
            onClick={() => setSettingsOpen(false)}
            className="rounded p-1.5 text-[#A39E93] hover:bg-[#1E2229] hover:text-[#E8E4DC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 space-y-5 text-sm">
          {/* Rendering Quality */}
          <div>
            <div className="text-xs font-semibold tracking-wider text-[#A39E93]">
              3D Rendering Quality
            </div>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {(['high', 'balanced', 'low'] as QualityPreset[]).map((q) => {
                const active = preferences.quality === q;
                return (
                  <button
                    key={q}
                    type="button"
                    onClick={() => updatePreferences({ quality: q })}
                    className={`rounded-md border px-3 py-2 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[#C89B54] bg-[#C89B54]/18 text-[#E8E4DC]'
                        : 'border-[#E8E4DC]/12 bg-[#1E2229] text-[#A39E93] hover:text-[#E8E4DC]'
                    }`}
                  >
                    {QUALITY_PRESETS[q].label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Ambient Soundscape */}
          <div className="border-t border-[#E8E4DC]/10 pt-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium text-[#E8E4DC]">Environmental Soundscape</div>
                <p className="text-xs text-[#A39E93]">
                  Procedural Web Audio wind, ocean current, and museum ambience. No speculative
                  dinosaur vocalizations are claimed as verified recordings.
                </p>
              </div>
              <button
                type="button"
                onClick={() => updatePreferences({ audioEnabled: !preferences.audioEnabled })}
                className={`ml-4 inline-flex shrink-0 items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium ${
                  preferences.audioEnabled
                    ? 'border-[#3D6B59] bg-[#3D6B59]/25 text-[#E8E4DC]'
                    : 'border-[#E8E4DC]/15 bg-[#1E2229] text-[#A39E93]'
                }`}
              >
                {preferences.audioEnabled ? (
                  <>
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" /> Enabled
                  </>
                ) : (
                  <>
                    <VolumeX className="h-3.5 w-3.5" aria-hidden="true" /> Muted
                  </>
                )}
              </button>
            </div>
            <label className="mt-3 flex items-center gap-3 text-xs text-[#A39E93]">
              <span>Volume</span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={preferences.audioVolume}
                onChange={(e) => updatePreferences({ audioVolume: Number(e.target.value) })}
                className="w-full accent-[#C89B54]"
              />
              <span className="font-mono-tabular w-9 text-right text-[#E8E4DC]">
                {Math.round(preferences.audioVolume * 100)}%
              </span>
            </label>
          </div>

          {/* Accessibility Toggles */}
          <div className="space-y-3 border-t border-[#E8E4DC]/10 pt-4">
            <label className="flex cursor-pointer items-center justify-between gap-4">
              <div>
                <div className="font-medium text-[#E8E4DC]">Accessible Non-3D Mode</div>
                <div className="text-xs text-[#A39E93]">
                  Replaces 3D canvases with high-legibility illustrated scientific views.
                </div>
              </div>
              <input
                type="checkbox"
                checked={preferences.non3dMode}
                onChange={(e) => updatePreferences({ non3dMode: e.target.checked })}
                className="h-4 w-4 accent-[#C89B54]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4">
              <div>
                <div className="font-medium text-[#E8E4DC]">Reduced Motion</div>
                <div className="text-xs text-[#A39E93]">
                  Minimizes camera transitions and continuous 3D creature animation.
                </div>
              </div>
              <input
                type="checkbox"
                checked={preferences.reducedMotion}
                onChange={(e) => updatePreferences({ reducedMotion: e.target.checked })}
                className="h-4 w-4 accent-[#C89B54]"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4">
              <div>
                <div className="font-medium text-[#E8E4DC]">Show Scientific Uncertainty Notes</div>
                <div className="text-xs text-[#A39E93]">
                  Displays explicit distinctions between fossil evidence and reconstruction choices.
                </div>
              </div>
              <input
                type="checkbox"
                checked={preferences.showScientificUncertaintyNotes}
                onChange={(e) =>
                  updatePreferences({ showScientificUncertaintyNotes: e.target.checked })
                }
                className="h-4 w-4 accent-[#C89B54]"
              />
            </label>
          </div>

          {/* Clear Local Data */}
          <div className="border-t border-[#E8E4DC]/10 pt-4">
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="text-xs text-[#A39E93] underline underline-offset-4 hover:text-[#E8E4DC]"
              >
                Clear saved specimens, excavation progress, and local preferences
              </button>
            ) : (
              <div className="flex items-center justify-between gap-3 rounded-md border border-[#A65336]/45 bg-[#A65336]/15 p-3">
                <span className="text-xs text-[#E8E4DC]">
                  Reset all locally stored collection data?
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="rounded px-2.5 py-1 text-xs text-[#A39E93] hover:text-[#E8E4DC]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await resetLocalData();
                      setConfirmReset(false);
                    }}
                    className="rounded bg-[#A65336] px-2.5 py-1 text-xs font-medium text-white hover:bg-[#8E432A]"
                  >
                    Confirm Reset
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
