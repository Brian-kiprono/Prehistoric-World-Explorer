import { useEffect, useMemo, useRef, useState } from 'react';
import { Bookmark, CheckCircle2, Hammer, Layers, Microscope, NotebookPen } from 'lucide-react';
import { ReferenceList } from '@/components/ui/ScientificMetadata';
import {
  mountSpecimenInspector,
  type SpecimenInspectorController,
} from '@/scene/inspection/specimenViewerEngine';
import { contentRepository } from '@/services/repositories/contentRepository';
import { useExplorerStore } from '@/stores/useExplorerStore';
import type { FossilType } from '@/types/fossils';
import type { PeriodId } from '@/types/geology';

type LabTab = 'excavation' | 'archive' | 'strata' | 'notebook';

const FOSSIL_TYPE_OPTIONS: Array<{ value: FossilType | 'all'; label: string }> = [
  { value: 'all', label: 'All Fossil Types' },
  { value: 'skull', label: 'Skulls & Jaws' },
  { value: 'tooth', label: 'Teeth' },
  { value: 'vertebrae', label: 'Vertebrae & Spines' },
  { value: 'skeleton', label: 'Skeletal Plates & Slabs' },
  { value: 'footprint', label: 'Footprints & Trackways' },
  { value: 'egg', label: 'Eggs & Clutches' },
  { value: 'plant', label: 'Plant Compressions' },
  { value: 'marine-fossil', label: 'Marine Invertebrates' },
  { value: 'amber-inclusion', label: 'Amber Inclusions' },
];

