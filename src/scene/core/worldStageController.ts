import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { buildMuseumScene, type MuseumSceneHandle } from '@/scene/environments/museumBuilder';
import { buildPrehistoricWorld, type WorldSceneHandle } from '@/scene/environments/worldBuilder';
import {
  applyStudioEnvironment,
  createConfiguredRenderer,
  createLoopController,
  disposeObjectHierarchy,
  probeWebGLCapability,
} from '@/scene/core/rendererUtils';
import type { PrehistoricEnvironment } from '@/types/environments';
import type { QualityPreset } from '@/types/services';

export type NavigationMode = 'orbit' | 'walk';

export interface StageController {
  setNavigationMode: (mode: NavigationMode) => void;
  setMobileInput: (dx: number, dz: number) => void;
  resetCamera: () => void;
  triggerNearbyInteract: () => void;
  dispose: () => void;
}

export function mountWorldOrMuseumStage(options: {
  container: HTMLElement;
  mode: 'world' | 'museum';
  environment?: PrehistoricEnvironment;
  quality: QualityPreset;
  reducedMotion: boolean;
  onSelectSpecies?: (speciesId: string) => void;
  onSelectWing?: (wingId: string) => void;
  onNearbyPrompt?: (label: string | null) => void;
  onWebGLError?: (reason: string) => void;
}): StageController {
  const {
    container,
    mode,
    environment,
    quality,
    reducedMotion,
    onSelectSpecies,
    onSelectWing,
    onNearbyPrompt,
    onWebGLError,
  } = options;

  const probe = probeWebGLCapability();
  if (!probe.supported) {
    onWebGLError?.(probe.reason ?? 'WebGL is unavailable in this browser.');
    return {
      setNavigationMode: () => undefined,
      setMobileInput: () => undefined,
      resetCamera: () => undefined,
      triggerNearbyInteract: () => undefined,
      dispose: () => undefined,
    };
  }

  const renderer = createConfiguredRenderer(container, quality, probe.isSoftwareGl);
  const scene = new THREE.Scene();
  const envTex = applyStudioEnvironment(renderer, scene);

  const camera = new THREE.PerspectiveCamera(
    55,
    (container.clientWidth || 1000) / (container.clientHeight || 640),
    0.15,
    220,
  );

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = !probe.isSoftwareGl && !reducedMotion;
  controls.dampingFactor = 0.06;
  controls.maxPolarAngle = Math.PI * 0.49;
  controls.minDistance = 4;
  controls.maxDistance = mode === 'museum' ? 24 : 52;

  let worldHandle: WorldSceneHandle | null = null;
  let museumHandle: MuseumSceneHandle | null = null;

  if (mode === 'museum') {
    museumHandle = buildMuseumScene(scene);
    camera.position.set(0, 7.5, 17.5);
    controls.target.set(0, 2.2, 0);
  } else if (environment) {
    worldHandle = buildPrehistoricWorld(
      scene,
      environment,
      quality,
      renderer.capabilities.getMaxAnisotropy(),
    );
    camera.position.set(0, environment.isUnderwater ? 6.5 : 8.5, 22);
    controls.target.set(0, environment.isUnderwater ? 2.5 : 1.5, 0);
  }
  controls.update();

  let navMode: NavigationMode = 'orbit';
  const keys: Record<string, boolean> = {};
  let mobileDx = 0;
  let mobileDz = 0;
  let walkYaw = 0;
  let walkPitch = -0.08;
  let isDraggingLook = false;
  let lastPointerX = 0;
  let lastPointerY = 0;
  let verticalOffset = 0;
  let verticalVel = 0;
  const playerPos = new THREE.Vector3(0, 2.4, 16);

  function resetCamera() {
    if (mode === 'museum') {
      playerPos.set(0, 2.1, 14);
      camera.position.set(0, 7.5, 17.5);
      controls.target.set(0, 2.2, 0);
    } else {
      const gy = worldHandle ? worldHandle.getGroundHeight(0, 16) : 0;
      playerPos.set(0, gy + 2.2, 16);
      camera.position.set(0, environment?.isUnderwater ? 6.5 : 8.5, 22);
      controls.target.set(0, environment?.isUnderwater ? 2.5 : 1.5, 0);
    }
    walkYaw = 0;
    walkPitch = -0.08;
    controls.update();
  }

  function setNavigationMode(next: NavigationMode) {
    navMode = next;
    controls.enabled = next === 'orbit';
    if (next === 'walk') {
      const gy = worldHandle ? worldHandle.getGroundHeight(playerPos.x, playerPos.z) : 0;
      playerPos.y = environment?.isUnderwater ? 3.5 : Math.max(gy, 0.2) + 2.1;
      camera.position.copy(playerPos);
    } else {
      controls.target.set(
        playerPos.x - Math.sin(walkYaw) * 6,
        playerPos.y - 0.5,
        playerPos.z - Math.cos(walkYaw) * 6,
      );
      controls.update();
    }
  }

  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  let pointerDownX = 0;
  let pointerDownY = 0;
  let nearbyTarget: { kind: 'species' | 'wing'; id: string; label: string } | null = null;

  function findInteractiveTarget(obj: THREE.Object3D | null): { kind: 'species' | 'wing'; id: string } | null {
    let curr: THREE.Object3D | null = obj;
    while (curr) {
      if (curr.userData?.speciesId) {
        return { kind: 'species', id: String(curr.userData.speciesId) };
      }
      if (curr.userData?.wingId) {
        return { kind: 'wing', id: String(curr.userData.wingId) };
      }
      curr = curr.parent;
    }
    return null;
  }

  const onPointerDown = (e: PointerEvent) => {
    pointerDownX = e.clientX;
    pointerDownY = e.clientY;
    lastPointerX = e.clientX;
    lastPointerY = e.clientY;
    if (navMode === 'walk') {
      isDraggingLook = true;
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    if (navMode === 'walk' && isDraggingLook) {
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      walkYaw -= dx * 0.0045;
      walkPitch = THREE.MathUtils.clamp(walkPitch - dy * 0.004, -0.75, 0.75);
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
    }
  };

  const onPointerUp = (e: PointerEvent) => {
    isDraggingLook = false;
    const moved = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
    if (moved > 6) return; // Ignore drags

    const rect = renderer.domElement.getBoundingClientRect();
    pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointerNdc, camera);

    const targets =
      mode === 'museum'
        ? museumHandle?.clickableMeshes ?? []
        : worldHandle?.clickableActors ?? [];
    const hits = raycaster.intersectObjects(targets, true);
    if (hits.length > 0) {
      const found = findInteractiveTarget(hits[0].object);
      if (found?.kind === 'species') onSelectSpecies?.(found.id);
      if (found?.kind === 'wing') onSelectWing?.(found.id);
    }
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
    keys[e.code] = true;
    if (e.code === 'Space' && navMode === 'walk' && verticalOffset <= 0.01) {
      verticalVel = 5.5;
    }
    if (e.code === 'KeyE' && nearbyTarget) {
      if (nearbyTarget.kind === 'species') onSelectSpecies?.(nearbyTarget.id);
      if (nearbyTarget.kind === 'wing') onSelectWing?.(nearbyTarget.id);
    }
  };

  const onKeyUp = (e: KeyboardEvent) => {
    keys[e.code] = false;
  };

  const canvas = renderer.domElement;
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  const onContextLost = (e: Event) => {
    e.preventDefault();
    onWebGLError?.('WebGL rendering context was interrupted. Attempting recovery or switch to Accessible 2D Mode.');
  };
  canvas.addEventListener('webglcontextlost', onContextLost);

  const onResize = () => {
    const w = container.clientWidth || 1000;
    const h = container.clientHeight || 640;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };
  window.addEventListener('resize', onResize);

  const _lookAt = new THREE.Vector3();
  const loop = createLoopController(renderer, probe.isSoftwareGl, (deltaSec, elapsedSec) => {
    if (worldHandle && !reducedMotion) {
      worldHandle.update(deltaSec, elapsedSec);
    }
    if (museumHandle && !reducedMotion) {
      museumHandle.update(elapsedSec);
    }

    if (navMode === 'walk') {
      const forward =
        (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) -
        (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0) -
        mobileDz;
      const strafe =
        (keys['KeyD'] || keys['ArrowRight'] ? 1 : 0) -
        (keys['KeyA'] || keys['ArrowLeft'] ? 1 : 0) +
        mobileDx;

      const moveSpeed = 7.5 * deltaSec;
      if (forward !== 0 || strafe !== 0) {
        const fx = -Math.sin(walkYaw);
        const fz = -Math.cos(walkYaw);
        const rx = Math.cos(walkYaw);
        const rz = -Math.sin(walkYaw);
        const nx = playerPos.x + (fx * forward + rx * strafe) * moveSpeed;
        const nz = playerPos.z + (fz * forward + rz * strafe) * moveSpeed;
        const maxRad = mode === 'museum' ? 16.5 : 46;
        if (Math.hypot(nx, nz) < maxRad) {
          playerPos.x = nx;
          playerPos.z = nz;
        }
      }

      if (verticalOffset > 0 || verticalVel !== 0) {
        verticalOffset += verticalVel * deltaSec;
        verticalVel -= 14 * deltaSec;
        if (verticalOffset <= 0) {
          verticalOffset = 0;
          verticalVel = 0;
        }
      }

      const baseGround = worldHandle
        ? environment?.isUnderwater
          ? Math.max(worldHandle.getGroundHeight(playerPos.x, playerPos.z) + 1.4, 2.2)
          : Math.max(worldHandle.getGroundHeight(playerPos.x, playerPos.z), 0.1)
        : 0;

      playerPos.y = THREE.MathUtils.damp(
        playerPos.y,
        baseGround + 2.0 + verticalOffset,
        10,
        deltaSec,
      );
      camera.position.copy(playerPos);
      _lookAt.set(
        playerPos.x - Math.sin(walkYaw) * Math.cos(walkPitch) * 6,
        playerPos.y + Math.sin(walkPitch) * 6,
        playerPos.z - Math.cos(walkYaw) * Math.cos(walkPitch) * 6,
      );
      camera.lookAt(_lookAt);
    } else {
      controls.update();
    }

    // Proximity interaction detection
    let closest: { kind: 'species' | 'wing'; id: string; label: string } | null = null;
    if (worldHandle) {
      let bestDist = 11.5;
      for (const actor of worldHandle.actors) {
        const d = camera.position.distanceTo(actor.position);
        if (d < bestDist) {
          bestDist = d;
          closest = {
            kind: 'species',
            id: actor.species.id,
            label: `Inspect ${actor.species.commonName} (E or Click)`,
          };
        }
      }
    }
    if (closest?.id !== nearbyTarget?.id) {
      nearbyTarget = closest;
      onNearbyPrompt?.(closest?.label ?? null);
    }

    renderer.render(scene, camera);
  });
  loop.start();

  return {
    setNavigationMode,
    setMobileInput(dx, dz) {
      mobileDx = dx;
      mobileDz = dz;
    },
    resetCamera,
    triggerNearbyInteract() {
      if (nearbyTarget?.kind === 'species') onSelectSpecies?.(nearbyTarget.id);
      if (nearbyTarget?.kind === 'wing') onSelectWing?.(nearbyTarget.id);
    },
    dispose() {
      loop.stop();
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      envTex.dispose();
      disposeObjectHierarchy(scene);
      renderer.dispose();
      canvas.remove();
    },
  };
}
