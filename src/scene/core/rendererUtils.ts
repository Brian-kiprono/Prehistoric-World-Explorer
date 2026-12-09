import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { QUALITY_PRESETS } from '@/app/config/appConfig';
import type { QualityPreset } from '@/types/services';

export interface WebGLCapabilityResult {
  supported: boolean;
  isSoftwareGl: boolean;
  rendererName: string;
  reason?: string;
}

export function probeWebGLCapability(): WebGLCapabilityResult {
  if (typeof document === 'undefined') {
    return { supported: false, isSoftwareGl: true, rendererName: 'SSR', reason: 'No DOM environment' };
  }
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      return {
        supported: false,
        isSoftwareGl: true,
        rendererName: 'Unavailable',
        reason: 'WebGL2/WebGL context could not be initialized in this browser.',
      };
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rendererName = String(gl.getParameter(param) ?? 'Unknown GPU');
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererName);
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return { supported: true, isSoftwareGl, rendererName };
  } catch (err) {
    return {
      supported: false,
      isSoftwareGl: true,
      rendererName: 'Error',
      reason: err instanceof Error ? err.message : 'WebGL probe failed',
    };
  }
}

export function createConfiguredRenderer(
  container: HTMLElement,
  quality: QualityPreset,
  isSoftwareGl: boolean,
): THREE.WebGLRenderer {
  const preset = QUALITY_PRESETS[quality];
  const renderer = new THREE.WebGLRenderer({
    antialias: !isSoftwareGl && preset.antialias,
    powerPreference: 'high-performance',
  });

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.setPixelRatio(
    isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, preset.maxPixelRatio),
  );
  renderer.setSize(container.clientWidth || 800, container.clientHeight || 500);
  renderer.shadowMap.enabled = !isSoftwareGl && preset.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  return renderer;
}

export function applyStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
): THREE.Texture {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  pmremGenerator.dispose();
  return envTex;
}

/**
 * Software-WebGL-safe frame pacing using WebGL2 fenceSync + 80ms rest after draw completion,
 * preventing SwiftShader headless browsers from starving the main thread while running at
 * full requestAnimationFrame speed on hardware GPUs.
 */
export function createLoopController(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
  onFrame: (deltaSec: number, elapsedSec: number) => void,
) {
  let active = true;
  let frameId = 0;
  const clock = new THREE.Clock();

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (!active) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function tick() {
    if (!active) return;
    const delta = Math.min(clock.getDelta(), 0.1);
    const elapsed = clock.getElapsedTime();
    onFrame(delta, elapsed);
    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }
  }

  function start() {
    active = true;
    clock.start();
    tick();
  }

  function stop() {
    active = false;
    cancelAnimationFrame(frameId);
    window.clearTimeout(frameId);
  }

  return { start, stop };
}

export function disposeObjectHierarchy(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
      obj.geometry?.dispose();
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const mat of mats) {
        if (!mat) continue;
        for (const key of Object.keys(mat)) {
          const val = (mat as unknown as Record<string, unknown>)[key];
          if (val && typeof val === 'object' && 'isTexture' in val) {
            (val as THREE.Texture).dispose();
          }
        }
        mat.dispose();
      }
    }
  });
}
