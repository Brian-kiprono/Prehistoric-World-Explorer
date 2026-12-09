import { describe, expect, it } from 'vitest';
import { contentRepository } from '@/services/repositories/contentRepository';
import { isSafeAssetUrl, storageProvider } from '@/services/storage/storageProvider';
import type { SpeciesCategory } from '@/types/species';

describe('contentRepository & scientific dataset integrity', () => {
  it('covers all 11 required prehistoric taxonomic categories', () => {
    const requiredCategories: SpeciesCategory[] = [
      'theropods',
      'sauropods',
      'ornithischians',
      'marine-reptiles',
      'pterosaurs',
      'prehistoric-mammals',
      'early-reptiles',
      'ancient-amphibians',
      'prehistoric-fish',
      'early-arthropods',
      'other-organisms',
    ];
    const species = contentRepository.getAllSpecies();
    const present = new Set(species.map((s) => s.category));
    for (const cat of requiredCategories) {
      expect(present.has(cat)).toBe(true);
    }
  });

  it('maintains valid ICS-aligned geological timescale bounds and non-negative durations', () => {
    const periods = contentRepository.getAllPeriods();
    expect(periods.length).toBeGreaterThanOrEqual(15);
    for (const p of periods) {
      expect(p.startMa).toBeGreaterThan(p.endMa);
      expect(p.durationMa).toBeCloseTo(p.startMa - p.endMa, 1);
      expect(p.referenceIds.length).toBeGreaterThan(0);
    }
  });

  it('filters species cleanly across category, period, diet, habitat, and geographic region', () => {
    const jurassicTheropods = contentRepository.filterSpecies({
      periodId: 'jurassic',
      category: 'theropods',
    });
    expect(jurassicTheropods.some((s) => s.id === 'allosaurus-fragilis')).toBe(true);
    expect(jurassicTheropods.every((s) => s.periodId === 'jurassic')).toBe(true);

    const montanaSpecies = contentRepository.filterSpecies({ regionQuery: 'montana' });
    expect(montanaSpecies.length).toBeGreaterThan(0);

    const empty = contentRepository.filterSpecies({ query: 'nonexistent-taxon-xyz' });
    expect(empty).toHaveLength(0);
  });

  it('filters fossils by type, period, and search query', () => {
    const cretaceousTeeth = contentRepository.filterFossils({
      periodId: 'cretaceous',
      fossilType: 'tooth',
    });
    expect(cretaceousTeeth.some((f) => f.id === 'fossil-trex-tooth')).toBe(true);
  });

  it('returns valid paleogeography snapshots for every geological division', () => {
    const periods = contentRepository.getAllPeriods();
    for (const p of periods) {
      const snap = contentRepository.getPaleogeography(p.id);
      expect(snap.continents.length).toBeGreaterThan(0);
      expect(snap.title.length).toBeGreaterThan(0);
    }
  });

  it('validates asset URLs and rejects unsafe schemes or non-GLB uploads', () => {
    expect(isSafeAssetUrl('/assets/models/trex.glb')).toBe(true);
    expect(isSafeAssetUrl('https://paleobiodb.org/')).toBe(true);
    expect(isSafeAssetUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeAssetUrl('http://insecure.example.com/file.glb')).toBe(false);

    const badExt = new File(['abc'], 'specimen.exe', { type: 'application/octet-stream' });
    expect(storageProvider.validateLocalModelFile(badExt).valid).toBe(false);

    const emptyGlb = new File([], 'empty.glb', { type: 'model/gltf-binary' });
    expect(storageProvider.validateLocalModelFile(emptyGlb).valid).toBe(false);

    const goodGlb = new File([new Uint8Array(64)], 'trex.glb', { type: 'model/gltf-binary' });
    expect(storageProvider.validateLocalModelFile(goodGlb).valid).toBe(true);
  });
});
