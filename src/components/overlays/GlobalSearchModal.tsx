import { useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { contentRepository } from '@/services/repositories/contentRepository';
import { useExplorerStore } from '@/stores/useExplorerStore';
import type { EnvironmentBiomeId } from '@/types/environments';

export function GlobalSearchModal() {
  const isOpen = useExplorerStore((s) => s.isSearchOpen);
  const setSearchOpen = useExplorerStore((s) => s.setSearchOpen);
  const selectSpecies = useExplorerStore((s) => s.selectSpecies);
  const selectFossil = useExplorerStore((s) => s.selectFossil);
  const selectPeriod = useExplorerStore((s) => s.selectPeriod);
  const selectBiome = useExplorerStore((s) => s.selectBiome);
  const selectMuseumWing = useExplorerStore((s) => s.selectMuseumWing);
  const setSection = useExplorerStore((s) => s.setSection);

  const [query, setQuery] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, setSearchOpen]);

  if (!isOpen) return null;

  const results = contentRepository.searchAll(query);
  const totalMatches =
    results.species.length +
    results.fossils.length +
    results.periods.length +
    results.environments.length +
    results.concepts.length +
    results.wings.length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Global Natural History Search"
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/75 p-4 pt-16 sm:pt-24"
    >
      <div className="w-full max-w-3xl overflow-hidden rounded-lg border border-[#E8E4DC]/16 bg-[#16191E] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-[#E8E4DC]/12 px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-[#C89B54]" aria-hidden="true" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dinosaurs, fossils, geological periods, formations, or concepts..."
            className="w-full bg-transparent text-sm text-[#E8E4DC] placeholder:text-[#757066] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs text-[#A39E93] hover:text-[#E8E4DC]"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            aria-label="Close search"
            onClick={() => setSearchOpen(false)}
            className="rounded p-1.5 text-[#A39E93] hover:bg-[#1E2229] hover:text-[#E8E4DC]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[65vh] space-y-6 overflow-y-auto p-5">
          {totalMatches === 0 ? (
            <div className="py-10 text-center">
              <p className="text-sm text-[#E8E4DC]">No matching records found for “{query}”.</p>
              <p className="mt-1 text-xs text-[#A39E93]">
                Try searching for a genus (Tyrannosaurus, Anomalocaris), period (Devonian, Jurassic),
                or formation (Morrison, Burgess Shale).
              </p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="mt-4 rounded-md border border-[#E8E4DC]/15 px-3 py-1.5 text-xs text-[#E8E4DC] hover:bg-[#1E2229]"
              >
                Reset Search
              </button>
            </div>
          ) : (
            <>
              {results.species.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold tracking-wider text-[#A39E93]">
                    Prehistoric Species ({results.species.length})
                  </h3>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {results.species.map((sp) => (
                      <button
                        key={sp.id}
                        type="button"
                        onClick={() => {
                          selectSpecies(sp.id, true);
                          setSearchOpen(false);
                        }}
                        className="flex flex-col items-start rounded-md border border-[#E8E4DC]/10 bg-[#1E2229] p-3 text-left transition-colors hover:border-[#C89B54]/45"
                      >
                        <span className="font-display text-base font-semibold text-[#E8E4DC]">
                          {sp.commonName}
                        </span>
                        <span className="mt-0.5 text-xs text-[#A39E93]">
                          <em>{sp.scientificName}</em> · {sp.periodId}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.fossils.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold tracking-wider text-[#A39E93]">
                    Fossil Archive ({results.fossils.length})
                  </h3>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {results.fossils.map((fos) => (
                      <button
                        key={fos.id}
                        type="button"
                        onClick={() => {
                          selectFossil(fos.id, true);
                          setSearchOpen(false);
                        }}
                        className="flex flex-col items-start rounded-md border border-[#E8E4DC]/10 bg-[#1E2229] p-3 text-left transition-colors hover:border-[#C89B54]/45"
                      >
                        <span className="text-sm font-medium text-[#E8E4DC]">{fos.name}</span>
                        <span className="font-mono-tabular mt-0.5 text-xs text-[#A39E93]">
                          {fos.accessionNumber} · {fos.geologicalFormation}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.periods.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold tracking-wider text-[#A39E93]">
                    Geological Time ({results.periods.length})
                  </h3>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {results.periods.map((per) => (
                      <button
                        key={per.id}
                        type="button"
                        onClick={() => {
                          selectPeriod(per.id, true);
                          setSection('timeline');
                          setSearchOpen(false);
                        }}
                        className="flex flex-col items-start rounded-md border border-[#E8E4DC]/10 bg-[#1E2229] p-3 text-left transition-colors hover:border-[#C89B54]/45"
                      >
                        <span className="text-sm font-medium text-[#E8E4DC]">{per.name}</span>
                        <span className="font-mono-tabular mt-0.5 text-xs text-[#A39E93]">
                          {per.startMa}–{per.endMa} Ma · {per.eraName}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {results.environments.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold tracking-wider text-[#A39E93]">
                    Prehistoric Ecosystems ({results.environments.length})
                  </h3>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {results.environments.map((env) => (
                      <button
                        key={env.id}
                        type="button"
                        onClick={() => {
                          selectBiome(env.id as EnvironmentBiomeId);
                          setSection('world');
                          setSearchOpen(false);
                        }}
                        className="flex flex-col items-start rounded-md border border-[#E8E4DC]/10 bg-[#1E2229] p-3 text-left transition-colors hover:border-[#C89B54]/45"
                      >
                        <span className="text-sm font-medium text-[#E8E4DC]">{env.name}</span>
                        <span className="mt-0.5 text-xs text-[#A39E93]">{env.ageLabel}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {(results.concepts.length > 0 || results.wings.length > 0) && (
                <div>
                  <h3 className="text-xs font-semibold tracking-wider text-[#A39E93]">
                    Museum Exhibitions & Earth Science ({results.concepts.length + results.wings.length})
                  </h3>
                  <div className="mt-2 grid gap-2 sm:grid-cols-2">
                    {results.wings.map((w) => (
                      <button
                        key={w.id}
                        type="button"
                        onClick={() => {
                          selectMuseumWing(w.id);
                          setSection('museum');
                          setSearchOpen(false);
                        }}
                        className="flex flex-col items-start rounded-md border border-[#E8E4DC]/10 bg-[#1E2229] p-3 text-left transition-colors hover:border-[#C89B54]/45"
                      >
                        <span className="text-sm font-medium text-[#E8E4DC]">{w.title}</span>
                        <span className="mt-0.5 text-xs text-[#A39E93]">{w.numberLabel} · {w.eraRangeLabel}</span>
                      </button>
                    ))}
                    {results.concepts.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setSection('museum');
                          setSearchOpen(false);
                        }}
                        className="flex flex-col items-start rounded-md border border-[#E8E4DC]/10 bg-[#1E2229] p-3 text-left transition-colors hover:border-[#C89B54]/45"
                      >
                        <span className="text-sm font-medium text-[#E8E4DC]">{c.title}</span>
                        <span className="mt-0.5 text-xs text-[#A39E93]">Earth Science Exhibition</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
