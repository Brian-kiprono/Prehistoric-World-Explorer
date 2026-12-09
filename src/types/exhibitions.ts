export interface ScientificReference {
  id: string;
  title: string;
  authorOrInstitution: string;
  year: number;
  publicationOrCollection: string;
  url: string;
  topics: string[];
}

export interface MuseumWing {
  id: string;
  numberLabel: string;
  title: string;
  subtitle: string;
  description: string;
  eraRangeLabel: string;
  featuredSpeciesIds: string[];
  featuredFossilIds: string[];
  linkedConceptIds: string[];
  linkedEnvironmentId?: string;
  curatorialNotes: string;
  referenceIds: string[];
}
