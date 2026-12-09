import { useEffect, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Footprints,
  Info,
  RotateCcw,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { PREHISTORIC_ENVIRONMENTS } from '@/data/environments/environmentDatabase';
import { mountWorldOrMuseumStage, type NavigationMode, type StageController } from '@/scene/core/worldStageController';
import { contentRepository } from '@/services/repositories/contentRepository';
import { useExplorerStore } from '@/stores/useExplorerStore';
import type { EnvironmentBiomeId } from '@/types/environments';

export function WorldExplorerView() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<StageController | null>(null);

  const activeBiomeId = useExplorerStore((s) => s.activeBiomeId);
  const preferences = useExplorerStore((s) => s.preferences);
  const webglError = useExplorerStore((s) => s.webglError);
  const selectBiome = useExplorerStore((s) => s.selectBiome);
  const selectSpecies = useExplorerStore((s) => s.selectSpecies);
  const setSection = useExplorerStore((s) => s.setSection);
  const updatePreferences = useExplorerStore((s) => s.updatePreferences);
  const setWebglError = useExplorerStore((s) => s.setWebglError);

  const [navMode, setNavMode] = useState<NavigationMode>('orbit');
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showFieldNotes, setShowFieldNotes] = useState(false);
  const [nearbyPrompt, setNearbyPrompt] = useState<string | null>(null);

  const currentEnv = contentRepository.getEnvironmentById(activeBiomeId);
  const nativeSpecies = currentEnv.nativeSpeciesIds
    .map((id) => contentRepository.getSpeciesById(id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
      if (e.key === 'Escape') {
        setShowFieldNotes(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (preferences.non3dMode || webglError || !mountRef.current) return;

    const controller = mountWorldOrMuseumStage({
      container: mountRef.current,
      mode: 'world',
      environment: currentEnv,
      quality: preferences.quality,
      reducedMotion: preferences.reducedMotion,
      onSelectSpecies: (speciesId) => selectSpecies(speciesId, true),
      onNearbyPrompt: (label) => setNearbyPrompt(label),
      onWebGLError: (msg) => setWebglError(msg),
    });
    controller.setNavigationMode(navMode);
    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, [
    currentEnv,
    preferences.quality,
    preferences.reducedMotion,
    preferences.non3dMode,
    webglError,
    selectSpecies,
    setWebglError,
  ]);

  const handleNavChange = (mode: NavigationMode) => {
    setNavMode(mode);
    controllerRef.current?.setNavigationMode(mode);
  };

  const handleJoystickMove = (dx: number, dz: number) => {
    controllerRef.current?.setMobileInput(dx, dz);
  };

  // Accessible Non-3D Mode or WebGL Fallback
  if (preferences.non3dMode || webglError) {
    return (
      <section className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6">
        <div className="rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E8E4DC]/10 pb-4">
            <div>
              <div className="text-xs text-[#C89B54]">
                {webglError ? '3D Fallback Mode' : 'Accessible Non-3D Ecosystem View'} ·{' '}
                {currentEnv.ageLabel}
              </div>
              <h1 className="font-display mt-1 text-3xl font-semibold text-[#E8E4DC]">
                {currentEnv.name}
              </h1>
            </div>
            {webglError && (
              <button
                type="button"
                onClick={() => setWebglError(null)}
                className="rounded-md border border-[#E8E4DC]/15 px-3 py-1.5 text-xs text-[#E8E4DC] hover:bg-[#1E2229]"
              >
                Retry 3D Canvas
              </button>
            )}
          </div>

          {webglError && (
            <p className="mt-3 text-xs text-[#C98E6B]">{webglError}</p>
          )}

          <div className="mt-4 flex flex-wrap gap-2">
            {PREHISTORIC_ENVIRONMENTS.map((env) => (
              <button
                key={env.id}
                type="button"
                onClick={() => selectBiome(env.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                  env.id === activeBiomeId
                    ? 'bg-[#C89B54] text-[#0F1114]'
                    : 'bg-[#1E2229] text-[#A39E93] hover:text-[#E8E4DC]'
                }`}
              >
                {env.name}
              </button>
            ))}
          </div>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <div className="space-y-3 text-sm leading-relaxed text-[#A39E93]">
              <p className="text-[#E8E4DC]">{currentEnv.description}</p>
              <p>
                <strong className="text-[#E8E4DC]">Geological Setting:</strong>{' '}
                {currentEnv.geologicalSetting}
              </p>
              <p>
                <strong className="text-[#E8E4DC]">Flora:</strong> {currentEnv.floraSummary}
              </p>
              <p>
                <strong className="text-[#E8E4DC]">Ecology:</strong>{' '}
                {currentEnv.ecologicalRelationships}
              </p>
            </div>
            <div>
              <h2 className="text-xs font-semibold tracking-wider text-[#A39E93]">
                Native Fauna ({nativeSpecies.length})
              </h2>
              <div className="mt-3 space-y-2">
                {nativeSpecies.map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => selectSpecies(sp.id, true)}
                    className="flex w-full items-center justify-between rounded-md border border-[#E8E4DC]/10 bg-[#1E2229] px-4 py-3 text-left hover:border-[#C89B54]/45"
                  >
                    <div>
                      <div className="font-display text-lg font-medium text-[#E8E4DC]">
                        {sp.commonName}
                      </div>
                      <div className="text-xs text-[#A39E93]">
                        <em>{sp.scientificName}</em> · {sp.diet}
                      </div>
                    </div>
                    <span className="text-xs text-[#C89B54]">Inspect</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="3D Prehistoric Ecosystem Explorer"
      className="relative h-[calc(100vh-4rem)] min-h-[540px] w-full overflow-hidden bg-[#0F1114]"
    >
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="h-full w-full" />

      {/* Minimal Top-Left Environment Readout (Zero Side-Panel Clutter) */}
      <div className="pointer-events-none absolute top-4 left-4 z-10 max-w-md rounded-md border border-[#E8E4DC]/12 bg-[#0F1114]/85 px-4 py-3">
        <div className="text-xs text-[#C89B54]">{currentEnv.ageLabel}</div>
        <h1 className="font-display mt-0.5 text-2xl font-semibold text-[#E8E4DC]">
          {currentEnv.name}
        </h1>
        <p className="mt-1 text-xs text-[#A39E93]">
          {currentEnv.subtitle} · Click any creature to inspect
        </p>
      </div>

      {/* Top-Right Quick Actions */}
      <div className="absolute top-4 right-4 z-10 flex items-center gap-2">
        <button
          type="button"
          onClick={() => setShowFieldNotes((prev) => !prev)}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#E8E4DC]/15 bg-[#0F1114]/90 px-3 py-2 text-xs font-medium text-[#E8E4DC] transition-colors hover:border-[#C89B54]/50"
        >
          <Info className="h-3.5 w-3.5 text-[#C89B54]" aria-hidden="true" />
          <span>Ecosystem Notes</span>
        </button>
        <button
          type="button"
          onClick={() => setSection('museum')}
          className="hidden rounded-md border border-[#E8E4DC]/15 bg-[#0F1114]/90 px-3 py-2 text-xs font-medium text-[#E8E4DC] transition-colors hover:border-[#C89B54]/50 sm:inline-flex"
        >
          Enter Museum Hall
        </button>
      </div>

      {/* Proximity Prompt */}
      {nearbyPrompt && (
        <div className="absolute top-24 left-1/2 z-10 -translate-x-1/2">
          <button
            type="button"
            onClick={() => controllerRef.current?.triggerNearbyInteract()}
            className="rounded-md border border-[#C89B54]/50 bg-[#0F1114]/90 px-4 py-2 text-xs font-medium text-[#E8E4DC]"
          >
            {nearbyPrompt}
          </button>
        </div>
      )}

      {/* Collapsible Field Notes Drawer */}
      {showFieldNotes && (
        <aside
          aria-label="Ecosystem Field Notes"
          className="absolute top-16 right-4 z-20 max-h-[65vh] w-[calc(100vw-2rem)] max-w-sm overflow-y-auto rounded-lg border border-[#E8E4DC]/15 bg-[#16191E]/95 p-5 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-2 border-b border-[#E8E4DC]/10 pb-3">
            <div>
              <div className="text-xs text-[#C89B54]">Ecosystem Field Guide</div>
              <h2 className="font-display text-xl font-semibold text-[#E8E4DC]">
                {currentEnv.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowFieldNotes(false)}
              className="text-xs text-[#A39E93] hover:text-[#E8E4DC]"
            >
              Close
            </button>
          </div>
          <div className="mt-3 space-y-3 text-xs leading-relaxed text-[#A39E93]">
            <p className="text-[#E8E4DC]">{currentEnv.description}</p>
            <p>
              <strong className="text-[#E8E4DC]">Climate:</strong> {currentEnv.climateNotes}
            </p>
            <p>
              <strong className="text-[#E8E4DC]">Flora:</strong> {currentEnv.floraSummary}
            </p>
            <p>
              <strong className="text-[#E8E4DC]">Ecological Web:</strong>{' '}
              {currentEnv.ecologicalRelationships}
            </p>
            <div className="border-t border-[#E8E4DC]/10 pt-3">
              <div className="mb-2 font-semibold text-[#E8E4DC]">Inhabitants in Scene</div>
              <div className="flex flex-col gap-1.5">
                {nativeSpecies.map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => selectSpecies(sp.id, true)}
                    className="flex items-center justify-between rounded border border-[#E8E4DC]/10 bg-[#1E2229] px-3 py-2 text-left hover:border-[#C89B54]/45"
                  >
                    <span className="font-medium text-[#E8E4DC]">{sp.commonName}</span>
                    <span className="text-[#C89B54]">Inspect 3D</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Mobile Touch Walk Pad (visible in Walk mode on mobile/tablet) */}
      {navMode === 'walk' && (
        <div className="absolute bottom-28 left-4 z-20 flex items-center gap-3 md:hidden">
          <div className="grid grid-cols-3 gap-1 rounded-lg border border-[#E8E4DC]/15 bg-[#0F1114]/90 p-1.5">
            <span />
            <button
              type="button"
              aria-label="Move forward"
              onPointerDown={() => handleJoystickMove(0, -1)}
              onPointerUp={() => handleJoystickMove(0, 0)}
              onPointerLeave={() => handleJoystickMove(0, 0)}
              className="flex h-10 w-10 items-center justify-center rounded bg-[#1E2229] text-xs text-[#E8E4DC]"
            >
              ↑
            </button>
            <span />
            <button
              type="button"
              aria-label="Move left"
              onPointerDown={() => handleJoystickMove(-1, 0)}
              onPointerUp={() => handleJoystickMove(0, 0)}
              onPointerLeave={() => handleJoystickMove(0, 0)}
              className="flex h-10 w-10 items-center justify-center rounded bg-[#1E2229] text-xs text-[#E8E4DC]"
            >
              ←
            </button>
            <button
              type="button"
              aria-label="Move backward"
              onPointerDown={() => handleJoystickMove(0, 1)}
              onPointerUp={() => handleJoystickMove(0, 0)}
              onPointerLeave={() => handleJoystickMove(0, 0)}
              className="flex h-10 w-10 items-center justify-center rounded bg-[#1E2229] text-xs text-[#E8E4DC]"
            >
              ↓
            </button>
            <button
              type="button"
              aria-label="Move right"
              onPointerDown={() => handleJoystickMove(1, 0)}
              onPointerUp={() => handleJoystickMove(0, 0)}
              onPointerLeave={() => handleJoystickMove(0, 0)}
              className="flex h-10 w-10 items-center justify-center rounded bg-[#1E2229] text-xs text-[#E8E4DC]"
            >
              →
            </button>
          </div>
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock */}
      <div className="pointer-events-none absolute right-0 bottom-4 left-0 z-20 flex flex-col items-center px-3">
        <button
          type="button"
          onClick={() => setDockCollapsed((c) => !c)}
          className="pointer-events-auto mb-1.5 inline-flex items-center gap-1.5 rounded-t-md border border-[#E8E4DC]/15 bg-[#0F1114]/95 px-3 py-1 text-xs text-[#A39E93] hover:text-[#E8E4DC]"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" /> Show Controls (H)
            </>
          ) : (
            <>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" /> Hide Controls (H)
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="pointer-events-auto flex w-full max-w-[940px] flex-col gap-2.5 rounded-lg border border-[#E8E4DC]/15 bg-[#0F1114]/95 p-3 shadow-2xl">
            {/* Biome Switcher Row */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
              {PREHISTORIC_ENVIRONMENTS.map((env) => {
                const active = env.id === activeBiomeId;
                return (
                  <button
                    key={env.id}
                    type="button"
                    onClick={() => selectBiome(env.id as EnvironmentBiomeId)}
                    className={`shrink-0 whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'bg-[#C89B54] text-[#0F1114]'
                        : 'bg-[#1E2229] text-[#A39E93] hover:text-[#E8E4DC]'
                    }`}
                  >
                    {env.name.replace('Prehistoric ', '').replace('Mesozoic & Paleozoic ', '')}
                  </button>
                );
              })}
            </div>

            {/* Navigation & Utility Row */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E8E4DC]/10 pt-2 text-xs">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleNavChange('orbit')}
                  className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 font-medium ${
                    navMode === 'orbit'
                      ? 'bg-[#1E2229] text-[#C89B54]'
                      : 'text-[#A39E93] hover:text-[#E8E4DC]'
                  }`}
                >
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" /> Orbit
                </button>
                <button
                  type="button"
                  onClick={() => handleNavChange('walk')}
                  className={`inline-flex items-center gap-1.5 rounded px-2.5 py-1.5 font-medium ${
                    navMode === 'walk'
                      ? 'bg-[#1E2229] text-[#C89B54]'
                      : 'text-[#A39E93] hover:text-[#E8E4DC]'
                  }`}
                >
                  <Footprints className="h-3.5 w-3.5" aria-hidden="true" />
                  {currentEnv.isUnderwater ? 'Swim (WASD)' : 'Walk (WASD)'}
                </button>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => controllerRef.current?.resetCamera()}
                  className="inline-flex items-center gap-1 rounded px-2.5 py-1.5 text-[#A39E93] hover:bg-[#1E2229] hover:text-[#E8E4DC]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Reset Camera
                </button>
                <button
                  type="button"
                  onClick={() => updatePreferences({ audioEnabled: !preferences.audioEnabled })}
                  className="inline-flex items-center gap-1 rounded px-2.5 py-1.5 text-[#A39E93] hover:bg-[#1E2229] hover:text-[#E8E4DC]"
                >
                  {preferences.audioEnabled ? (
                    <>
                      <Volume2 className="h-3.5 w-3.5 text-[#3D6B59]" aria-hidden="true" /> Audio On
                    </>
                  ) : (
                    <>
                      <VolumeX className="h-3.5 w-3.5" aria-hidden="true" /> Audio Off
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
