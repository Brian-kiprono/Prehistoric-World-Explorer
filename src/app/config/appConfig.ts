import type { QualityPreset } from '@/types/services';

export interface AppRuntimeConfig {
  appName: string;
  appVersion: string;
  backendProvider: 'local' | 'supabase' | 'firebase';
  storageProvider: 'local' | 's3-cdn' | 'supabase-storage';
  authEnabled: boolean;
  defaultQuality: QualityPreset;
  maxCustomGlbBytes: number;
  supabaseUrl?: string;
  supabaseAnonKey?: string;
  assetCdnBaseUrl?: string;
}

/**
 * Centralized application configuration.
 * Only explicitly public VITE_* environment variables are read here;
 * no secrets or service-role credentials are ever exposed to the browser.
 */
export const appConfig: AppRuntimeConfig = {
  appName: 'Prehistoric World Explorer',
  appVersion: '1.0.0',
  backendProvider: (import.meta.env.VITE_PUBLIC_BACKEND_PROVIDER as AppRuntimeConfig['backendProvider']) || 'local',
  storageProvider: (import.meta.env.VITE_PUBLIC_STORAGE_PROVIDER as AppRuntimeConfig['storageProvider']) || 'local',
  authEnabled: import.meta.env.VITE_PUBLIC_AUTH_ENABLED === 'true',
  defaultQuality: 'balanced',
  maxCustomGlbBytes: 25 * 1024 * 1024, // 25 MB safe browser inspection limit
  supabaseUrl: import.meta.env.VITE_PUBLIC_SUPABASE_URL || undefined,
  supabaseAnonKey: import.meta.env.VITE_PUBLIC_SUPABASE_ANON_KEY || undefined,
  assetCdnBaseUrl: import.meta.env.VITE_PUBLIC_ASSET_CDN_URL || undefined,
};

export const QUALITY_PRESETS: Record<
  QualityPreset,
  {
    label: string;
    maxPixelRatio: number;
    shadows: boolean;
    shadowMapSize: number;
    vegetationMultiplier: number;
    antialias: boolean;
  }
> = {
  high: {
    label: 'High Quality',
    maxPixelRatio: 2,
    shadows: true,
    shadowMapSize: 2048,
    vegetationMultiplier: 1.0,
    antialias: true,
  },
  balanced: {
    label: 'Balanced',
    maxPixelRatio: 1.5,
    shadows: true,
    shadowMapSize: 1024,
    vegetationMultiplier: 0.65,
    antialias: true,
  },
  low: {
    label: 'Low / Battery Saver',
    maxPixelRatio: 1,
    shadows: false,
    shadowMapSize: 512,
    vegetationMultiplier: 0.35,
    antialias: false,
  },
};
