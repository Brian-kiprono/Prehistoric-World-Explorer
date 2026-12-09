export type QualityPreset = 'high' | 'balanced' | 'low';

export type AppSection = 'world' | 'museum' | 'timeline' | 'species' | 'laboratory';

export interface UserPreferences {
  quality: QualityPreset;
  audioEnabled: boolean;
  audioVolume: number;
  reducedMotion: boolean;
  non3dMode: boolean;
  showScientificUncertaintyNotes: boolean;
}

export interface UserCollectionState {
  schemaVersion: number;
  savedSpeciesIds: string[];
  savedFossilIds: string[];
  recentlyViewedIds: Array<{ kind: 'species' | 'fossil' | 'period'; id: string; viewedAt: string }>;
  completedExcavationSiteIds: string[];
  discoveredMuseumWingIds: string[];
}

export interface AuthSession {
  mode: 'local-guest' | 'authenticated';
  userId: string;
  displayName: string;
  email?: string;
  isCloudSynced: boolean;
  providerLabel: string;
}

export interface AuthProvider {
  readonly providerName: string;
  readonly isConfigured: boolean;
  getSession(): Promise<AuthSession>;
  signInWithEmail(email: string, password: string): Promise<AuthSession>;
  signOut(): Promise<AuthSession>;
}

export interface StorageAssetDescriptor {
  id: string;
  kind: 'glb-model' | 'texture' | 'image' | 'audio';
  label: string;
  url: string;
  license: string;
  source: string;
}

export interface StorageProvider {
  readonly providerName: string;
  resolveAssetUrl(assetId: string): Promise<string | null>;
  validateLocalModelFile(file: File): { valid: boolean; reason?: string };
}
