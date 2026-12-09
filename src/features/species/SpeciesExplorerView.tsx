import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Camera,
  Eye,
  GitCompare,
  Layers,
  RotateCcw,
  Sun,
  Upload,
} from 'lucide-react';
import {
  EvidenceTierLabel,
  MeasurementRangeDisplay,
  ReferenceList,
} from '@/components/ui/ScientificMetadata';
import {
  mountSpecimenInspector,
  type CameraAnglePreset,
  type LightingMood,
  type ProjectedHotspot,
  type SpecimenInspectorController,
  type SpecimenViewMode,
} from '@/scene/inspection/specimenViewerEngine';
import { contentRepository } from '@/services/repositories/contentRepository';
import { storageProvider } from '@/services/storage/storageProvider';
import { useExplorerStore } from '@/stores/useExplorerStore';
import type { PeriodId } from '@/types/geology';
import type { DietType, SpeciesCategory } from '@/types/species';

const CATEGORY_OPTIONS: Array<{ value: SpeciesCategory | 'all'; label: string }> = [
  { value: 'all', label: 'All Clades & Groups' },
  { value: 'theropods', label: 'Theropods' },
  { value: 'sauropods', label: 'Sauropods' },
  { value: 'ornithischians', label: 'Ornithischians' },
  { value: 'marine-reptiles', label: 'Marine Reptiles' },
  { value: 'pterosaurs', label: 'Pterosaurs' },
  { value: 'prehistoric-mammals', label: 'Prehistoric Mammals' },
  { value: 'early-reptiles', label: 'Early Reptiles & Synapsids' },
  { value: 'ancient-amphibians', label: 'Ancient Amphibians' },
  { value: 'prehistoric-fish', label: 'Prehistoric Fish' },
  { value: 'early-arthropods', label: 'Early Arthropods' },
  { value: 'other-organisms', label: 'Other Organisms' },
];

const DIET_OPTIONS: Array<{ value: DietType | 'all'; label: string }> = [
  { value: 'all', label: 'All Diets' },
  { value: 'carnivore', label: 'Carnivore' },
  { value: 'herbivore', label: 'Herbivore' },
  { value: 'omnivore', label: 'Omnivore' },
  { value: 'piscivore', label: 'Piscivore' },
  { value: 'filter-feeder', label: 'Filter Feeder' },
  { value: 'predator-arthropod', label: 'Predator Arthropod' },
];

