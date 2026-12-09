import type { PeriodId } from './geology';

export type SpeciesCategory =
  | 'theropods'
  | 'sauropods'
  | 'ornithischians'
  | 'marine-reptiles'
  | 'pterosaurs'
  | 'prehistoric-mammals'
  | 'early-reptiles'
  | 'ancient-amphibians'
  | 'prehistoric-fish'
  | 'early-arthropods'
  | 'other-organisms';

export type DietType =
  | 'carnivore'
  | 'herbivore'
  | 'omnivore'
  | 'piscivore'
  | 'filter-feeder'
  | 'predator-arthropod';

export type LocomotionType =
  | 'bipedal-terrestrial'
  | 'quadrupedal-terrestrial'
  | 'aquatic-swimming'
  | 'powered-flight'
  | 'semi-aquatic';

export type EvidenceTier =
  | 'direct-fossil-evidence'
  | 'strong-scientific-inference'
  | 'approximate-estimate'
  | 'interpretive-reconstruction';

export interface TaxonomicClassification {
  clade: string;
  order: string;
  family: string;
  genus: string;
}

export interface AnatomicalHotspot {
  id: string;
  label: string;
  region: 'skull' | 'neck' | 'torso' | 'limbs' | 'tail' | 'integument';
  /** Normalized offset relative to model bounding center */
  position: [number, number, number];
  evidenceTier: EvidenceTier;
  description: string;
}

export interface MeasurementRange {
  min: number;
  max: number;
  unit: 'm' | 'kg' | 't';
  notes: string;
}

export type ProceduralArchetype =
  | 'theropod-large'
  | 'theropod-feathered'
  | 'sauropod'
  | 'ceratopsian'
  | 'stegosaur'
  | 'marine-mosasaur'
  | 'marine-plesiosaur'
  | 'pterosaur'
  | 'mammoth'
  | 'synapsid-sail'
  | 'placoderm-fish'
  | 'anomalocaris'
  | 'amphibian-flathead'
  | 'archaeopteryx';

export interface SpeciesColorScheme {
  primaryHex: string;
  secondaryHex: string;
  bellyHex: string;
  accentHex: string;
  integumentType: 'scales' | 'feathers' | 'fur' | 'carapace' | 'smooth-skin' | 'dermal-plates';
  colorationBasis: string;
}

export interface PrehistoricSpecies {
  id: string;
  scientificName: string;
  commonName: string;
  category: SpeciesCategory;
  taxonomy: TaxonomicClassification;
  periodId: PeriodId;
  geologicalAgeLabel: string;
  ageRangeMa: [number, number];
  discoveryInfo: string;
  geographicalDistribution: string[];
  estimatedLengthMeters: MeasurementRange;
  estimatedHeightMeters: MeasurementRange;
  estimatedMassKg: MeasurementRange;
  diet: DietType;
  habitatIds: string[];
  habitatSummary: string;
  locomotion: LocomotionType;
  distinguishingCharacteristics: string[];
  scientificSignificance: string;
  fossilEvidenceSummary: string;
  relatedSpeciesIds: string[];
  scientificUncertaintyNotes: string;
  reconstructionNotes: string;
  archetype: ProceduralArchetype;
  colorScheme: SpeciesColorScheme;
  /** Optional relative or validated public GLB URL; falls back cleanly to anatomical procedural model */
  glbModelUrl?: string;
  modelLicense: string;
  anatomicalHotspots: AnatomicalHotspot[];
  referenceIds: string[];
}
