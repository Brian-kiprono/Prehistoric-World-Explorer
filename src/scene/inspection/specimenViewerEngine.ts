import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  buildProceduralFossil,
  updateProceduralCreatureAnimation,
} from '@/scene/animals/proceduralCreatures';
import { loadCustomGlbFile, loadSpecimenAsset, type LoadedSpecimenAsset } from '@/scene/core/modelPipeline';
import { createContactShadowTexture } from '@/scene/core/proceduralTextures';
import {
  applyStudioEnvironment,
  createConfiguredRenderer,
  createLoopController,
  disposeObjectHierarchy,
  probeWebGLCapability,
} from '@/scene/core/rendererUtils';
import type { FossilSpecimen } from '@/types/fossils';
import type { QualityPreset } from '@/types/services';
import type { PrehistoricSpecies } from '@/types/species';

export type SpecimenViewMode = 'surface' | 'skeletal' | 'exploded';
export type LightingMood = 'museum-spot' | 'natural-daylight' | 'dramatic-rim';
export type CameraAnglePreset = 'three-quarter' | 'lateral' | 'cranial' | 'dorsal';

export interface ProjectedHotspot {
  id: string;
  x: number;
  y: number;
  visible: boolean;
}

export interface SpecimenInspectorController {
  setViewMode: (mode: SpecimenViewMode) => void;
  setLightingMood: (mood: LightingMood) => void;
  setCameraPreset: (preset: CameraAnglePreset) => void;
  resetCamera: () => void;
  loadCustomModel: (file: File) => Promise<string>;
  restoreSpeciesModel: () => Promise<string>;
  dispose: () => void;
}

