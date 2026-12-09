import { useEffect, useRef, useState } from 'react';
import { Compass, Footprints, RotateCcw } from 'lucide-react';
import { ReferenceList } from '@/components/ui/ScientificMetadata';
import { mountWorldOrMuseumStage, type NavigationMode, type StageController } from '@/scene/core/worldStageController';
import { contentRepository } from '@/services/repositories/contentRepository';
import { useExplorerStore } from '@/stores/useExplorerStore';
import type { EnvironmentBiomeId } from '@/types/environments';

type MuseumTab = 'galleries' | 'geology' | 'extinctions';

export function MuseumExhibitionView() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<StageController | null>(null);

  const activeMuseumWingId = useExplorerStore((s) => s.activeMuseumWingId);
  const preferences = useExplorerStore((s) => s.preferences);
  const webglError = useExplorerStore((s) => s.webglError);
  const selectMuseumWing = useExplorerStore((s) => s.selectMuseumWing);
  const selectSpecies = useExplorerStore((s) => s.selectSpecies);
  const selectFossil = useExplorerStore((s) => s.selectFossil);
  const selectBiome = useExplorerStore((s) => s.selectBiome);
  const setSection = useExplorerStore((s) => s.setSection);
  const setWebglError = useExplorerStore((s) => s.setWebglError);

  const [tab, setTab] = useState<MuseumTab>('galleries');
  const [navMode, setNavMode] = useState<NavigationMode>('orbit');
  const [hoveredPoint, setHoveredPoint] = useState<number | null>(null);

  const wings = contentRepository.getMuseumWings();
  const activeWing = wings.find((w) => w.id === activeMuseumWingId) ?? wings[0];
  const concepts = contentRepository.getGeologicalConcepts();
  const extinctions = contentRepository.getExtinctionEvents();
  const diversityCurve = contentRepository.getBiodiversityCurve();

  useEffect(() => {
    if (preferences.non3dMode || webglError || !mountRef.current) return;

    const controller = mountWorldOrMuseumStage({
      container: mountRef.current,
      mode: 'museum',
      quality: preferences.quality,
      reducedMotion: preferences.reducedMotion,
      onSelectWing: (wingId) => {
        selectMuseumWing(wingId);
        setTab('galleries');
      },
      onWebGLError: (msg) => setWebglError(msg),
    });
    controller.setNavigationMode(navMode);
    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, [preferences.quality, preferences.reducedMotion, preferences.non3dMode, webglError, selectMuseumWing, setWebglError]);

  const handleNavChange = (mode: NavigationMode) => {
    setNavMode(mode);
    controllerRef.current?.setNavigationMode(mode);
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6">
      {/* Virtual Museum Rotunda 3D Stage */}
      {!preferences.non3dMode && !webglError ? (
        <section
          aria-label="Virtual Natural History Museum Rotunda"
          className="relative h-[430px] w-full overflow-hidden rounded-lg border border-[#E8E4DC]/12 bg-[#13161B] sm:h-[490px]"
        >
          <div ref={mountRef} className="h-full w-full" />
          <div className="pointer-events-none absolute top-4 left-4 rounded-md border border-[#E8E4DC]/12 bg-[#0F1114]/85 px-4 py-2.5">
            <div className="text-xs text-[#C89B54]">Virtual Natural History Rotunda</div>
            <h1 className="font-display text-2xl font-semibold text-[#E8E4DC]">
              Grand Hall of Deep Time
            </h1>
            <p className="text-xs text-[#A39E93]">
              Click any exhibition plinth around the central skeletal mount to open its gallery
            </p>
          </div>

          <div className="absolute right-4 bottom-4 flex items-center gap-2 rounded-md border border-[#E8E4DC]/15 bg-[#0F1114]/90 p-1.5 text-xs">
            <button
              type="button"
              onClick={() => handleNavChange('orbit')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1.5 ${
                navMode === 'orbit' ? 'bg-[#1E2229] text-[#C89B54]' : 'text-[#A39E93]'
              }`}
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" /> Orbit
            </button>
            <button
              type="button"
              onClick={() => handleNavChange('walk')}
              className={`inline-flex items-center gap-1 rounded px-2.5 py-1.5 ${
                navMode === 'walk' ? 'bg-[#1E2229] text-[#C89B54]' : 'text-[#A39E93]'
              }`}
            >
              <Footprints className="h-3.5 w-3.5" aria-hidden="true" /> Walk
            </button>
            <button
              type="button"
              onClick={() => controllerRef.current?.resetCamera()}
              className="inline-flex items-center gap-1 rounded px-2.5 py-1.5 text-[#A39E93] hover:text-[#E8E4DC]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Reset
            </button>
          </div>
        </section>
      ) : (
        <div className="rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] p-6">
          <div className="text-xs text-[#C89B54]">Virtual Natural History Museum</div>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#E8E4DC]">
            Grand Hall of Deep Time — Curatorial Index
          </h1>
          <p className="mt-1 text-sm text-[#A39E93]">
            Browse all five exhibition galleries, Earth science mechanisms, and mass extinction
            archives below.
          </p>
        </div>
      )}

      {/* Museum Exhibition Sub-Navigation */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#E8E4DC]/12 pb-3">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Museum exhibitions">
          {(
            [
              ['galleries', 'Exhibition Galleries'],
              ['geology', 'Geology & Earth Science'],
              ['extinctions', 'Mass Extinctions & Evolution'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`rounded-md px-4 py-2 text-xs font-medium transition-colors ${
                tab === id
                  ? 'bg-[#C89B54] text-[#0F1114]'
                  : 'bg-[#16191E] text-[#A39E93] hover:text-[#E8E4DC]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => setSection('world')}
          className="text-xs font-medium text-[#C89B54] underline-offset-4 hover:underline"
        >
          Return to 3D Prehistoric World
        </button>
      </div>

      {/* Tab 1: Gallery Wings */}
      {tab === 'galleries' && (
        <div className="mt-6 grid gap-8 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-4">
            {wings.map((wing) => {
              const active = wing.id === activeWing.id;
              return (
                <button
                  key={wing.id}
                  type="button"
                  onClick={() => selectMuseumWing(wing.id)}
                  className={`flex w-full flex-col rounded-lg border p-4 text-left transition-colors ${
                    active
                      ? 'border-[#C89B54]/60 bg-[#1E2229]'
                      : 'border-[#E8E4DC]/10 bg-[#16191E] hover:border-[#E8E4DC]/25'
                  }`}
                >
                  <span className="font-mono-tabular text-xs text-[#C89B54]">
                    {wing.numberLabel} · {wing.eraRangeLabel}
                  </span>
                  <span className="font-display mt-1 text-xl font-semibold text-[#E8E4DC]">
                    {wing.title}
                  </span>
                  <span className="mt-1 text-xs text-[#A39E93]">{wing.subtitle}</span>
                </button>
              );
            })}
          </div>

          <div className="rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] p-6 lg:col-span-8">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E8E4DC]/10 pb-4">
              <div>
                <div className="font-mono-tabular text-xs text-[#C89B54]">
                  {activeWing.numberLabel} · {activeWing.eraRangeLabel}
                </div>
                <h2 className="font-display mt-1 text-3xl font-semibold text-[#E8E4DC]">
                  {activeWing.title}
                </h2>
                <p className="mt-1 text-sm text-[#A39E93]">{activeWing.subtitle}</p>
              </div>
              {activeWing.linkedEnvironmentId && (
                <button
                  type="button"
                  onClick={() => {
                    selectBiome(activeWing.linkedEnvironmentId as EnvironmentBiomeId);
                    setSection('world');
                  }}
                  className="rounded-md border border-[#C89B54]/45 bg-[#C89B54]/14 px-4 py-2 text-xs font-medium text-[#E8E4DC] hover:bg-[#C89B54]/25"
                >
                  Step Into Living Ecosystem
                </button>
              )}
            </div>

            <p className="mt-4 max-w-prose text-sm leading-relaxed text-[#E8E4DC]">
              {activeWing.description}
            </p>
            <p className="mt-3 max-w-prose text-xs leading-relaxed text-[#A39E93]">
              <strong className="text-[#E8E4DC]">Curatorial Note:</strong> {activeWing.curatorialNotes}
            </p>

            {/* Featured Species */}
            <div className="mt-6">
              <h3 className="text-xs font-semibold tracking-wider text-[#A39E93]">
                Featured Species Displays
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {activeWing.featuredSpeciesIds.map((spId) => {
                  const sp = contentRepository.getSpeciesById(spId);
                  if (!sp) return null;
                  return (
                    <button
                      key={sp.id}
                      type="button"
                      onClick={() => selectSpecies(sp.id, true)}
                      className="flex flex-col rounded-md border border-[#E8E4DC]/10 bg-[#1E2229] p-3.5 text-left hover:border-[#C89B54]/45"
                    >
                      <span className="font-display text-lg font-medium text-[#E8E4DC]">
                        {sp.commonName}
                      </span>
                      <span className="mt-0.5 text-xs text-[#A39E93]">
                        <em>{sp.scientificName}</em> · {sp.geologicalAgeLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Featured Fossils */}
            <div className="mt-6">
              <h3 className="text-xs font-semibold tracking-wider text-[#A39E93]">
                Gallery Fossil Specimens
              </h3>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {activeWing.featuredFossilIds.map((fId) => {
                  const fos = contentRepository.getFossilById(fId);
                  if (!fos) return null;
                  return (
                    <button
                      key={fos.id}
                      type="button"
                      onClick={() => selectFossil(fos.id, true)}
                      className="flex flex-col rounded-md border border-[#E8E4DC]/10 bg-[#1E2229] p-3.5 text-left hover:border-[#C89B54]/45"
                    >
                      <span className="text-sm font-medium text-[#E8E4DC]">{fos.name}</span>
                      <span className="font-mono-tabular mt-0.5 text-xs text-[#A39E93]">
                        {fos.accessionNumber} · {fos.geologicalFormation}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mt-6">
              <ReferenceList referenceIds={activeWing.referenceIds} />
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Geology & Earth Science */}
      {tab === 'geology' && (
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {concepts.map((concept) => (
            <article
              key={concept.id}
              className="rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] p-6"
            >
              <div className="text-xs text-[#C89B54]">Earth Science · {concept.category}</div>
              <h2 className="font-display mt-1 text-2xl font-semibold text-[#E8E4DC]">
                {concept.title}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#E8E4DC]">{concept.summary}</p>
              <p className="mt-3 text-xs leading-relaxed text-[#A39E93]">
                <strong className="text-[#E8E4DC]">Mechanism:</strong> {concept.mechanism}
              </p>
              <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-[#A39E93]">
                {concept.evidenceExamples.map((ex, i) => (
                  <li key={i}>{ex}</li>
                ))}
              </ul>
              <div className="mt-4">
                <ReferenceList referenceIds={concept.referenceIds} />
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Tab 3: Mass Extinctions & Phanerozoic Biodiversity */}
      {tab === 'extinctions' && (
        <div className="mt-6 space-y-8">
          {/* Interactive SVG Phanerozoic Marine Diversity Curve */}
          <div className="rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="font-display text-2xl font-semibold text-[#E8E4DC]">
                  Phanerozoic Marine Family Diversity & the Big Five Extinctions
                </h2>
                <p className="mt-1 text-xs text-[#A39E93]">
                  Educational curve adapted from Sepkoski (2002) and Alroy et al. (2008) sampling-standardized trends. Hover or focus points to inspect timings.
                </p>
              </div>
              {hoveredPoint !== null && diversityCurve[hoveredPoint] && (
                <div className="font-mono-tabular text-xs text-[#C89B54]">
                  {diversityCurve[hoveredPoint].ageMa} Ma ·{' '}
                  {diversityCurve[hoveredPoint].relativeMarineFamilies} marine families (relative)
                  {diversityCurve[hoveredPoint].eventLabel
                    ? ` · ${diversityCurve[hoveredPoint].eventLabel}`
                    : ''}
                </div>
              )}
            </div>

            <div className="mt-4 overflow-x-auto">
              <svg
                viewBox="0 0 900 240"
                role="img"
                aria-label="Phanerozoic biodiversity trend line showing five major mass extinction dips"
                className="h-56 w-full min-w-[600px]"
              >
                {/* Gridlines */}
                {[50, 100, 150, 200].map((y) => (
                  <line
                    key={y}
                    x1={45}
                    y1={y}
                    x2={875}
                    y2={y}
                    stroke="rgba(232,228,220,0.08)"
                    strokeWidth="1"
                  />
                ))}
                {/* Polyline */}
                <polyline
                  fill="none"
                  stroke="#C89B54"
                  strokeWidth="2.5"
                  points={diversityCurve
                    .map((pt) => {
                      const x = 55 + ((540 - pt.ageMa) / 540) * 810;
                      const y = 210 - (pt.relativeMarineFamilies / 900) * 180;
                      return `${x.toFixed(1)},${y.toFixed(1)}`;
                    })
                    .join(' ')}
                />
                {diversityCurve.map((pt, idx) => {
                  const x = 55 + ((540 - pt.ageMa) / 540) * 810;
                  const y = 210 - (pt.relativeMarineFamilies / 900) * 180;
                  const isExt = Boolean(pt.eventLabel);
                  return (
                    <g key={idx}>
                      <circle
                        cx={x}
                        cy={y}
                        r={isExt ? 6 : 3.5}
                        fill={isExt ? '#C96F4B' : '#E8E4DC'}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredPoint(idx)}
                        onMouseLeave={() => setHoveredPoint(null)}
                      />
                      {pt.eventLabel && (
                        <text
                          x={x}
                          y={y + 18}
                          textAnchor="middle"
                          fill="#E8E4DC"
                          fontSize="10"
                        >
                          {pt.eventLabel}
                        </text>
                      )}
                    </g>
                  );
                })}
                <text x={55} y={232} fill="#757066" fontSize="11">
                  540 Ma (Cambrian)
                </text>
                <text x={445} y={232} fill="#757066" fontSize="11" textAnchor="middle">
                  252 Ma (Permian–Triassic)
                </text>
                <text x={865} y={232} fill="#757066" fontSize="11" textAnchor="end">
                  0 Ma (Present)
                </text>
              </svg>
            </div>
          </div>

          {/* 5 Major Extinction Cards */}
          <div className="grid gap-6 lg:grid-cols-2">
            {extinctions.map((ext) => (
              <article
                key={ext.id}
                className="rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] p-6"
              >
                <div className="font-mono-tabular text-xs text-[#C98E6B]">
                  ~{ext.timingMa} Ma · {ext.timingUncertainty}
                </div>
                <h3 className="font-display mt-1 text-2xl font-semibold text-[#E8E4DC]">
                  {ext.name}
                </h3>
                <div className="mt-1 text-xs text-[#A39E93]">
                  Estimated Loss: <strong className="text-[#E8E4DC]">{ext.estimatedMarineGeneraLoss}</strong>
                </div>

                <div className="mt-4 space-y-2.5 text-xs leading-relaxed text-[#A39E93]">
                  <p>
                    <strong className="text-[#6EB594]">Established Findings:</strong>{' '}
                    {ext.establishedFindings}
                  </p>
                  <p>
                    <strong className="text-[#C89B54]">Continuing Scientific Debates:</strong>{' '}
                    {ext.continuingDebates}
                  </p>
                  <p>
                    <strong className="text-[#E8E4DC]">Subsequent Evolutionary Radiation:</strong>{' '}
                    {ext.subsequentEvolution}
                  </p>
                </div>

                <div className="mt-4">
                  <ReferenceList referenceIds={ext.referenceIds} />
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