export function PaleontologyLabView() {
  const fossilMountRef = useRef<HTMLDivElement | null>(null);
  const fossilCtrlRef = useRef<SpecimenInspectorController | null>(null);

  const selectedFossilId = useExplorerStore((s) => s.selectedFossilId);
  const activeTab = useExplorerStore((s) => s.activeLabTab);
  const setActiveTab = useExplorerStore((s) => s.setLabTab);
  const collection = useExplorerStore((s) => s.collection);
  const preferences = useExplorerStore((s) => s.preferences);
  const webglError = useExplorerStore((s) => s.webglError);
  const selectFossil = useExplorerStore((s) => s.selectFossil);
  const selectSpecies = useExplorerStore((s) => s.selectSpecies);
  const selectPeriod = useExplorerStore((s) => s.selectPeriod);
  const toggleSaveFossil = useExplorerStore((s) => s.toggleSaveFossil);
  const markExcavationComplete = useExplorerStore((s) => s.markExcavationComplete);
  const setSection = useExplorerStore((s) => s.setSection);
  const setWebglError = useExplorerStore((s) => s.setWebglError);

  // Excavation state
  const sites = contentRepository.getExcavationSites();
  const [activeSiteId, setActiveSiteId] = useState(sites[0].id);
  const activeSite = sites.find((s) => s.id === activeSiteId) ?? sites[0];
  const [cellDepths, setCellDepths] = useState<Record<string, number>>({});
  const [identifiedPieceIds, setIdentifiedPieceIds] = useState<string[]>([]);

  // Fossil Archive filters
  const [fossilQuery, setFossilQuery] = useState('');
  const [fossilPeriod, setFossilPeriod] = useState<PeriodId | 'all'>('all');
  const [fossilType, setFossilType] = useState<FossilType | 'all'>('all');

  // Stratigraphic column state
  const strata = contentRepository.getStratigraphicColumn();
  const [selectedStratumId, setSelectedStratumId] = useState(strata[1].id);
  const activeStratum = strata.find((s) => s.id === selectedStratumId) ?? strata[0];

  const allFossils = contentRepository.getAllFossils();
  const activeFossil =
    contentRepository.getFossilById(selectedFossilId) ?? allFossils[0];
  const filteredFossils = useMemo(
    () =>
      contentRepository.filterFossils({
        query: fossilQuery,
        periodId: fossilPeriod,
        fossilType,
      }),
    [fossilQuery, fossilPeriod, fossilType],
  );

  // Switch to archive automatically if user navigated here via a specific fossil link
  useEffect(() => {
    setIdentifiedPieceIds([]);
    setCellDepths({});
  }, [activeSiteId]);

  useEffect(() => {
    if (activeTab !== 'archive' || preferences.non3dMode || webglError || !fossilMountRef.current) {
      return;
    }
    let disposed = false;
    let ctrl: SpecimenInspectorController | null = null;

    void mountSpecimenInspector({
      container: fossilMountRef.current,
      fossil: activeFossil,
      quality: preferences.quality,
      onError: (msg) => {
        if (!disposed) setWebglError(msg);
      },
    }).then((c) => {
      if (disposed) {
        c.dispose();
        return;
      }
      ctrl = c;
      fossilCtrlRef.current = c;
    });

    return () => {
      disposed = true;
      ctrl?.dispose();
      fossilCtrlRef.current = null;
    };
  }, [activeTab, activeFossil, preferences.quality, preferences.non3dMode, webglError, setWebglError]);

  const handleBrushCell = (row: number, col: number) => {
    const key = `${row}-${col}`;
    const current = cellDepths[key] ?? 0;
    const next = Math.min(3, current + 1);
    setCellDepths((prev) => ({ ...prev, [key]: next }));
  };

  const uncoveredPieces = activeSite.pieces.filter((piece) => {
    const key = `${piece.gridCell[0]}-${piece.gridCell[1]}`;
    return (cellDepths[key] ?? 0) >= piece.depthLayer;
  });

  const handleIdentifyPiece = (pieceId: string) => {
    if (identifiedPieceIds.includes(pieceId)) return;
    const next = [...identifiedPieceIds, pieceId];
    setIdentifiedPieceIds(next);
    if (next.length === activeSite.pieces.length) {
      markExcavationComplete(activeSite.id);
    }
  };

  const siteCompleted =
    collection.completedExcavationSiteIds.includes(activeSite.id) ||
    identifiedPieceIds.length === activeSite.pieces.length;

  const isFossilSaved = collection.savedFossilIds.includes(activeFossil.id);
  const periods = contentRepository.getAllPeriods().filter((p) => p.divisionType === 'period');

  return (
    <div className="mx-auto max-w-[1440px] space-y-8 px-4 py-8 sm:px-6">
      {/* Header & Lab Sub-Tabs */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E8E4DC]/12 pb-5">
        <div>
          <div className="text-xs text-[#C89B54]">Paleontology Research Laboratory</div>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#E8E4DC] sm:text-4xl">
            Excavation, Stratigraphy & Fossil Archive
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#A39E93]">
            Practice layer-by-layer matrix brushing, examine 3D fossilized teeth and armor plates,
            explore rock strata, and review your local field notebook.
          </p>
        </div>

        <nav aria-label="Laboratory tools" className="flex flex-wrap gap-1.5 rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] p-1 text-xs">
          {(
            [
              { id: 'excavation', label: 'Simulated Excavation', icon: Hammer },
              { id: 'archive', label: 'Fossil Archive', icon: Microscope },
              { id: 'strata', label: 'Stratigraphic Column', icon: Layers },
              { id: 'notebook', label: `Field Notebook (${collection.savedSpeciesIds.length + collection.savedFossilIds.length})`, icon: NotebookPen },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded px-3 py-1.5 font-medium transition-colors ${
                  active
                    ? 'bg-[#C89B54] text-[#0F1114]'
                    : 'text-[#A39E93] hover:text-[#E8E4DC]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* TAB 1: SIMULATED EXCAVATION */}
      {activeTab === 'excavation' && (
        <section className="space-y-6">
          {/* Site Switcher + Explicit Educational Simulation Notice */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#C89B54]/30 bg-[#16191E] p-4">
            <div className="max-w-2xl text-xs leading-relaxed text-[#A39E93]">
              <strong className="text-[#C89B54]">Simulated Educational Activity: </strong>
              {activeSite.educationalDisclaimer}
            </div>
            <div className="flex flex-wrap gap-2">
              {sites.map((site) => {
                const done = collection.completedExcavationSiteIds.includes(site.id);
                return (
                  <button
                    key={site.id}
                    type="button"
                    onClick={() => setActiveSiteId(site.id)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                      site.id === activeSiteId
                        ? 'border-[#C89B54] bg-[#C89B54]/18 text-[#E8E4DC]'
                        : 'border-[#E8E4DC]/12 bg-[#1E2229] text-[#A39E93] hover:text-[#E8E4DC]'
                    }`}
                  >
                    {site.name.split(':')[0]} {done ? '✓' : ''}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-8 lg:grid-cols-12">
            {/* Left: Interactive 4x3 Excavation Grid */}
            <div className="rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] p-6 lg:col-span-7">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E8E4DC]/10 pb-4">
                <div>
                  <div className="text-xs text-[#C89B54]">
                    {activeSite.formationName} · {activeSite.ageLabel}
                  </div>
                  <h2 className="font-display mt-1 text-2xl font-semibold text-[#E8E4DC]">
                    {activeSite.name}
                  </h2>
                  <p className="mt-1 text-xs text-[#A39E93]">
                    Click each meter-square grid unit repeatedly to brush away sediment layers 1 → 2 → 3
                    and uncover preserved fossil elements.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCellDepths({});
                    setIdentifiedPieceIds([]);
                  }}
                  className="rounded border border-[#E8E4DC]/15 px-3 py-1.5 text-xs text-[#A39E93] hover:text-[#E8E4DC]"
                >
                  Reset Dig Grid
                </button>
              </div>

              {/* 4x3 Interactive Matrix Grid */}
              <div className="mt-5 grid grid-cols-4 gap-3">
                {[0, 1, 2, 3].map((row) =>
                  [0, 1, 2].map((col) => {
                    const key = `${row}-${col}`;
                    const brushedDepth = cellDepths[key] ?? 0;
                    const layerMeta =
                      activeSite.sedimentLayers[Math.min(brushedDepth, 2)];
                    const pieceHere = activeSite.pieces.find(
                      (p) => p.gridCell[0] === row && p.gridCell[1] === col,
                    );
                    const pieceRevealed = pieceHere && brushedDepth >= pieceHere.depthLayer;
                    const pieceCataloged =
                      pieceHere && identifiedPieceIds.includes(pieceHere.id);

                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => handleBrushCell(row, col)}
                        style={{
                          backgroundColor: pieceRevealed
                            ? '#27231D'
                            : layerMeta.colorHex,
                        }}
                        className={`flex min-h-[96px] flex-col justify-between rounded-md border p-3 text-left transition-transform active:scale-[0.98] ${
                          pieceCataloged
                            ? 'border-[#3D6B59]'
                            : pieceRevealed
                              ? 'border-[#C89B54]'
                              : 'border-[#E8E4DC]/20 hover:border-[#E8E4DC]/45'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] text-[#E8E4DC]/80">
                          <span className="font-mono-tabular">
                            Sq {row + 1}-{col + 1}
                          </span>
                          <span className="font-mono-tabular">L{brushedDepth}/3</span>
                        </div>
                        {pieceRevealed ? (
                          <div className="text-xs font-semibold text-[#C89B54]">
                            {pieceCataloged ? 'Cataloged ✓' : 'Fossil Exposed'}
                          </div>
                        ) : (
                          <div className="text-[11px] text-[#E8E4DC]/75">
                            {brushedDepth === 3 ? 'Bedrock Cleared' : 'Brush Matrix'}
                          </div>
                        )}
                      </button>
                    );
                  }),
                )}
              </div>

              {/* Sediment Horizon Legend */}
              <div className="mt-5 grid gap-2 sm:grid-cols-3">
                {activeSite.sedimentLayers.map((layer) => (
                  <div
                    key={layer.layerNumber}
                    className="rounded border border-[#E8E4DC]/10 bg-[#1E2229] p-3 text-xs"
                  >
                    <div className="flex items-center gap-2 font-medium text-[#E8E4DC]">
                      <span
                        className="inline-block h-3 w-3 rounded-sm"
                        style={{ backgroundColor: layer.colorHex }}
                      />
                      <span>
                        Layer {layer.layerNumber}: {layer.rockName}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#A39E93]">{layer.description}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Right: Exposed Specimen Identification & Assembly */}
            <aside className="space-y-5 rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] p-6 lg:col-span-5">
              <div>
                <div className="text-xs font-semibold tracking-wider text-[#A39E93]">
                  Skeletal Recovery Checklist ({identifiedPieceIds.length} / {activeSite.pieces.length})
                </div>
                <p className="mt-1 text-xs text-[#A39E93]">{activeSite.scientificContext}</p>
              </div>

              <div className="space-y-2.5">
                {activeSite.pieces.map((piece) => {
                  const exposed = uncoveredPieces.some((u) => u.id === piece.id);
                  const cataloged = identifiedPieceIds.includes(piece.id);
                  return (
                    <div
                      key={piece.id}
                      className={`rounded-md border p-3.5 text-xs ${
                        cataloged
                          ? 'border-[#3D6B59] bg-[#3D6B59]/12'
                          : exposed
                            ? 'border-[#C89B54]/45 bg-[#1E2229]'
                            : 'border-[#E8E4DC]/10 bg-[#12151A]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-semibold text-[#E8E4DC]">
                            {exposed ? piece.name : `Unexcavated Element (Grid ${piece.gridCell[0] + 1}-${piece.gridCell[1] + 1}, Layer ${piece.depthLayer})`}
                          </div>
                          <div className="mt-0.5 text-[#A39E93]">
                            {exposed ? piece.anatomicalRole : 'Brush sediment matrix to expose bone'}
                          </div>
                        </div>
                        {exposed && !cataloged && (
                          <button
                            type="button"
                            onClick={() => handleIdentifyPiece(piece.id)}
                            className="shrink-0 rounded bg-[#C89B54] px-2.5 py-1 font-medium text-[#0F1114] hover:bg-[#D4AD6E]"
                          >
                            Catalog Bone
                          </button>
                        )}
                        {cataloged && (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#6EB594]" aria-hidden="true" />
                        )}
                      </div>
                      {exposed && (
                        <p className="mt-2 text-[#A39E93]">{piece.identificationHint}</p>
                      )}
                    </div>
                  );
                })}
              </div>

              {siteCompleted && (
                <div className="rounded-md border border-[#3D6B59] bg-[#3D6B59]/18 p-4 text-xs">
                  <div className="font-semibold text-[#E8E4DC]">
                    Quarry Horizon Catalog Complete
                  </div>
                  <p className="mt-1 text-[#A39E93]">
                    All key skeletal elements from this horizon have been uncovered and recorded in
                    your Field Notebook.
                  </p>
                  <button
                    type="button"
                    onClick={() => selectSpecies(activeSite.targetSpeciesId, true)}
                    className="mt-3 rounded border border-[#C89B54]/45 bg-[#C89B54]/14 px-3 py-1.5 font-medium text-[#E8E4DC]"
                  >
                    Inspect Full 3D Organism
                  </button>
                </div>
              )}

              <ReferenceList referenceIds={activeSite.referenceIds} />
            </aside>
          </div>
        </section>
      )}

      {/* TAB 2: FOSSIL ARCHIVE & 3D FOSSIL INSPECTOR */}
      {activeTab === 'archive' && (
        <section className="space-y-8">
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Left: 3D Fossil Viewer */}
            <div className="rounded-lg border border-[#E8E4DC]/12 bg-[#14171C] lg:col-span-6">
              {preferences.non3dMode || webglError ? (
                <div className="flex min-h-[380px] flex-col justify-between p-6">
                  <div>
                    <div className="text-xs text-[#C89B54]">{activeFossil.accessionNumber}</div>
                    <h2 className="font-display mt-1 text-2xl font-semibold text-[#E8E4DC]">
                      {activeFossil.name}
                    </h2>
                    <p className="mt-2 text-xs text-[#A39E93]">
                      {activeFossil.preservationProcess}
                    </p>
                  </div>
                  <div className="text-xs text-[#757066]">
                    Dimensions: {activeFossil.dimensionsSummary}
                  </div>
                </div>
              ) : (
                <div className="relative h-[400px] w-full">
                  <div ref={fossilMountRef} className="h-full w-full" />
                  <div className="pointer-events-none absolute top-3 left-3 rounded bg-[#0F1114]/90 px-3 py-1.5 text-xs text-[#E8E4DC]">
                    {activeFossil.accessionNumber} · Drag to rotate 3D fossil
                  </div>
                </div>
              )}
            </div>

            {/* Right: Fossil Scientific Dossier */}
            <article className="space-y-4 rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] p-6 lg:col-span-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E8E4DC]/10 pb-4">
                <div>
                  <div className="font-mono-tabular text-xs text-[#C89B54]">
                    {activeFossil.accessionNumber} · {activeFossil.geologicalAgeLabel}
                  </div>
                  <h2 className="font-display mt-1 text-2xl font-semibold text-[#E8E4DC]">
                    {activeFossil.name}
                  </h2>
                  <div className="mt-1 text-xs text-[#A39E93]">
                    Organism: <em>{activeFossil.associatedOrganismName}</em>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleSaveFossil(activeFossil.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium ${
                    isFossilSaved
                      ? 'border-[#C89B54] bg-[#C89B54]/18 text-[#E8E4DC]'
                      : 'border-[#E8E4DC]/15 bg-[#1E2229] text-[#A39E93] hover:text-[#E8E4DC]'
                  }`}
                >
                  <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                  {isFossilSaved ? 'Saved' : 'Bookmark Fossil'}
                </button>
              </div>

              <dl className="space-y-3 text-xs leading-relaxed">
                <div>
                  <dt className="font-semibold text-[#E8E4DC]">Discovery Region & Formation</dt>
                  <dd className="text-[#A39E93]">
                    {activeFossil.discoveryLocation} ({activeFossil.geologicalFormation})
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#E8E4DC]">Preservation Process</dt>
                  <dd className="text-[#A39E93]">{activeFossil.preservationProcess}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#E8E4DC]">Dimensions</dt>
                  <dd className="font-mono-tabular text-[#E8E4DC]">
                    {activeFossil.dimensionsSummary}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#E8E4DC]">Scientific Significance</dt>
                  <dd className="text-[#A39E93]">{activeFossil.scientificSignificance}</dd>
                </div>
              </dl>

              {activeFossil.associatedSpeciesId && (
                <button
                  type="button"
                  onClick={() => selectSpecies(activeFossil.associatedSpeciesId!, true)}
                  className="rounded-md border border-[#C89B54]/45 bg-[#C89B54]/14 px-3.5 py-2 text-xs font-medium text-[#E8E4DC]"
                >
                  Inspect 3D Species Reconstruction
                </button>
              )}

              <ReferenceList referenceIds={activeFossil.referenceIds} />
            </article>
          </div>

          {/* Fossil Filter Bar & Catalog */}
          <div className="space-y-4">
            <div className="grid gap-3 rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] p-4 text-xs sm:grid-cols-3">
              <input
                type="search"
                value={fossilQuery}
                onChange={(e) => setFossilQuery(e.target.value)}
                placeholder="Search fossil name, accession, formation..."
                aria-label="Search fossil archive"
                className="rounded border border-[#E8E4DC]/15 bg-[#1E2229] px-3 py-2 text-[#E8E4DC] placeholder:text-[#757066]"
              />
              <select
                aria-label="Filter fossils by geological period"
                value={fossilPeriod}
                onChange={(e) => setFossilPeriod(e.target.value as PeriodId | 'all')}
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
                aria-label="Filter fossils by specimen type"
                value={fossilType}
                onChange={(e) => setFossilType(e.target.value as FossilType | 'all')}
                className="rounded border border-[#E8E4DC]/15 bg-[#1E2229] px-3 py-2 text-[#E8E4DC]"
              >
                {FOSSIL_TYPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {filteredFossils.length === 0 ? (
              <div className="rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] py-10 text-center">
                <p className="text-sm text-[#E8E4DC]">No fossils match these filters.</p>
                <button
                  type="button"
                  onClick={() => {
                    setFossilQuery('');
                    setFossilPeriod('all');
                    setFossilType('all');
                  }}
                  className="mt-3 rounded border border-[#C89B54]/45 px-3 py-1.5 text-xs text-[#E8E4DC]"
                >
                  Reset Fossil Filters
                </button>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {filteredFossils.map((fos) => (
                  <button
                    key={fos.id}
                    type="button"
                    onClick={() => selectFossil(fos.id, false)}
                    className={`flex flex-col items-start rounded-lg border p-4 text-left transition-colors ${
                      fos.id === activeFossil.id
                        ? 'border-[#C89B54] bg-[#1E2229]'
                        : 'border-[#E8E4DC]/12 bg-[#16191E] hover:border-[#E8E4DC]/30'
                    }`}
                  >
                    <span className="font-mono-tabular text-xs text-[#C89B54]">
                      {fos.accessionNumber} · {fos.fossilType}
                    </span>
                    <span className="font-display mt-1 text-xl font-semibold text-[#E8E4DC]">
                      {fos.name}
                    </span>
                    <span className="mt-1 text-xs text-[#A39E93]">
                      {fos.geologicalFormation} · {fos.geologicalAgeLabel}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 3: STRATIGRAPHIC COLUMN */}
      {activeTab === 'strata' && (
        <section className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-2 rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] p-6 lg:col-span-6">
            <h2 className="font-display text-2xl font-semibold text-[#E8E4DC]">
              Interactive Stratigraphic Rock Column
            </h2>
            <p className="pb-2 text-xs text-[#A39E93]">
              Youngest horizons rest near the surface (top), while older Paleozoic strata lie deeper
              below in accordance with the Principle of Superposition.
            </p>
            {strata.map((layer) => {
              const selected = layer.id === activeStratum.id;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => setSelectedStratumId(layer.id)}
                  style={{ backgroundColor: layer.colorHex }}
                  className={`flex w-full items-center justify-between rounded-md border px-4 py-4 text-left transition-all ${
                    selected
                      ? 'border-[#E8E4DC] ring-2 ring-[#C89B54]'
                      : 'border-[#0F1114]/40 opacity-90 hover:opacity-100'
                  }`}
                >
                  <div>
                    <div className="text-sm font-semibold text-[#E8E4DC]">{layer.name}</div>
                    <div className="text-xs text-[#E8E4DC]/80">{layer.rockType}</div>
                  </div>
                  <span className="font-mono-tabular text-xs font-medium text-[#E8E4DC]">
                    {layer.depthLabel}
                  </span>
                </button>
              );
            })}
          </div>

          <aside className="space-y-4 rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] p-6 lg:col-span-6">
            <div className="text-xs text-[#C89B54]">Horizon Profile · {activeStratum.depthLabel}</div>
            <h3 className="font-display text-3xl font-semibold text-[#E8E4DC]">
              {activeStratum.name}
            </h3>
            <dl className="space-y-3 text-xs leading-relaxed">
              <div>
                <dt className="font-semibold text-[#E8E4DC]">Lithology</dt>
                <dd className="text-[#A39E93]">{activeStratum.rockType}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[#E8E4DC]">Depositional Environment</dt>
                <dd className="text-[#A39E93]">{activeStratum.environmentType}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[#E8E4DC]">Index & Diagnostic Fossils</dt>
                <dd className="text-[#A39E93]">{activeStratum.keyFossils.join(' · ')}</dd>
              </div>
              <div>
                <dt className="font-semibold text-[#E8E4DC]">Geochronological Notes</dt>
                <dd className="text-[#A39E93]">{activeStratum.notes}</dd>
              </div>
            </dl>
            <button
              type="button"
              onClick={() => {
                selectPeriod(activeStratum.periodId, true);
                setSection('timeline');
              }}
              className="rounded-md border border-[#C89B54]/45 bg-[#C89B54]/14 px-4 py-2 text-xs font-medium text-[#E8E4DC]"
            >
              Open {activeStratum.periodId} in Time Machine
            </button>
          </aside>
        </section>
      )}

      {/* TAB 4: LOCAL FIELD NOTEBOOK */}
      {activeTab === 'notebook' && (
        <section className="grid gap-6 md:grid-cols-2">
          <div className="rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] p-6">
            <h2 className="font-display text-2xl font-semibold text-[#E8E4DC]">
              Bookmarked Species ({collection.savedSpeciesIds.length})
            </h2>
            {collection.savedSpeciesIds.length === 0 ? (
              <p className="mt-3 text-xs text-[#A39E93]">
                No species bookmarked yet. Open any organism in the Species Atlas and click Save
                Specimen.
              </p>
            ) : (
              <div className="mt-4 space-y-2">
                {collection.savedSpeciesIds.map((id) => {
                  const sp = contentRepository.getSpeciesById(id);
                  if (!sp) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => selectSpecies(id, true)}
                      className="flex w-full items-center justify-between rounded border border-[#E8E4DC]/10 bg-[#1E2229] px-4 py-2.5 text-left text-xs hover:border-[#C89B54]"
                    >
                      <span className="font-medium text-[#E8E4DC]">{sp.commonName}</span>
                      <span className="text-[#C89B54]">{sp.geologicalAgeLabel}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] p-6">
            <h2 className="font-display text-2xl font-semibold text-[#E8E4DC]">
              Bookmarked Fossils ({collection.savedFossilIds.length})
            </h2>
            {collection.savedFossilIds.length === 0 ? (
              <p className="mt-3 text-xs text-[#A39E93]">
                No fossils bookmarked yet. Inspect any specimen in the Fossil Archive to save it
                locally in IndexedDB.
              </p>
            ) : (
              <div className="mt-4 space-y-2">
                {collection.savedFossilIds.map((id) => {
                  const fos = contentRepository.getFossilById(id);
                  if (!fos) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        selectFossil(id, false);
                        setActiveTab('archive');
                      }}
                      className="flex w-full items-center justify-between rounded border border-[#E8E4DC]/10 bg-[#1E2229] px-4 py-2.5 text-left text-xs hover:border-[#C89B54]"
                    >
                      <span className="font-medium text-[#E8E4DC]">{fos.name}</span>
                      <span className="font-mono-tabular text-[#C89B54]">
                        {fos.accessionNumber}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