export async function mountSpecimenInspector(options: {
  container: HTMLElement;
  species?: PrehistoricSpecies;
  fossil?: FossilSpecimen;
  quality: QualityPreset;
  onStatusChange?: (status: string) => void;
  onHotspotsProjected?: (points: ProjectedHotspot[]) => void;
  onError?: (msg: string) => void;
}): Promise<SpecimenInspectorController> {
  const { container, species, fossil, quality, onStatusChange, onHotspotsProjected, onError } =
    options;

  const probe = probeWebGLCapability();
  if (!probe.supported) {
    onError?.(probe.reason ?? 'WebGL unavailable');
    return {
      setViewMode: () => undefined,
      setLightingMood: () => undefined,
      setCameraPreset: () => undefined,
      resetCamera: () => undefined,
      loadCustomModel: async () => '',
      restoreSpeciesModel: async () => '',
      dispose: () => undefined,
    };
  }

  const renderer = createConfiguredRenderer(container, quality, probe.isSoftwareGl);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#14171C');
  scene.fog = new THREE.Fog('#14171C', 14, 34);
  const envTex = applyStudioEnvironment(renderer, scene);

  const camera = new THREE.PerspectiveCamera(
    42,
    (container.clientWidth || 800) / (container.clientHeight || 500),
    0.1,
    100,
  );
  camera.position.set(3.4, 2.0, 3.6);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !probe.isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.target.set(0, 0.85, 0);
  controls.minDistance = 1.6;
  controls.maxDistance = 11;
  controls.maxPolarAngle = Math.PI * 0.52;

  // 3-point museum studio lighting rig
  const hemi = new THREE.HemisphereLight(0xd9e3f0, 0x3b3329, 0.65);
  const keyLight = new THREE.DirectionalLight(0xffe7c2, 1.65);
  keyLight.position.set(5, 7, 5);
  keyLight.castShadow = !probe.isSoftwareGl;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.bias = -0.0004;
  const rimLight = new THREE.DirectionalLight(0x88b2df, 0.85);
  rimLight.position.set(-5, 4, -5);
  scene.add(hemi, keyLight, rimLight);

  // Subtle museum inspection turntable plinth & contact shadow
  const plinthMat = new THREE.MeshStandardMaterial({
    color: 0x20242b,
    roughness: 0.45,
    metalness: 0.12,
  });
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.28, 0.16, 48), plinthMat);
  plinth.position.y = -0.08;
  plinth.receiveShadow = true;
  scene.add(plinth);

  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xc89b54,
    roughness: 0.3,
    metalness: 0.82,
  });
  const ring = new THREE.Mesh(new THREE.RingGeometry(2.12, 2.16, 64), ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.005;
  scene.add(ring);

  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(3.5, 3.5),
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.48,
    }),
  );
  contact.rotation.x = -Math.PI / 2;
  contact.position.y = 0.008;
  scene.add(contact);

  let currentAsset: LoadedSpecimenAsset | null = null;
  let currentFossilGroup: THREE.Group | null = null;
  let viewMode: SpecimenViewMode = 'surface';
  let cameraTransitionTargetPos: THREE.Vector3 | null = null;
  let cameraTransitionTargetLook: THREE.Vector3 | null = null;

  controls.addEventListener('start', () => {
    cameraTransitionTargetPos = null;
    cameraTransitionTargetLook = null;
  });

  async function mountInitialSpecimen(): Promise<string> {
    if (currentAsset) {
      scene.remove(currentAsset.root);
      disposeObjectHierarchy(currentAsset.root);
      currentAsset = null;
    }
    if (currentFossilGroup) {
      scene.remove(currentFossilGroup);
      disposeObjectHierarchy(currentFossilGroup);
      currentFossilGroup = null;
    }

    if (species) {
      const loaded = await loadSpecimenAsset(
        species,
        renderer.capabilities.getMaxAnisotropy(),
      );
      currentAsset = loaded;
      scene.add(loaded.root);
      onStatusChange?.(loaded.statusNote);
      return loaded.statusNote;
    }
    if (fossil) {
      const group = buildProceduralFossil(fossil);
      currentFossilGroup = group;
      scene.add(group);
      const status = 'Procedural Fossil Specimen · Museum Archive';
      onStatusChange?.(status);
      return status;
    }
    return '';
  }

  await mountInitialSpecimen();

  function setViewMode(mode: SpecimenViewMode) {
    viewMode = mode;
    if (currentAsset?.procedural) {
      currentAsset.procedural.surfaceGroup.visible = mode !== 'skeletal';
      currentAsset.procedural.skeletonGroup.visible = mode === 'skeletal';
    }
  }

  function setLightingMood(mood: LightingMood) {
    if (mood === 'museum-spot') {
      keyLight.color.set('#FFE7C2');
      keyLight.intensity = 1.65;
      hemi.intensity = 0.65;
      rimLight.intensity = 0.85;
    } else if (mood === 'natural-daylight') {
      keyLight.color.set('#FFF8EA');
      keyLight.intensity = 1.8;
      hemi.intensity = 1.15;
      rimLight.intensity = 0.45;
    } else {
      keyLight.color.set('#E3B77B');
      keyLight.intensity = 1.1;
      hemi.intensity = 0.35;
      rimLight.intensity = 1.6;
    }
  }

  function setCameraPreset(preset: CameraAnglePreset) {
    if (preset === 'three-quarter') {
      cameraTransitionTargetPos = new THREE.Vector3(3.4, 2.0, 3.6);
      cameraTransitionTargetLook = new THREE.Vector3(0, 0.85, 0);
    } else if (preset === 'lateral') {
      cameraTransitionTargetPos = new THREE.Vector3(0.0, 1.35, 4.4);
      cameraTransitionTargetLook = new THREE.Vector3(0, 0.85, 0);
    } else if (preset === 'cranial') {
      cameraTransitionTargetPos = new THREE.Vector3(3.6, 1.5, 0.25);
      cameraTransitionTargetLook = new THREE.Vector3(0.35, 0.95, 0);
    } else {
      cameraTransitionTargetPos = new THREE.Vector3(0.2, 4.8, 0.9);
      cameraTransitionTargetLook = new THREE.Vector3(0, 0.7, 0);
    }
  }

  const _proj = new THREE.Vector3();
  const loop = createLoopController(renderer, probe.isSoftwareGl, (deltaSec, elapsedSec) => {
    if (cameraTransitionTargetPos && cameraTransitionTargetLook) {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, cameraTransitionTargetPos.x, 7, deltaSec);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, cameraTransitionTargetPos.y, 7, deltaSec);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, cameraTransitionTargetPos.z, 7, deltaSec);
      controls.target.x = THREE.MathUtils.damp(controls.target.x, cameraTransitionTargetLook.x, 7, deltaSec);
      controls.target.y = THREE.MathUtils.damp(controls.target.y, cameraTransitionTargetLook.y, 7, deltaSec);
      controls.target.z = THREE.MathUtils.damp(controls.target.z, cameraTransitionTargetLook.z, 7, deltaSec);
      if (camera.position.distanceTo(cameraTransitionTargetPos) < 0.03) {
        cameraTransitionTargetPos = null;
        cameraTransitionTargetLook = null;
      }
    }

    if (currentAsset?.mixer) {
      currentAsset.mixer.update(deltaSec);
    }
    if (currentAsset?.procedural) {
      const gait =
        species?.locomotion === 'powered-flight'
          ? 'fly'
          : species?.locomotion === 'aquatic-swimming'
            ? 'swim'
            : 'idle';
      updateProceduralCreatureAnimation(
        currentAsset.procedural,
        elapsedSec,
        gait,
        viewMode === 'exploded' ? 1 : 0,
        deltaSec,
      );
    } else if (currentFossilGroup) {
      currentFossilGroup.rotation.y = Math.sin(elapsedSec * 0.35) * 0.25;
    }

    controls.update();
    renderer.render(scene, camera);

    if (species && onHotspotsProjected) {
      const width = container.clientWidth || 800;
      const height = container.clientHeight || 500;
      const proc = currentAsset?.procedural;

      const points: ProjectedHotspot[] = species.anatomicalHotspots.map((hs) => {
        let dx = 0;
        let dy = 0;
        let dz = 0;
        if (proc) {
          const part =
            hs.region === 'skull'
              ? proc.rig.headGroup
              : hs.region === 'neck'
                ? proc.rig.neckGroup
                : hs.region === 'tail'
                  ? proc.rig.tailGroup
                  : hs.region === 'limbs'
                    ? proc.rig.leftArmOrWing
                    : proc.rig.torsoGroup;
          const rest = proc.restOffsets.get(part);
          if (rest) {
            dx = part.position.x - rest.x;
            dy = part.position.y - rest.y;
            dz = part.position.z - rest.z;
          }
        }

        _proj.set(
          hs.position[0] * 1.4 + dx,
          hs.position[1] * 1.4 + 0.85 + dy,
          hs.position[2] * 1.4 + dz,
        );
        _proj.project(camera);

        const rawX = ((_proj.x + 1) / 2) * width;
        const rawY = ((-_proj.y + 1) / 2) * height;
        return {
          id: hs.id,
          x: Math.min(Math.max(rawX, 28), Math.max(width - 28, 28)),
          y: Math.min(Math.max(rawY, 54), Math.max(height - 28, 54)),
          visible: _proj.z < 1,
        };
      });

      // Iterative 2D repulsion so projected numbered pins never overlap each other
      const minDist = 30;
      for (let iter = 0; iter < 4; iter++) {
        for (let i = 0; i < points.length; i++) {
          if (!points[i].visible) continue;
          for (let j = i + 1; j < points.length; j++) {
            if (!points[j].visible) continue;
            let vx = points[j].x - points[i].x;
            let vy = points[j].y - points[i].y;
            let dist = Math.hypot(vx, vy);
            if (dist < minDist) {
              if (dist < 0.01) {
                vx = 1;
                vy = 0.4;
                dist = Math.hypot(vx, vy);
              }
              const push = (minDist - dist) * 0.55;
              const nx = (vx / dist) * push;
              const ny = (vy / dist) * push;
              points[i].x = Math.min(Math.max(points[i].x - nx, 28), Math.max(width - 28, 28));
              points[i].y = Math.min(Math.max(points[i].y - ny, 54), Math.max(height - 28, 54));
              points[j].x = Math.min(Math.max(points[j].x + nx, 28), Math.max(width - 28, 28));
              points[j].y = Math.min(Math.max(points[j].y + ny, 54), Math.max(height - 28, 54));
            }
          }
        }
      }

      onHotspotsProjected(points);
    }
  });
  loop.start();

  const onResize = () => {
    const w = container.clientWidth || 800;
    const h = container.clientHeight || 500;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  return {
    setViewMode,
    setLightingMood,
    setCameraPreset,
    resetCamera: () => setCameraPreset('three-quarter'),
    async loadCustomModel(file: File): Promise<string> {
      const custom = await loadCustomGlbFile(file);
      if (currentAsset) {
        scene.remove(currentAsset.root);
        disposeObjectHierarchy(currentAsset.root);
      }
      currentAsset = custom;
      scene.add(custom.root);
      onStatusChange?.(custom.statusNote);
      return custom.statusNote;
    },
    restoreSpeciesModel: mountInitialSpecimen,
    dispose() {
      loop.stop();
      window.removeEventListener('resize', onResize);
      controls.dispose();
      if (currentAsset) disposeObjectHierarchy(currentAsset.root);
      if (currentFossilGroup) disposeObjectHierarchy(currentFossilGroup);
      envTex.dispose();
      disposeObjectHierarchy(scene);
      renderer.dispose();
      renderer.domElement.remove();
    },
  };
}