export function SpeciesExplorerView() {
  const viewerMountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<SpecimenInspectorController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const selectedSpeciesId = useExplorerStore((s) => s.selectedSpeciesId);
  const comparisonSpeciesIds = useExplorerStore((s) => s.comparisonSpeciesIds);
  const collection = useExplorerStore((s) => s.collection);
  const preferences = useExplorerStore((s) => s.preferences);
  const webglError = useExplorerStore((s) => s.webglError);
  const selectSpecies = useExplorerStore((s) => s.selectSpecies);
  const selectPeriod = useExplorerStore((s) => s.selectPeriod);
  const toggleSaveSpecies = useExplorerStore((s) => s.toggleSaveSpecies);
  const toggleCompareSpecies = useExplorerStore((s) => s.toggleCompareSpecies);
  const setSection = useExplorerStore((s) => s.setSection);
  const setWebglError = useExplorerStore((s) => s.setWebglError);

  const [viewMode, setViewMode] = useState<SpecimenViewMode>('surface');
  const [lightingMood, setLightingMood] = useState<LightingMood>('museum-spot');
  const [modelStatus, setModelStatus] = useState('Loading specimen...');
  const [hasCustomGlb, setHasCustomGlb] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [projectedHotspots, setProjectedHotspots] = useState<ProjectedHotspot[]>([]);
  const [activeHotspotId, setActiveHotspotId] = useState<string | null>(null);
  const [hoveredHotspotId, setHoveredHotspotId] = useState<string | null>(null);
  const [showHotspots, setShowHotspots] = useState(true);

  // Atlas filters
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<SpeciesCategory | 'all'>('all');
  const [periodFilter, setPeriodFilter] = useState<PeriodId | 'all'>('all');
  const [dietFilter, setDietFilter] = useState<DietType | 'all'>('all');
  const [habitatFilter, setHabitatFilter] = useState<string>('all');
  const [regionFilter, setRegionFilter] = useState('');

  const allSpecies = contentRepository.getAllSpecies();
  const environments = contentRepository.getAllEnvironments();
  const periods = contentRepository.getAllPeriods().filter((p) => p.divisionType === 'period');

  const activeSpecies =
    contentRepository.getSpeciesById(selectedSpeciesId) ?? allSpecies[0];

  const filteredSpecies = useMemo(
    () =>
      contentRepository.filterSpecies({
        query: searchQuery,
        category: categoryFilter,
        periodId: periodFilter,
        diet: dietFilter,
        habitatId: habitatFilter,
        regionQuery: regionFilter,
      }),
    [searchQuery, categoryFilter, periodFilter, dietFilter, habitatFilter, regionFilter],
  );

  const comparisonSpecies = useMemo(
    () =>
      comparisonSpeciesIds
        .map((id) => contentRepository.getSpeciesById(id))
        .filter((s): s is NonNullable<typeof s> => Boolean(s)),
    [comparisonSpeciesIds],
  );

  const activeHotspot =
    activeSpecies.anatomicalHotspots.find((h) => h.id === activeHotspotId) ??
    activeSpecies.anatomicalHotspots[0];

  useEffect(() => {
    setActiveHotspotId(activeSpecies.anatomicalHotspots[0]?.id ?? null);
    setHasCustomGlb(false);
    setUploadError(null);
    setViewMode('surface');
  }, [activeSpecies.id, activeSpecies.anatomicalHotspots]);

  useEffect(() => {
    if (preferences.non3dMode || webglError || !viewerMountRef.current) return;
    let disposed = false;
    let ctrl: SpecimenInspectorController | null = null;

    void mountSpecimenInspector({
      container: viewerMountRef.current,
      species: activeSpecies,
      quality: preferences.quality,
      onStatusChange: (status) => {
        if (!disposed) setModelStatus(status);
      },
      onHotspotsProjected: (pts) => {
        if (!disposed) setProjectedHotspots(pts);
      },
      onError: (msg) => {
        if (!disposed) setWebglError(msg);
      },
    }).then((c) => {
      if (disposed) {
        c.dispose();
        return;
      }
      ctrl = c;
      controllerRef.current = c;
      c.setLightingMood(lightingMood);
    });

    return () => {
      disposed = true;
      ctrl?.dispose();
      controllerRef.current = null;
    };
    // Intentionally remount only when species, quality, or 3D availability changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSpecies.id, preferences.quality, preferences.non3dMode, webglError]);

  const handleViewMode = (mode: SpecimenViewMode) => {
    setViewMode(mode);
    controllerRef.current?.setViewMode(mode);
  };

  const handleLightingMood = (mood: LightingMood) => {
    setLightingMood(mood);
    controllerRef.current?.setLightingMood(mood);
  };

  const handleCameraPreset = (preset: CameraAnglePreset) => {
    controllerRef.current?.setCameraPreset(preset);
  };

  const handleCustomFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadError(null);

    const validation = storageProvider.validateLocalModelFile(file);
    if (!validation.valid) {
      setUploadError(validation.reason ?? 'Invalid model file.');
      return;
    }

    try {
      if (!controllerRef.current) return;
      const status = await controllerRef.current.loadCustomModel(file);
      setModelStatus(status);
      setHasCustomGlb(true);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Unable to parse selected GLB/glTF file.');
    }
  };

  const handleRestoreProcedural = async () => {
    if (!controllerRef.current) return;
    const status = await controllerRef.current.restoreSpeciesModel();
    setModelStatus(status);
    setHasCustomGlb(false);
    setUploadError(null);
  };

  const isSaved = collection.savedSpeciesIds.includes(activeSpecies.id);
  const isCompared = comparisonSpeciesIds.includes(activeSpecies.id);

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setPeriodFilter('all');
    setDietFilter('all');
    setHabitatFilter('all');
    setRegionFilter('');
  };

  return (
    <div className="mx-auto max-w-[1440px] space-y-12 px-4 py-8 sm:px-6">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E8E4DC]/12 pb-5">
        <div>
          <div className="text-xs text-[#C89B54]">3D Specimen Inspector & Taxonomic Atlas</div>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#E8E4DC] sm:text-4xl">
            {activeSpecies.commonName.toLowerCase() === activeSpecies.scientificName.toLowerCase() ? (
              <span className="italic">{activeSpecies.scientificName}</span>
            ) : (
              <>
                {activeSpecies.commonName}{' '}
                <span className="font-normal italic text-[#A39E93]">
                  ({activeSpecies.scientificName})
                </span>
              </>
            )}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#A39E93]">
            <span>{activeSpecies.geologicalAgeLabel}</span>
            <span aria-hidden="true">·</span>
            <span>Clade: {activeSpecies.taxonomy.clade}</span>
            <span aria-hidden="true">·</span>
            <span>Diet: {activeSpecies.diet}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => toggleSaveSpecies(activeSpecies.id)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-medium transition-colors ${
              isSaved
                ? 'border-[#C89B54] bg-[#C89B54]/18 text-[#E8E4DC]'
                : 'border-[#E8E4DC]/15 bg-[#16191E] text-[#A39E93] hover:text-[#E8E4DC]'
            }`}
          >
            <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            {isSaved ? 'Saved to Notebook' : 'Save Specimen'}
          </button>
          <button
            type="button"
            onClick={() => toggleCompareSpecies(activeSpecies.id)}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 text-xs font-medium transition-colors ${
              isCompared
                ? 'border-[#3D6B59] bg-[#3D6B59]/25 text-[#E8E4DC]'
                : 'border-[#E8E4DC]/15 bg-[#16191E] text-[#A39E93] hover:text-[#E8E4DC]'
            }`}
          >
            <GitCompare className="h-3.5 w-3.5" aria-hidden="true" />
            {isCompared ? 'In Comparison' : 'Add to Compare'}
          </button>
        </div>
      </header>

      {/* Primary Split: Interactive 3D Specimen Viewer + Scientific Profile */}
      <section className="grid gap-8 lg:grid-cols-12">
        {/* Left: 3D Specimen Viewer Stage */}
        <div className="space-y-4 lg:col-span-7">
          <div className="relative overflow-hidden rounded-lg border border-[#E8E4DC]/14 bg-[#14171C]">
            {preferences.non3dMode || webglError ? (
              <div className="flex min-h-[420px] flex-col justify-between p-6">
                <div>
                  <div className="text-xs text-[#C89B54]">
                    {webglError ? '3D Fallback Profile' : 'Accessible Non-3D Specimen View'}
                  </div>
                  <h2 className="font-display mt-1 text-2xl font-semibold text-[#E8E4DC]">
                    {activeSpecies.commonName} Anatomical Schematic
                  </h2>
                  {webglError && (
                    <div className="mt-2 flex items-center gap-3">
                      <span className="text-xs text-[#C98E6B]">{webglError}</span>
                      <button
                        type="button"
                        onClick={() => setWebglError(null)}
                        className="rounded border border-[#E8E4DC]/15 px-2.5 py-1 text-xs text-[#E8E4DC]"
                      >
                        Retry 3D
                      </button>
                    </div>
                  )}
                </div>

                {/* Anatomical Hotspots summary cards in non-3D mode */}
                <div className="mt-6 grid gap-3 sm:grid-cols-2">
                  {activeSpecies.anatomicalHotspots.map((hs) => (
                    <div
                      key={hs.id}
                      className="rounded-md border border-[#E8E4DC]/12 bg-[#1E2229] p-3 text-xs"
                    >
                      <div className="font-semibold text-[#E8E4DC]">{hs.label}</div>
                      <div className="mt-1">
                        <EvidenceTierLabel tier={hs.evidenceTier} />
                      </div>
                      <p className="mt-1.5 text-[#A39E93]">{hs.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="relative h-[460px] w-full sm:h-[520px]">
                <div ref={viewerMountRef} className="h-full w-full" />

                {/* Top-Left Model Source Label */}
                <div className="pointer-events-none absolute top-3 left-3 max-w-[58%] truncate rounded bg-[#0F1114]/90 px-3 py-1.5 text-xs text-[#A39E93]">
                  <span className="text-[#E8E4DC]">{modelStatus}</span>
                </div>

                {/* Top-Right Active Pin Caption (kept cleanly off the 3D specimen) */}
                {showHotspots && !hasCustomGlb && activeHotspot && (
                  <div className="pointer-events-none absolute top-3 right-3 hidden max-w-[38%] truncate rounded border border-[#C89B54]/40 bg-[#0F1114]/90 px-3 py-1.5 text-xs text-[#E8E4DC] sm:block">
                    <span className="font-mono-tabular mr-1.5 font-semibold text-[#C89B54]">
                      #
                      {activeSpecies.anatomicalHotspots.findIndex(
                        (h) => h.id === (hoveredHotspotId ?? activeHotspot.id),
                      ) + 1}
                    </span>
                    <span>
                      {(
                        activeSpecies.anatomicalHotspots.find(
                          (h) => h.id === hoveredHotspotId,
                        ) ?? activeHotspot
                      ).label}
                    </span>
                  </div>
                )}

                {/* Compact Numbered Anatomical Pins (never obscure 3D geometry or overlap) */}
                {showHotspots &&
                  !hasCustomGlb &&
                  projectedHotspots.map((pt) => {
                    if (!pt.visible) return null;
                    const idx = activeSpecies.anatomicalHotspots.findIndex((h) => h.id === pt.id);
                    const hs = activeSpecies.anatomicalHotspots[idx];
                    if (!hs) return null;
                    const isSelected = activeHotspot?.id === hs.id;
                    const isHovered = hoveredHotspotId === hs.id;
                    return (
                      <button
                        key={hs.id}
                        type="button"
                        title={hs.label}
                        aria-label={`Inspect feature ${idx + 1}: ${hs.label}`}
                        onClick={() => setActiveHotspotId(hs.id)}
                        onMouseEnter={() => setHoveredHotspotId(hs.id)}
                        onMouseLeave={() => setHoveredHotspotId(null)}
                        onFocus={() => setHoveredHotspotId(hs.id)}
                        onBlur={() => setHoveredHotspotId(null)}
                        style={{
                          left: `${pt.x}px`,
                          top: `${pt.y}px`,
                        }}
                        className={`font-mono-tabular absolute flex h-6 w-6 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border text-[11px] font-semibold shadow transition-transform ${
                          isSelected || isHovered
                            ? 'z-20 scale-110 border-[#E8E4DC] bg-[#C89B54] text-[#0F1114]'
                            : 'z-10 border-[#C89B54]/70 bg-[#0F1114]/85 text-[#E8E4DC] hover:scale-110 hover:border-[#C89B54]'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
              </div>
            )}

            {/* Viewer Controls Strip */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E8E4DC]/12 bg-[#16191E] p-3 text-xs">
              {/* View Modes */}
              <div className="flex flex-wrap items-center gap-1">
                <span className="mr-1 inline-flex items-center gap-1 text-[#757066]">
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" /> Mode:
                </span>
                {(
                  [
                    { id: 'surface', label: 'Surface' },
                    { id: 'skeletal', label: 'Skeletal' },
                    { id: 'exploded', label: 'Exploded' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => handleViewMode(m.id)}
                    className={`rounded px-2.5 py-1 font-medium transition-colors ${
                      viewMode === m.id
                        ? 'bg-[#C89B54] text-[#0F1114]'
                        : 'bg-[#1E2229] text-[#A39E93] hover:text-[#E8E4DC]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {/* Camera Presets */}
              <div className="flex flex-wrap items-center gap-1">
                <span className="mr-1 inline-flex items-center gap-1 text-[#757066]">
                  <Camera className="h-3.5 w-3.5" aria-hidden="true" /> View:
                </span>
                {(
                  [
                    { id: 'three-quarter', label: '3/4' },
                    { id: 'lateral', label: 'Side' },
                    { id: 'cranial', label: 'Skull' },
                    { id: 'dorsal', label: 'Top' },
                  ] as const
                ).map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleCameraPreset(c.id)}
                    className="rounded bg-[#1E2229] px-2 py-1 text-[#A39E93] hover:text-[#E8E4DC]"
                  >
                    {c.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => controllerRef.current?.resetCamera()}
                  className="inline-flex items-center gap-1 rounded bg-[#1E2229] px-2 py-1 text-[#A39E93] hover:text-[#E8E4DC]"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" /> Reset
                </button>
              </div>
            </div>

            {/* Secondary Lighting + Local GLB Pipeline Row */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E8E4DC]/8 bg-[#12151A] px-3 py-2.5 text-xs">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 inline-flex items-center gap-1 text-[#757066]">
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" /> Light:
                </span>
                {(
                  [
                    { id: 'museum-spot', label: 'Museum Spot' },
                    { id: 'natural-daylight', label: 'Daylight' },
                    { id: 'dramatic-rim', label: 'Dramatic Rim' },
                  ] as const
                ).map((l) => (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => handleLightingMood(l.id)}
                    className={`rounded px-2 py-1 ${
                      lightingMood === l.id
                        ? 'bg-[#1E2229] text-[#C89B54]'
                        : 'text-[#A39E93] hover:text-[#E8E4DC]'
                    }`}
                  >
                    {l.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShowHotspots((v) => !v)}
                  className={`ml-2 inline-flex items-center gap-1 rounded px-2 py-1 ${
                    showHotspots ? 'bg-[#1E2229] text-[#E8E4DC]' : 'text-[#757066]'
                  }`}
                >
                  <Eye className="h-3 w-3" aria-hidden="true" /> Hotspots
                </button>
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".glb,.gltf"
                  onChange={handleCustomFileChange}
                  className="sr-only"
                  aria-label="Inspect local GLB or glTF 3D specimen file"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded border border-[#E8E4DC]/15 bg-[#1E2229] px-2.5 py-1 text-[#E8E4DC] hover:border-[#C89B54]"
                >
                  <Upload className="h-3 w-3 text-[#C89B54]" aria-hidden="true" />
                  Load Local .GLB
                </button>
                {hasCustomGlb && (
                  <button
                    type="button"
                    onClick={handleRestoreProcedural}
                    className="rounded border border-[#C89B54]/40 px-2.5 py-1 text-[#C89B54] hover:bg-[#C89B54]/15"
                  >
                    Restore Species Model
                  </button>
                )}
              </div>
            </div>

            {uploadError && (
              <div className="border-t border-[#A65336]/40 bg-[#A65336]/15 px-3 py-2 text-xs text-[#E8E4DC]">
                {uploadError}
              </div>
            )}
          </div>

          {/* Selected Anatomical Hotspot Detail Card */}
          {activeHotspot && (
            <div className="rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl font-semibold text-[#E8E4DC]">
                  <span className="font-mono-tabular mr-2 text-base text-[#C89B54]">
                    #
                    {activeSpecies.anatomicalHotspots.findIndex((h) => h.id === activeHotspot.id) +
                      1}
                  </span>
                  {activeHotspot.label}
                </h2>
                <EvidenceTierLabel tier={activeHotspot.evidenceTier} />
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#A39E93]">
                {activeHotspot.description}
              </p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {activeSpecies.anatomicalHotspots.map((hs, idx) => (
                  <button
                    key={hs.id}
                    type="button"
                    onClick={() => setActiveHotspotId(hs.id)}
                    onMouseEnter={() => setHoveredHotspotId(hs.id)}
                    onMouseLeave={() => setHoveredHotspotId(null)}
                    className={`rounded border px-2.5 py-1 text-xs transition-colors ${
                      hs.id === activeHotspot.id
                        ? 'border-[#C89B54] bg-[#C89B54]/15 text-[#E8E4DC]'
                        : hoveredHotspotId === hs.id
                          ? 'border-[#C89B54]/50 text-[#E8E4DC]'
                          : 'border-[#E8E4DC]/12 text-[#A39E93] hover:text-[#E8E4DC]'
                    }`}
                  >
                    <span className="font-mono-tabular mr-1.5 text-[#C89B54]">{idx + 1}.</span>
                    {hs.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Detailed Scientific Profile */}
        <article className="space-y-6 rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] p-6 lg:col-span-5">
          {/* Taxonomy & Provenance */}
          <div>
            <div className="text-xs font-semibold tracking-wider text-[#A39E93]">
              Taxonomy & Provenance
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div>
                <dt className="text-[#757066]">Clade</dt>
                <dd className="text-[#E8E4DC]">{activeSpecies.taxonomy.clade}</dd>
              </div>
              <div>
                <dt className="text-[#757066]">Order / Family</dt>
                <dd className="text-[#E8E4DC]">
                  {activeSpecies.taxonomy.order} · {activeSpecies.taxonomy.family}
                </dd>
              </div>
              <div>
                <dt className="text-[#757066]">Geological Period</dt>
                <dd>
                  <button
                    type="button"
                    onClick={() => {
                      selectPeriod(activeSpecies.periodId, false);
                      setSection('timeline');
                    }}
                    className="text-[#C89B54] underline-offset-4 hover:underline"
                  >
                    {activeSpecies.geologicalAgeLabel}
                  </button>
                </dd>
              </div>
              <div>
                <dt className="text-[#757066]">Distribution</dt>
                <dd className="text-[#E8E4DC]">
                  {activeSpecies.geographicalDistribution.join('; ')}
                </dd>
              </div>
            </dl>
            <p className="mt-3 text-xs leading-relaxed text-[#A39E93]">
              <strong className="text-[#E8E4DC]">Discovery History:</strong>{' '}
              {activeSpecies.discoveryInfo}
            </p>
          </div>

          {/* Measurements with Uncertainty Ranges */}
          <div className="grid gap-3 sm:grid-cols-3">
            <MeasurementRangeDisplay
              label="Estimated Length"
              range={activeSpecies.estimatedLengthMeters}
            />
            <MeasurementRangeDisplay
              label="Estimated Height"
              range={activeSpecies.estimatedHeightMeters}
            />
            <MeasurementRangeDisplay
              label="Estimated Mass"
              range={activeSpecies.estimatedMassKg}
            />
          </div>

          {/* Paleobiology & Characteristics */}
          <div className="space-y-3 border-t border-[#E8E4DC]/10 pt-4 text-xs leading-relaxed text-[#A39E93]">
            <div>
              <span className="font-semibold text-[#E8E4DC]">Habitat & Locomotion: </span>
              {activeSpecies.habitatSummary} ({activeSpecies.locomotion.replace('-', ' ')})
            </div>
            <div>
              <span className="font-semibold text-[#E8E4DC]">Fossil Evidence Base: </span>
              {activeSpecies.fossilEvidenceSummary}
            </div>
            <div>
              <div className="font-semibold text-[#E8E4DC]">Distinguishing Characteristics</div>
              <ul className="mt-1.5 list-disc space-y-1 pl-4">
                {activeSpecies.distinguishingCharacteristics.map((c, idx) => (
                  <li key={idx}>{c}</li>
                ))}
              </ul>
            </div>
            <div>
              <span className="font-semibold text-[#E8E4DC]">Scientific Significance: </span>
              {activeSpecies.scientificSignificance}
            </div>
          </div>

          {/* Explicit Scientific Uncertainty & Reconstruction Basis */}
          {preferences.showScientificUncertaintyNotes && (
            <div className="space-y-2 rounded-md border border-[#C89B54]/25 bg-[#1E2229] p-4 text-xs leading-relaxed">
              <div className="font-semibold text-[#C89B54]">
                Scientific Uncertainty & Reconstruction Notes
              </div>
              <p className="text-[#A39E93]">
                <strong className="text-[#E8E4DC]">Evidence Limits:</strong>{' '}
                {activeSpecies.scientificUncertaintyNotes}
              </p>
              <p className="text-[#A39E93]">
                <strong className="text-[#E8E4DC]">Integument & Coloration:</strong>{' '}
                {activeSpecies.colorScheme.colorationBasis}
              </p>
              <p className="text-[#757066]">
                {activeSpecies.reconstructionNotes} · License: {activeSpecies.modelLicense}
              </p>
            </div>
          )}

          {/* Related Taxa */}
          {activeSpecies.relatedSpeciesIds.length > 0 && (
            <div className="border-t border-[#E8E4DC]/10 pt-4">
              <div className="text-xs font-semibold text-[#A39E93]">Related Species</div>
              <div className="mt-2 flex flex-wrap gap-2">
                {activeSpecies.relatedSpeciesIds.map((id) => {
                  const rel = contentRepository.getSpeciesById(id);
                  if (!rel) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => selectSpecies(id, false)}
                      className="rounded border border-[#E8E4DC]/15 bg-[#1E2229] px-3 py-1.5 text-xs text-[#E8E4DC] hover:border-[#C89B54]"
                    >
                      {rel.commonName}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <ReferenceList referenceIds={activeSpecies.referenceIds} />
        </article>
      </section>

      {/* Side-by-Side Comparison Matrix */}
      <section aria-label="Species Comparison Matrix" className="rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E8E4DC]/10 pb-3">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#E8E4DC]">
              Side-by-Side Species Comparison
            </h2>
            <p className="text-xs text-[#A39E93]">
              Compare up to 3 taxa simultaneously across size, anatomy, period, and ecology.
            </p>
          </div>
          <span className="font-mono-tabular text-xs text-[#A39E93]">
            {comparisonSpecies.length} / 3 Selected
          </span>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#E8E4DC]/12 text-[#A39E93]">
                <th className="py-2.5 pr-4 font-medium">Trait</th>
                {comparisonSpecies.map((sp) => (
                  <th key={sp.id} className="py-2.5 pr-4">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => selectSpecies(sp.id, false)}
                        className="font-display text-base font-semibold text-[#E8E4DC] hover:text-[#C89B54]"
                      >
                        {sp.commonName}
                      </button>
                      {comparisonSpecies.length > 1 && (
                        <button
                          type="button"
                          onClick={() => toggleCompareSpecies(sp.id)}
                          className="text-[11px] text-[#757066] hover:text-[#E8E4DC]"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                    <div className="font-normal italic text-[#757066]">{sp.scientificName}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E4DC]/8 text-[#A39E93]">
              <tr>
                <td className="py-2.5 pr-4 font-medium text-[#E8E4DC]">Period</td>
                {comparisonSpecies.map((sp) => (
                  <td key={sp.id} className="py-2.5 pr-4">
                    {sp.geologicalAgeLabel}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-[#E8E4DC]">Length Range</td>
                {comparisonSpecies.map((sp) => (
                  <td key={sp.id} className="font-mono-tabular py-2.5 pr-4 text-[#E8E4DC]">
                    {sp.estimatedLengthMeters.min}–{sp.estimatedLengthMeters.max}{' '}
                    {sp.estimatedLengthMeters.unit}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-[#E8E4DC]">Mass Range</td>
                {comparisonSpecies.map((sp) => (
                  <td key={sp.id} className="font-mono-tabular py-2.5 pr-4 text-[#E8E4DC]">
                    {sp.estimatedMassKg.min.toLocaleString()}–
                    {sp.estimatedMassKg.max.toLocaleString()} {sp.estimatedMassKg.unit}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-[#E8E4DC]">Diet & Locomotion</td>
                {comparisonSpecies.map((sp) => (
                  <td key={sp.id} className="py-2.5 pr-4">
                    {sp.diet} · {sp.locomotion.replace('-', ' ')}
                  </td>
                ))}
              </tr>
              <tr>
                <td className="py-2.5 pr-4 font-medium text-[#E8E4DC]">Integument</td>
                {comparisonSpecies.map((sp) => (
                  <td key={sp.id} className="py-2.5 pr-4">
                    {sp.colorScheme.integumentType}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Searchable & Multi-Filter Species Atlas */}
      <section aria-label="Prehistoric Species Atlas" className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E8E4DC]/12 pb-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#E8E4DC]">
              Prehistoric Species Atlas ({filteredSpecies.length} of {allSpecies.length})
            </h2>
            <p className="text-xs text-[#A39E93]">
              Filter across dinosaurs, marine reptiles, pterosaurs, mammals, early synapsids, fish,
              amphibians, and Paleozoic arthropods.
            </p>
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs text-[#C89B54] hover:underline"
          >
            Clear All Filters
          </button>
        </div>

        {/* Filter Controls */}
        <div className="grid gap-3 rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] p-4 text-xs sm:grid-cols-2 lg:grid-cols-6">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, clade, feature..."
            aria-label="Search species atlas"
            className="rounded border border-[#E8E4DC]/15 bg-[#1E2229] px-3 py-2 text-[#E8E4DC] placeholder:text-[#757066] focus:border-[#C89B54] focus:outline-none"
          />
          <select
            aria-label="Filter by clade or category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as SpeciesCategory | 'all')}
            className="rounded border border-[#E8E4DC]/15 bg-[#1E2229] px-3 py-2 text-[#E8E4DC]"
          >
            {CATEGORY_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by geological period"
            value={periodFilter}
            onChange={(e) => setPeriodFilter(e.target.value as PeriodId | 'all')}
            className="rounded border border-[#E8E4DC]/15 bg-[#1E2229] px-3 py-2 text-[#E8E4DC]"
          >
            <option value="all">All Periods</option>
            {periods.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by diet"
            value={dietFilter}
            onChange={(e) => setDietFilter(e.target.value as DietType | 'all')}
            className="rounded border border-[#E8E4DC]/15 bg-[#1E2229] px-3 py-2 text-[#E8E4DC]"
          >
            {DIET_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <select
            aria-label="Filter by habitat"
            value={habitatFilter}
            onChange={(e) => setHabitatFilter(e.target.value)}
            className="rounded border border-[#E8E4DC]/15 bg-[#1E2229] px-3 py-2 text-[#E8E4DC]"
          >
            <option value="all">All Habitats</option>
            {environments.map((env) => (
              <option key={env.id} value={env.id}>
                {env.name}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            placeholder="Region (e.g. Montana, Europe)"
            aria-label="Filter by geographic region"
            className="rounded border border-[#E8E4DC]/15 bg-[#1E2229] px-3 py-2 text-[#E8E4DC] placeholder:text-[#757066] focus:border-[#C89B54] focus:outline-none"
          />
        </div>

        {/* Species Grid or Empty State */}
        {filteredSpecies.length === 0 ? (
          <div className="rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] py-12 text-center">
            <p className="text-sm text-[#E8E4DC]">
              No prehistoric species match your current filter combination.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 rounded-md border border-[#C89B54]/45 bg-[#C89B54]/14 px-4 py-2 text-xs font-medium text-[#E8E4DC]"
            >
              Reset Species Filters
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredSpecies.map((sp) => {
              const selected = sp.id === activeSpecies.id;
              return (
                <article
                  key={sp.id}
                  className={`flex flex-col justify-between rounded-lg border p-5 transition-colors ${
                    selected
                      ? 'border-[#C89B54] bg-[#1E2229]'
                      : 'border-[#E8E4DC]/12 bg-[#16191E] hover:border-[#E8E4DC]/28'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-xs text-[#C89B54]">{sp.geologicalAgeLabel}</span>
                      <span className="font-mono-tabular text-xs text-[#A39E93]">
                        {sp.estimatedLengthMeters.min}–{sp.estimatedLengthMeters.max} m
                      </span>
                    </div>
                    <h3 className="font-display mt-1 text-2xl font-semibold text-[#E8E4DC]">
                      {sp.commonName}
                    </h3>
                    <div className="text-xs italic text-[#A39E93]">{sp.scientificName}</div>
                    <p className="mt-2.5 line-clamp-3 text-xs leading-relaxed text-[#A39E93]">
                      {sp.scientificSignificance}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[#E8E4DC]/10 pt-3 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        selectSpecies(sp.id, false);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="font-medium text-[#C89B54] hover:underline"
                    >
                      Inspect 3D Model
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleCompareSpecies(sp.id)}
                      className="text-[#A39E93] hover:text-[#E8E4DC]"
                    >
                      {comparisonSpeciesIds.includes(sp.id) ? 'Compared ✓' : '+ Compare'}
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
