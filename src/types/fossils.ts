import type { PeriodId } from './geology';

export type FossilType =
  | 'skull'
  | 'tooth'
  | 'vertebrae'
  | 'footprint'
  | 'egg'
  | 'plant'
  | 'marine-fossil'
  | 'amber-inclusion'
  | 'skeleton';

export interface FossilSpecimen {
  id: string;
  accessionNumber: string;
  name: string;
  fossilType: FossilType;
  associatedSpeciesId?: string;
  associatedOrganismName: string;
  periodId: PeriodId;
  geologicalAgeLabel: string;
  discoveryLocation: string;
  geologicalFormation: string;
  preservationProcess: string;
  scientificSignificance: string;
  dimensionsSummary: string;
  shapeKind: 'skull' | 'tooth' | 'ammonite' | 'footprint' | 'leaf' | 'vertebra' | 'egg';
  referenceIds: string[];
}

export interface ExcavationPiece {
  id: string;
  name: string;
  anatomicalRole: string;
  gridCell: [number, number];
  depthLayer: 1 | 2 | 3;
  identificationHint: string;
}

export interface ExcavationSite {
  id: string;
  name: string;
  region: string;
  formationName: string;
  periodId: PeriodId;
  ageLabel: string;
  targetSpeciesId: string;
  sedimentLayers: Array<{
    layerNumber: 1 | 2 | 3;
    rockName: string;
    colorHex: string;
    description: string;
  }>;
  pieces: ExcavationPiece[];
  scientificContext: string;
  educationalDisclaimer: string;
  referenceIds: string[];
}
