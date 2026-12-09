import { PREHISTORIC_ENVIRONMENTS } from '@/data/environments/environmentDatabase';
import { MUSEUM_WINGS } from '@/data/exhibitions/museumDatabase';
import { EXCAVATION_SITES, FOSSIL_DATABASE } from '@/data/fossils/fossilDatabase';
import {
  GEOLOGICAL_CONCEPTS,
  PHANEROZOIC_BIODIVERSITY_CURVE,
  STRATIGRAPHIC_COLUMN,
} from '@/data/geology/concepts';
import { getPaleogeographyForPeriod } from '@/data/geology/paleogeography';
import { EXTINCTION_EVENTS, GEOLOGICAL_PERIODS } from '@/data/geology/timescale';
import { SCIENTIFIC_REFERENCES } from '@/data/references/sources';
import { SPECIES_DATABASE } from '@/data/species/speciesDatabase';
import type { PrehistoricEnvironment } from '@/types/environments';
import type { MuseumWing, ScientificReference } from '@/types/exhibitions';
import type { ExcavationSite, FossilSpecimen, FossilType } from '@/types/fossils';
import type {
  BiodiversityDataPoint,
  ExtinctionEvent,
  GeologicalConcept,
  GeologicalPeriod,
  PaleogeographySnapshot,
  PeriodId,
  StratigraphicLayer,
} from '@/types/geology';
import type { DietType, PrehistoricSpecies, SpeciesCategory } from '@/types/species';

export interface SpeciesFilterCriteria {
  query?: string;
  periodId?: PeriodId | 'all';
  category?: SpeciesCategory | 'all';
  diet?: DietType | 'all';
  habitatId?: string | 'all';
  regionQuery?: string;
}

export interface FossilFilterCriteria {
  query?: string;
  periodId?: PeriodId | 'all';
  fossilType?: FossilType | 'all';
}

export interface GlobalSearchResult {
  species: PrehistoricSpecies[];
  fossils: FossilSpecimen[];
  periods: GeologicalPeriod[];
  environments: PrehistoricEnvironment[];
  concepts: GeologicalConcept[];
  wings: MuseumWing[];
}

