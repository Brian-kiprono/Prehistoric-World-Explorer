import type { PeriodId } from './geology';

export type EnvironmentBiomeId =
  | 'jurassic-forest'
  | 'cretaceous-floodplain'
  | 'ancient-ocean'
  | 'permian-landscape'
  | 'ancient-desert'
  | 'prehistoric-wetlands';

export interface PrehistoricEnvironment {
  id: EnvironmentBiomeId;
  name: string;
  subtitle: string;
  periodId: PeriodId;
  ageLabel: string;
  geologicalSetting: string;
  description: string;
  climateNotes: string;
  floraSummary: string;
  ecologicalRelationships: string;
  skyTopHex: string;
  skyHorizonHex: string;
  fogHex: string;
  fogDensity: number;
  sunColorHex: string;
  sunIntensity: number;
  groundPrimaryHex: string;
  groundSecondaryHex: string;
  waterHex: string;
  isUnderwater: boolean;
  hasWater: boolean;
  vegetationDensity: number;
  nativeSpeciesIds: string[];
  referenceIds: string[];
}
