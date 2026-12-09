import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { buildProceduralCreature, type BuiltCreatureModel } from '@/scene/animals/proceduralCreatures';
import { isSafeAssetUrl, storageProvider } from '@/services/storage/storageProvider';
import type { PrehistoricSpecies } from '@/types/species';

export interface LoadedSpecimenAsset {
  root: THREE.Group;
  sourceKind: 'gltf-external' | 'procedural-anatomical';
  statusNote: string;
  mixer?: THREE.AnimationMixer;
  clips: THREE.AnimationClip[];
  procedural?: BuiltCreatureModel;
}

let sharedGltfLoader: GLTFLoader | null = null;

function getGltfLoader(): GLTFLoader {
  if (!sharedGltfLoader) {
    const loader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    // Standard Draco decoder path; only invoked when an external Draco-compressed GLB is actually loaded
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.7/');
    loader.setDRACOLoader(dracoLoader);
    sharedGltfLoader = loader;
  }
  return sharedGltfLoader;
}

function normalizeLoadedGltfScene(model: THREE.Object3D): THREE.Group {
  const wrapper = new THREE.Group();
  const box = new THREE.Box3().setFromObject(model);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const targetScale = 2.6 / maxDim;
  model.scale.setScalar(targetScale);
  model.position.set(-center.x * targetScale, -box.min.y * targetScale, -center.z * targetScale);
  model.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  wrapper.add(model);
  return wrapper;
}

/**
 * Loads a curated GLB/glTF asset if configured and reachable, otherwise
 * returns our high-detail multi-part anatomical procedural reconstruction.
 */
export async function loadSpecimenAsset(
  species: PrehistoricSpecies,
  maxAnisotropy = 4,
): Promise<LoadedSpecimenAsset> {
  if (species.glbModelUrl && isSafeAssetUrl(species.glbModelUrl)) {
    try {
      const loader = getGltfLoader();
      const gltf = await new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>(
        (resolve, reject) => {
          loader.load(species.glbModelUrl!, resolve, undefined, reject);
        },
      );
      const normalized = normalizeLoadedGltfScene(gltf.scene);
      const mixer = gltf.animations.length > 0 ? new THREE.AnimationMixer(normalized) : undefined;
      if (mixer && gltf.animations[0]) {
        mixer.clipAction(gltf.animations[0]).play();
      }
      return {
        root: normalized,
        sourceKind: 'gltf-external',
        statusNote: `Loaded GLB Specimen (${species.modelLicense})`,
        mixer,
        clips: gltf.animations,
      };
    } catch {
      // Fall through cleanly to anatomical procedural reconstruction
    }
  }

  const procedural = buildProceduralCreature(species, maxAnisotropy);
  return {
    root: procedural.root,
    sourceKind: 'procedural-anatomical',
    statusNote: 'Anatomical Procedural Reconstruction · GLB/glTF Pipeline Ready',
    clips: [],
    procedural,
  };
}

/**
 * Safely parses a user-selected local .glb or .gltf file directly in the browser
 * using GLTFLoader.parse() without uploading to any server.
 */
export async function loadCustomGlbFile(file: File): Promise<LoadedSpecimenAsset> {
  const validation = storageProvider.validateLocalModelFile(file);
  if (!validation.valid) {
    throw new Error(validation.reason ?? 'Invalid 3D model file.');
  }
  const buffer = await file.arrayBuffer();
  const loader = getGltfLoader();
  const gltf = await new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>(
    (resolve, reject) => {
      loader.parse(buffer, '', resolve, reject);
    },
  );
  const normalized = normalizeLoadedGltfScene(gltf.scene);
  const mixer = gltf.animations.length > 0 ? new THREE.AnimationMixer(normalized) : undefined;
  if (mixer && gltf.animations[0]) {
    mixer.clipAction(gltf.animations[0]).play();
  }
  return {
    root: normalized,
    sourceKind: 'gltf-external',
    statusNote: `Custom Local GLB: ${file.name} (${gltf.animations.length} animation clip${gltf.animations.length === 1 ? '' : 's'})`,
    mixer,
    clips: gltf.animations,
  };
}