export const contentRepository = {
  getAllPeriods(): GeologicalPeriod[] {
    return GEOLOGICAL_PERIODS;
  },

  getPeriodById(id: PeriodId): GeologicalPeriod | undefined {
    return GEOLOGICAL_PERIODS.find((p) => p.id === id);
  },

  getExtinctionEvents(): ExtinctionEvent[] {
    return EXTINCTION_EVENTS;
  },

  getPaleogeography(periodId: PeriodId): PaleogeographySnapshot {
    return getPaleogeographyForPeriod(periodId);
  },

  getGeologicalConcepts(): GeologicalConcept[] {
    return GEOLOGICAL_CONCEPTS;
  },

  getStratigraphicColumn(): StratigraphicLayer[] {
    return STRATIGRAPHIC_COLUMN;
  },

  getBiodiversityCurve(): BiodiversityDataPoint[] {
    return PHANEROZOIC_BIODIVERSITY_CURVE;
  },

  getAllSpecies(): PrehistoricSpecies[] {
    return SPECIES_DATABASE;
  },

  getSpeciesById(id: string): PrehistoricSpecies | undefined {
    return SPECIES_DATABASE.find((s) => s.id === id);
  },

  filterSpecies(criteria: SpeciesFilterCriteria): PrehistoricSpecies[] {
    const q = (criteria.query ?? '').trim().toLowerCase();
    const rq = (criteria.regionQuery ?? '').trim().toLowerCase();

    return SPECIES_DATABASE.filter((species) => {
      if (criteria.periodId && criteria.periodId !== 'all' && species.periodId !== criteria.periodId) {
        return false;
      }
      if (criteria.category && criteria.category !== 'all' && species.category !== criteria.category) {
        return false;
      }
      if (criteria.diet && criteria.diet !== 'all' && species.diet !== criteria.diet) {
        return false;
      }
      if (
        criteria.habitatId &&
        criteria.habitatId !== 'all' &&
        !species.habitatIds.includes(criteria.habitatId)
      ) {
        return false;
      }
      if (rq) {
        const matchesRegion = species.geographicalDistribution.some((reg) =>
          reg.toLowerCase().includes(rq),
        );
        if (!matchesRegion) return false;
      }
      if (q) {
        const haystack = [
          species.commonName,
          species.scientificName,
          species.taxonomy.clade,
          species.taxonomy.family,
          species.geologicalAgeLabel,
          species.habitatSummary,
          species.scientificSignificance,
          ...species.geographicalDistribution,
          ...species.distinguishingCharacteristics,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  },

  getAllFossils(): FossilSpecimen[] {
    return FOSSIL_DATABASE;
  },

  getFossilById(id: string): FossilSpecimen | undefined {
    return FOSSIL_DATABASE.find((f) => f.id === id);
  },

  filterFossils(criteria: FossilFilterCriteria): FossilSpecimen[] {
    const q = (criteria.query ?? '').trim().toLowerCase();
    return FOSSIL_DATABASE.filter((fossil) => {
      if (criteria.periodId && criteria.periodId !== 'all' && fossil.periodId !== criteria.periodId) {
        return false;
      }
      if (
        criteria.fossilType &&
        criteria.fossilType !== 'all' &&
        fossil.fossilType !== criteria.fossilType
      ) {
        return false;
      }
      if (q) {
        const haystack = [
          fossil.name,
          fossil.accessionNumber,
          fossil.associatedOrganismName,
          fossil.geologicalFormation,
          fossil.discoveryLocation,
          fossil.scientificSignificance,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  },

  getExcavationSites(): ExcavationSite[] {
    return EXCAVATION_SITES;
  },

  getAllEnvironments(): PrehistoricEnvironment[] {
    return PREHISTORIC_ENVIRONMENTS;
  },

  getEnvironmentById(id: string): PrehistoricEnvironment {
    return PREHISTORIC_ENVIRONMENTS.find((e) => e.id === id) ?? PREHISTORIC_ENVIRONMENTS[0];
  },

  getMuseumWings(): MuseumWing[] {
    return MUSEUM_WINGS;
  },

  getReferencesByIds(ids: string[]): ScientificReference[] {
    return ids
      .map((id) => SCIENTIFIC_REFERENCES.find((r) => r.id === id))
      .filter((r): r is ScientificReference => Boolean(r));
  },

  getAllReferences(): ScientificReference[] {
    return SCIENTIFIC_REFERENCES;
  },

  searchAll(rawQuery: string): GlobalSearchResult {
    const q = rawQuery.trim().toLowerCase();
    if (!q) {
      return {
        species: SPECIES_DATABASE.slice(0, 6),
        fossils: FOSSIL_DATABASE.slice(0, 4),
        periods: GEOLOGICAL_PERIODS.filter((p) => p.divisionType === 'period').slice(0, 4),
        environments: PREHISTORIC_ENVIRONMENTS.slice(0, 3),
        concepts: GEOLOGICAL_CONCEPTS.slice(0, 3),
        wings: MUSEUM_WINGS.slice(0, 3),
      };
    }

    return {
      species: this.filterSpecies({ query: q }),
      fossils: this.filterFossils({ query: q }),
      periods: GEOLOGICAL_PERIODS.filter((p) =>
        [p.name, p.eraName, p.summary, p.continentalConfiguration, ...p.dominantLifeForms]
          .join(' ')
          .toLowerCase()
          .includes(q),
      ),
      environments: PREHISTORIC_ENVIRONMENTS.filter((e) =>
        [e.name, e.subtitle, e.description, e.geologicalSetting, e.floraSummary]
          .join(' ')
          .toLowerCase()
          .includes(q),
      ),
      concepts: GEOLOGICAL_CONCEPTS.filter((c) =>
        [c.title, c.summary, c.mechanism, ...c.evidenceExamples]
          .join(' ')
          .toLowerCase()
          .includes(q),
      ),
      wings: MUSEUM_WINGS.filter((w) =>
        [w.title, w.subtitle, w.description, w.curatorialNotes]
          .join(' ')
          .toLowerCase()
          .includes(q),
      ),
    };
  },
};
