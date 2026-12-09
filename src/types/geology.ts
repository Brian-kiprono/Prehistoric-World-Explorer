export type EraId = 'precambrian' | 'paleozoic' | 'mesozoic' | 'cenozoic';

export type PeriodId =
  | 'hadean'
  | 'archean'
  | 'proterozoic'
  | 'cambrian'
  | 'ordovician'
  | 'silurian'
  | 'devonian'
  | 'carboniferous'
  | 'permian'
  | 'triassic'
  | 'jurassic'
  | 'cretaceous'
  | 'paleogene'
  | 'neogene'
  | 'quaternary';

export interface GeologicalEpoch {
  id: string;
  name: string;
  startMa: number;
  endMa: number;
  summary: string;
}

export interface ExtinctionEvent {
  id: string;
  name: string;
  timingMa: number;
  timingUncertainty: string;
  periodId: PeriodId;
  estimatedMarineGeneraLoss: string;
  establishedFindings: string;
  continuingDebates: string;
  possibleFactors: string[];
  subsequentEvolution: string;
  referenceIds: string[];
}

export interface GeologicalPeriod {
  id: PeriodId;
  eraId: EraId;
  eraName: string;
  divisionType: 'eon' | 'period';
  name: string;
  startMa: number;
  endMa: number;
  durationMa: number;
  dateUncertaintyNote: string;
  colorHex: string;
  summary: string;
  geologicalDevelopments: string[];
  dominantLifeForms: string[];
  evolutionaryMilestones: string[];
  climateCharacteristics: string;
  ancientGeographySummary: string;
  continentalConfiguration: string;
  extinctionEventIds: string[];
  representativeSpeciesIds: string[];
  linkedEnvironmentId: string;
  epochs: GeologicalEpoch[];
  referenceIds: string[];
}

export interface ContinentalMass {
  id: string;
  name: string;
  modernEquivalents: string;
  /** Simplified 2D SVG polygon points in [0..1000, 0..500] equirectangular projection */
  polygon: Array<[number, number]>;
  fillHex: string;
}

export interface AncientOcean {
  id: string;
  name: string;
  x: number;
  y: number;
  description: string;
}

export interface FossilRegionMarker {
  id: string;
  name: string;
  formation: string;
  regionNote: string;
  x: number;
  y: number;
  speciesIds: string[];
  fossilIds: string[];
}

export interface PaleogeographySnapshot {
  periodId: PeriodId;
  title: string;
  ageMa: number;
  reconstructionNote: string;
  continents: ContinentalMass[];
  oceans: AncientOcean[];
  fossilRegions: FossilRegionMarker[];
  referenceIds: string[];
}

export interface GeologicalConcept {
  id: string;
  title: string;
  category:
    | 'tectonics'
    | 'sedimentation'
    | 'fossilization'
    | 'climate'
    | 'evolution';
  summary: string;
  mechanism: string;
  evidenceExamples: string[];
  referenceIds: string[];
}

export interface StratigraphicLayer {
  id: string;
  name: string;
  periodId: PeriodId;
  rockType: string;
  depthLabel: string;
  colorHex: string;
  environmentType: string;
  keyFossils: string[];
  notes: string;
}

export interface BiodiversityDataPoint {
  ageMa: number;
  periodId: PeriodId;
  relativeMarineFamilies: number;
  eventLabel?: string;
}
