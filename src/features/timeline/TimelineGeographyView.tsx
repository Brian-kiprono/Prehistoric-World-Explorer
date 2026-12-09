import { useState } from 'react';
import { Globe, Layers, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { ReferenceList } from '@/components/ui/ScientificMetadata';
import { contentRepository } from '@/services/repositories/contentRepository';
import { useExplorerStore } from '@/stores/useExplorerStore';
import type { EnvironmentBiomeId } from '@/types/environments';

export function TimelineGeographyView() {
  const selectedPeriodId = useExplorerStore((s) => s.selectedPeriodId);
  const selectPeriod = useExplorerStore((s) => s.selectPeriod);
  const selectSpecies = useExplorerStore((s) => s.selectSpecies);
  const selectBiome = useExplorerStore((s) => s.selectBiome);
  const setSection = useExplorerStore((s) => s.setSection);

  const [proportionalScale, setProportionalScale] = useState(false);
  const [mapZoom, setMapZoom] = useState(1);
  const [mapPan, setMapPan] = useState({ x: 0, y: 0 });
  const [showModernCompare, setShowModernCompare] = useState(false);
  const [selectedRegionId, setSelectedRegionId] = useState<string | null>(null);

  const periods = contentRepository.getAllPeriods();
  const activePeriod = contentRepository.getPeriodById(selectedPeriodId) ?? periods[10];
  const paleomap = contentRepository.getPaleogeography(activePeriod.id);
  const totalEarthMa = 4567;

  const selectedMarker =
    paleomap.fossilRegions.find((r) => r.id === selectedRegionId) ??
    paleomap.fossilRegions[0];

  const representativeSpecies = activePeriod.representativeSpeciesIds
    .map((id) => contentRepository.getSpeciesById(id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  return (
    <div className="mx-auto max-w-[1440px] space-y-10 px-4 py-8 sm:px-6">
      {/* Header & Scale Mode Switch */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E8E4DC]/12 pb-5">
        <div>
          <div className="text-xs text-[#C89B54]">Geological Time Machine & Paleogeography</div>
          <h1 className="font-display mt-1 text-3xl font-semibold text-[#E8E4DC] sm:text-4xl">
            Deep Time & Shifting Continents
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-[#A39E93]">
            Travel across 4.567 billion years of International Commission on Stratigraphy (ICS)
            divisions, examine climate and evolutionary milestones, and inspect continental drift.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] p-1 text-xs">
          <button
            type="button"
            onClick={() => setProportionalScale(false)}
            className={`rounded px-3 py-1.5 font-medium transition-colors ${
              !proportionalScale
                ? 'bg-[#C89B54] text-[#0F1114]'
                : 'text-[#A39E93] hover:text-[#E8E4DC]'
            }`}
          >
            Readable Intervals
          </button>
          <button
            type="button"
            onClick={() => setProportionalScale(true)}
            className={`rounded px-3 py-1.5 font-medium transition-colors ${
              proportionalScale
                ? 'bg-[#C89B54] text-[#0F1114]'
                : 'text-[#A39E93] hover:text-[#E8E4DC]'
            }`}
          >
            True Proportional Scale (4.56 Ga)
          </button>
        </div>
      </header>

      {/* Interactive Geological Timeline Strip */}
      <section aria-label="Geological timescale selector" className="rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] p-4">
        <div className="mb-2 flex items-center justify-between text-xs text-[#A39E93]">
          <span>4,567 Ma (Formation of Earth)</span>
          <span>
            {proportionalScale
              ? 'Proportional View: Precambrian spans ~88% of Earth history'
              : 'Readable View: Expanded Phanerozoic periods for inspection'}
          </span>
          <span>0 Ma (Present)</span>
        </div>

        <div className="flex w-full overflow-x-auto rounded border border-[#E8E4DC]/10 bg-[#0F1114]">
          {periods.map((p) => {
            const isSelected = p.id === activePeriod.id;
            const widthPct = proportionalScale
              ? Math.max((p.durationMa / totalEarthMa) * 100, 0.9)
              : p.divisionType === 'eon'
                ? 7.2
                : 6.53;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => selectPeriod(p.id, true)}
                style={{
                  width: proportionalScale ? `${widthPct}%` : undefined,
                  minWidth: proportionalScale ? undefined : '78px',
                  backgroundColor: isSelected ? p.colorHex : `${p.colorHex}55`,
                }}
                title={`${p.name} (${p.startMa}–${p.endMa} Ma)`}
                className={`flex flex-1 flex-col justify-between border-r border-[#0F1114] px-2 py-3 text-left transition-opacity hover:opacity-95 focus-visible:outline-2 focus-visible:outline-[#C89B54] ${
                  isSelected ? 'ring-2 ring-inset ring-[#E8E4DC]' : ''
                }`}
              >
                <span className="truncate text-xs font-semibold text-[#E8E4DC]">
                  {proportionalScale && widthPct < 2.2 ? p.name.slice(0, 3) : p.name}
                </span>
                <span className="font-mono-tabular mt-1 truncate text-[11px] text-[#E8E4DC]/80">
                  {p.startMa} Ma
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Selected Period Detail + Prehistoric World Map Split */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Period Scientific Profile */}
        <article className="rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] p-6 lg:col-span-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E8E4DC]/10 pb-4">
            <div>
              <div className="text-xs text-[#C89B54]">
                {activePeriod.eraName} · {activePeriod.divisionType === 'eon' ? 'Precambrian Eon' : 'Geological Period'}
              </div>
              <h2 className="font-display mt-1 text-3xl font-semibold text-[#E8E4DC]">
                {activePeriod.name}
              </h2>
              <div className="font-mono-tabular mt-1 text-xs text-[#A39E93]">
                {activePeriod.startMa} – {activePeriod.endMa} Ma · Duration: {activePeriod.durationMa.toFixed(1)} Myr
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                selectBiome(activePeriod.linkedEnvironmentId as EnvironmentBiomeId);
                setSection('world');
              }}
              className="rounded-md border border-[#C89B54]/45 bg-[#C89B54]/14 px-3.5 py-2 text-xs font-medium text-[#E8E4DC] hover:bg-[#C89B54]/24"
            >
              Explore 3D Ecosystem
            </button>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[#E8E4DC]">{activePeriod.summary}</p>
          <p className="mt-2 text-xs text-[#757066]">{activePeriod.dateUncertaintyNote}</p>

          <dl className="mt-5 space-y-4 text-xs leading-relaxed">
            <div>
              <dt className="font-semibold text-[#E8E4DC]">Climate & Atmosphere</dt>
              <dd className="mt-1 text-[#A39E93]">{activePeriod.climateCharacteristics}</dd>
            </div>
            <div>
              <dt className="font-semibold text-[#E8E4DC]">Major Geological Developments</dt>
              <dd className="mt-1">
                <ul className="list-disc space-y-1 pl-4 text-[#A39E93]">
                  {activePeriod.geologicalDevelopments.map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-[#E8E4DC]">Dominant Life & Evolutionary Milestones</dt>
              <dd className="mt-1 text-[#A39E93]">
                {activePeriod.dominantLifeForms.join(' · ')}
              </dd>
            </div>
          </dl>

          {activePeriod.epochs.length > 0 && (
            <div className="mt-5 border-t border-[#E8E4DC]/10 pt-4">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#E8E4DC]">
                <Layers className="h-3.5 w-3.5 text-[#C89B54]" aria-hidden="true" />
                <span>Subordinate Epochs</span>
              </div>
              <div className="mt-2 space-y-2">
                {activePeriod.epochs.map((ep) => (
                  <div
                    key={ep.id}
                    className="rounded border border-[#E8E4DC]/10 bg-[#1E2229] px-3 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between font-medium text-[#E8E4DC]">
                      <span>{ep.name}</span>
                      <span className="font-mono-tabular text-[#A39E93]">
                        {ep.startMa}–{ep.endMa} Ma
                      </span>
                    </div>
                    <p className="mt-0.5 text-[#A39E93]">{ep.summary}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {representativeSpecies.length > 0 && (
            <div className="mt-5 border-t border-[#E8E4DC]/10 pt-4">
              <div className="text-xs font-semibold text-[#E8E4DC]">
                Representative Organisms ({representativeSpecies.length})
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {representativeSpecies.map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => selectSpecies(sp.id, true)}
                    className="rounded border border-[#E8E4DC]/15 bg-[#1E2229] px-3 py-1.5 text-xs text-[#E8E4DC] hover:border-[#C89B54]"
                  >
                    {sp.commonName}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-5">
            <ReferenceList referenceIds={activePeriod.referenceIds} />
          </div>
        </article>

        {/* Right: Interactive Ancient Earth Paleogeography Map */}
        <section className="rounded-lg border border-[#E8E4DC]/12 bg-[#16191E] p-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#E8E4DC]/10 pb-4">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-[#C89B54]">
                <Globe className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Interactive Paleogeography · {activePeriod.continentalConfiguration}</span>
              </div>
              <h2 className="font-display mt-1 text-2xl font-semibold text-[#E8E4DC]">
                {paleomap.title}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => setShowModernCompare((v) => !v)}
                className={`rounded border px-2.5 py-1.5 ${
                  showModernCompare
                    ? 'border-[#C89B54] bg-[#C89B54]/15 text-[#E8E4DC]'
                    : 'border-[#E8E4DC]/15 text-[#A39E93] hover:text-[#E8E4DC]'
                }`}
              >
                {showModernCompare ? 'Hide Modern Outlines' : 'Compare Modern'}
              </button>
              <button
                type="button"
                aria-label="Zoom in map"
                onClick={() => setMapZoom((z) => Math.min(2.2, z + 0.25))}
                className="rounded border border-[#E8E4DC]/15 p-1.5 text-[#A39E93] hover:text-[#E8E4DC]"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Zoom out map"
                onClick={() => setMapZoom((z) => Math.max(1, z - 0.25))}
                className="rounded border border-[#E8E4DC]/15 p-1.5 text-[#A39E93] hover:text-[#E8E4DC]"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Reset map view"
                onClick={() => {
                  setMapZoom(1);
                  setMapPan({ x: 0, y: 0 });
                }}
                className="rounded border border-[#E8E4DC]/15 p-1.5 text-[#A39E93] hover:text-[#E8E4DC]"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[#A39E93]">
            {paleomap.reconstructionNote}
          </p>

          {/* Interactive SVG Equirectangular Map */}
          <div className="mt-4 overflow-hidden rounded-md border border-[#E8E4DC]/12 bg-[#112536]">
            <svg
              viewBox="0 0 1000 500"
              role="img"
              aria-label={`Simplified ancient Earth map for ${paleomap.title}`}
              className="h-72 w-full sm:h-88"
            >
              <g
                transform={`translate(${500 + mapPan.x}, ${250 + mapPan.y}) scale(${mapZoom}) translate(-500, -250)`}
              >
                {/* Latitude / Longitude reference grid */}
                {[125, 250, 375].map((y) => (
                  <line
                    key={y}
                    x1={0}
                    y1={y}
                    x2={1000}
                    y2={y}
                    stroke="rgba(232,228,220,0.08)"
                    strokeDasharray={y === 250 ? undefined : '4 4'}
                  />
                ))}
                {[250, 500, 750].map((x) => (
                  <line
                    key={x}
                    x1={x}
                    y1={0}
                    x2={x}
                    y2={500}
                    stroke="rgba(232,228,220,0.06)"
                  />
                ))}

                {/* Optional ghosted modern continental outlines for comparison */}
                {showModernCompare && (
                  <g fill="none" stroke="rgba(232,228,220,0.28)" strokeWidth="1.5" strokeDasharray="4 4">
                    <polygon points="120,80 340,75 310,210 220,250 135,195" />
                    <polygon points="240,260 345,285 320,430 260,440 235,330" />
                    <polygon points="450,80 880,75 855,225 640,250 445,195" />
                    <polygon points="450,225 575,240 565,385 495,405 435,305" />
                    <polygon points="755,315 860,325 850,405 750,395" />
                  </g>
                )}

                {/* Ancient Continents */}
                {paleomap.continents.map((c) => {
                  const pts = c.polygon.map(([x, y]) => `${x},${y}`).join(' ');
                  const cx = c.polygon.reduce((acc, p) => acc + p[0], 0) / c.polygon.length;
                  const cy = c.polygon.reduce((acc, p) => acc + p[1], 0) / c.polygon.length;
                  return (
                    <g key={c.id}>
                      <polygon
                        points={pts}
                        fill={c.fillHex}
                        stroke="rgba(232,228,220,0.35)"
                        strokeWidth="1.5"
                      />
                      <text
                        x={cx}
                        y={cy}
                        textAnchor="middle"
                        fill="#E8E4DC"
                        fontSize="13"
                        fontWeight="600"
                      >
                        {c.name}
                      </text>
                    </g>
                  );
                })}

                {/* Ancient Oceans */}
                {paleomap.oceans.map((oc) => (
                  <text
                    key={oc.id}
                    x={oc.x}
                    y={oc.y}
                    textAnchor="middle"
                    fill="#89B4D8"
                    fontSize="12"
                    fontStyle="italic"
                  >
                    {oc.name}
                  </text>
                ))}

                {/* Fossil Region Markers (Regional Provenance, Not Exact GPS) */}
                {paleomap.fossilRegions.map((reg) => {
                  const active = selectedMarker?.id === reg.id;
                  return (
                    <g
                      key={reg.id}
                      className="cursor-pointer"
                      onClick={() => setSelectedRegionId(reg.id)}
                    >
                      <circle
                        cx={reg.x}
                        cy={reg.y}
                        r={active ? 10 : 7}
                        fill="#C89B54"
                        stroke="#0F1114"
                        strokeWidth="2"
                      />
                      <text
                        x={reg.x}
                        y={reg.y - 14}
                        textAnchor="middle"
                        fill="#E8E4DC"
                        fontSize="11"
                      >
                        {reg.name}
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>

          {/* Pan buttons for keyboard & touch accessibility */}
          <div className="mt-2 flex items-center justify-between text-xs text-[#757066]">
            <span>Simplified educational paleocontinental reconstruction</span>
            <div className="flex gap-1">
              <button
                type="button"
                onClick={() => setMapPan((p) => ({ ...p, x: p.x + 30 }))}
                className="rounded border border-[#E8E4DC]/12 px-2 py-0.5 text-[#A39E93] hover:text-[#E8E4DC]"
              >
                Pan West
              </button>
              <button
                type="button"
                onClick={() => setMapPan((p) => ({ ...p, x: p.x - 30 }))}
                className="rounded border border-[#E8E4DC]/12 px-2 py-0.5 text-[#A39E93] hover:text-[#E8E4DC]"
              >
                Pan East
              </button>
            </div>
          </div>

          {/* Selected Fossil Basin Card */}
          {selectedMarker && (
            <div className="mt-4 rounded-md border border-[#E8E4DC]/10 bg-[#1E2229] p-4 text-xs">
              <div className="font-semibold text-[#C89B54]">
                Fossil Basin Region: {selectedMarker.name}
              </div>
              <div className="mt-1 text-[#E8E4DC]">Formation: {selectedMarker.formation}</div>
              <p className="mt-1 text-[#A39E93]">{selectedMarker.regionNote}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {selectedMarker.speciesIds.map((id) => {
                  const sp = contentRepository.getSpeciesById(id);
                  if (!sp) return null;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => selectSpecies(id, true)}
                      className="rounded border border-[#E8E4DC]/15 bg-[#16191E] px-2.5 py-1 text-[#E8E4DC] hover:border-[#C89B54]"
                    >
                      Inspect {sp.commonName}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-5">
            <ReferenceList referenceIds={paleomap.referenceIds} />
          </div>
        </section>
      </div>
    </div>
  );
}
