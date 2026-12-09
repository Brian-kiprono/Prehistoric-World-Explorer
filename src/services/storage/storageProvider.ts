import { appConfig } from '@/app/config/appConfig';
import type { StorageAssetDescriptor, StorageProvider } from '@/types/services';

/**
 * Curated asset manifest documenting 3D model pipelines and licensing.
 * External GLB assets can be dropped into /public/assets/models/ or connected
 * via VITE_PUBLIC_ASSET_CDN_URL without changing UI components.
 */
export const ASSET_MANIFEST: StorageAssetDescriptor[] = [
  {
    id: 'procedural-anatomical-pack',
    kind: 'glb-model',
    label: 'Anatomical Procedural Reconstructions (17 Species + Skeletal Variants)',
    url: 'procedural://built-in',
    license: 'CC0-1.0 / Original Procedural Geometry',
    source: 'Prehistoric World Explorer Procedural Geometry Engine',
  },
  {
    id: 'procedural-pbr-textures',
    kind: 'texture',
    label: 'Procedural Canvas PBR Albedo & Normal Maps',
    url: 'procedural://textures',
    license: 'CC0-1.0 / Original Procedural Textures',
    source: 'Prehistoric World Explorer Texture Generator',
  },
  {
    id: 'procedural-web-audio',
    kind: 'audio',
    label: 'Web Audio API Environmental Soundscapes',
    url: 'procedural://audio',
    license: 'CC0-1.0 / Real-Time Web Audio Synthesis',
    source: 'Prehistoric World Explorer Soundscape Engine',
  },
];

const ALLOWED_MODEL_EXTENSIONS = ['.glb', '.gltf'];

export function isSafeAssetUrl(rawUrl: string): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith('/assets/')) return true;
  if (trimmed.startsWith('blob:')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

class LocalAssetStorageProvider implements StorageProvider {
  readonly providerName =
    appConfig.storageProvider === 'local'
      ? 'Local Static & Procedural Asset Storage'
      : `Cloud Adapter (${appConfig.storageProvider}) with Local Fallback`;

  async resolveAssetUrl(assetId: string): Promise<string | null> {
    const descriptor = ASSET_MANIFEST.find((a) => a.id === assetId);
    if (!descriptor) return null;
    if (appConfig.assetCdnBaseUrl && descriptor.url.startsWith('/')) {
      const candidate = `${appConfig.assetCdnBaseUrl.replace(/\/$/, '')}${descriptor.url}`;
      return isSafeAssetUrl(candidate) ? candidate : null;
    }
    return descriptor.url;
  }

  validateLocalModelFile(file: File): { valid: boolean; reason?: string } {
    const lowerName = file.name.toLowerCase();
    const hasAllowedExt = ALLOWED_MODEL_EXTENSIONS.some((ext) => lowerName.endsWith(ext));
    if (!hasAllowedExt) {
      return { valid: false, reason: 'Only .glb or .gltf 3D model files are permitted.' };
    }
    if (file.size <= 0) {
      return { valid: false, reason: 'Selected file is empty.' };
    }
    if (file.size > appConfig.maxCustomGlbBytes) {
      return {
        valid: false,
        reason: `File exceeds the ${Math.round(appConfig.maxCustomGlbBytes / (1024 * 1024))} MB browser safety limit.`,
      };
    }
    return { valid: true };
  }
}

export const storageProvider: StorageProvider = new LocalAssetStorageProvider();
