import * as THREE from 'three';
import { QUALITY_PRESETS } from '@/app/config/appConfig';
import { SPECIES_DATABASE } from '@/data/species/speciesDatabase';
import {
  buildProceduralCreature,
  type BuiltCreatureModel,
  updateProceduralCreatureAnimation,
} from '@/scene/animals/proceduralCreatures';
import {
  createContactShadowTexture,
  createTerrainTexture,
} from '@/scene/core/proceduralTextures';
import type { PrehistoricEnvironment } from '@/types/environments';
import type { QualityPreset } from '@/types/services';
import type { PrehistoricSpecies } from '@/types/species';

export interface WorldCreatureActor {
  species: PrehistoricSpecies;
  model: BuiltCreatureModel;
  shadowMesh: THREE.Mesh;
  position: THREE.Vector3;
  heading: number;
  targetAngle: number;
  speed: number;
  state: 'grazing' | 'patrolling' | 'resting' | 'swimming' | 'soaring';
  stateTimer: number;
  radius: number;
}

export interface WorldSceneHandle {
  actors: WorldCreatureActor[];
  clickableActors: THREE.Object3D[];
  getGroundHeight: (x: number, z: number) => number;
  isWaterAt: (x: number, z: number) => boolean;
  update: (deltaSec: number, elapsedSec: number) => void;
}

const WORLD_RADIUS = 58;
const _dummy = new THREE.Object3D();
const _tint = new THREE.Color();

export function computeTerrainHeight(
  biomeId: PrehistoricEnvironment['id'],
  x: number,
  z: number,
): number {
  const dist = Math.hypot(x, z);
  const rimLift = Math.max(0, (dist - 36) * 0.24);

  if (biomeId === 'ancient-ocean') {
    return (
      -3.8 +
      Math.sin(x * 0.09) * 0.8 +
      Math.cos(z * 0.11) * 0.7 +
      Math.sin((x + z) * 0.04) * 1.1 +
      rimLift * 0.4
    );
  }
  if (biomeId === 'ancient-desert') {
    // Wind-carved dunes and mesa rim
    return (
      Math.sin(x * 0.12 + Math.cos(z * 0.07) * 1.3) * 1.4 +
      Math.cos(z * 0.09) * 0.65 +
      rimLift * 1.2
    );
  }
  if (biomeId === 'prehistoric-wetlands') {
    // Low marshland with shallow channels (y < 0.05)
    const channel = Math.sin(x * 0.14 + z * 0.08) * 0.55;
    return channel + Math.cos(z * 0.18) * 0.22 + rimLift * 0.6;
  }

  // Jurassic Forest, Cretaceous Floodplain, Permian Landscape:
  // Gentle valley with meandering river trough around x = sin(z * 0.08) * 7
  const riverCenter = Math.sin(z * 0.075) * 8;
  const distToRiver = Math.abs(x - riverCenter);
  const riverDepression = Math.exp(-(distToRiver * distToRiver) / 18) * -1.35;
  const hills = Math.sin(x * 0.065) * 0.85 + Math.cos(z * 0.075) * 0.75;
  return hills + riverDepression + rimLift;
}

export function buildPrehistoricWorld(
  scene: THREE.Scene,
  env: PrehistoricEnvironment,
  quality: QualityPreset,
  maxAnisotropy = 4,
): WorldSceneHandle {
  const preset = QUALITY_PRESETS[quality];
  scene.background = new THREE.Color(env.skyHorizonHex);
  scene.fog = new THREE.FogExp2(env.fogHex, env.fogDensity);

  // Warm/cool directional + hemisphere lighting
  const hemi = new THREE.HemisphereLight(env.skyTopHex, env.groundSecondaryHex, 0.85);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(env.sunColorHex, env.sunIntensity);
  sun.position.set(28, 36, 22);
  sun.castShadow = preset.shadows;
  sun.shadow.mapSize.set(preset.shadowMapSize, preset.shadowMapSize);
  sun.shadow.camera.left = -35;
  sun.shadow.camera.right = 35;
  sun.shadow.camera.top = 35;
  sun.shadow.camera.bottom = -35;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);

  const getGroundHeight = (x: number, z: number) => computeTerrainHeight(env.id, x, z);
  const isWaterAt = (x: number, z: number) => {
    if (env.isUnderwater) return true;
    if (!env.hasWater) return false;
    return getGroundHeight(x, z) < 0.05;
  };

  // Terrain mesh extending well beyond playable zone to meet horizon fog seamlessly
  const terrainSize = 180;
  const segs = quality === 'low' ? 48 : 80;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, getGroundHeight(x, z));
  }
  terrainGeo.computeVertexNormals();

  const terrainTex = createTerrainTexture(env.groundPrimaryHex, env.groundSecondaryHex, 18);
  terrainTex.anisotropy = maxAnisotropy;
  const terrainMat = new THREE.MeshStandardMaterial({
    map: terrainTex,
    roughness: 0.9,
    metalness: 0.02,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // Water plane (River / Marsh / Ocean Surface overhead)
  let waterUniformTime: { value: number } | null = null;
  if (env.hasWater) {
    const waterGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, 42, 42);
    waterGeo.rotateX(-Math.PI / 2);
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(env.waterHex),
      roughness: 0.14,
      metalness: 0.12,
      transparent: true,
      opacity: env.isUnderwater ? 0.45 : 0.78,
      clearcoat: 0.85,
      side: env.isUnderwater ? THREE.DoubleSide : THREE.FrontSide,
    });
    const timeUniform = { value: 0 };
    waterUniformTime = timeUniform;
    waterMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = timeUniform;
      shader.vertexShader =
        `uniform float uTime;\n` +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          transformed.y += sin(transformed.x * 0.45 + uTime * 1.4) * 0.06
                         + cos(transformed.z * 0.35 + uTime * 1.1) * 0.05;
          `,
        );
    };
    const waterMesh = new THREE.Mesh(waterGeo, waterMat);
    waterMesh.position.y = env.isUnderwater ? 14.0 : 0.02;
    waterMesh.receiveShadow = true;
    scene.add(waterMesh);
  }

  // Instanced Rocks & Geological Outcrops (placed outside water unless underwater)
  const obstacles: Array<{ x: number; z: number; r: number }> = [];
  const rockCount = Math.round(48 * preset.vegetationMultiplier);
  const rockGeo = new THREE.DodecahedronGeometry(1.0, 1);
  const rockMat = new THREE.MeshStandardMaterial({
    color: env.id === 'ancient-desert' ? '#9B6B46' : '#575856',
    roughness: 0.86,
    metalness: 0.04,
  });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rocks.castShadow = preset.shadows;
  rocks.receiveShadow = true;

  let placedRocks = 0;
  for (let i = 0; i < rockCount * 3 && placedRocks < rockCount; i++) {
    const angle = i * 2.39996; // Golden angle distribution
    const radius = 8 + ((i * 19.7) % 52);
    const rx = Math.cos(angle) * radius;
    const rz = Math.sin(angle) * radius;
    const gy = getGroundHeight(rx, rz);
    if (!env.isUnderwater && env.hasWater && gy < 0.2) continue;

    const scale = 0.65 + (i % 5) * 0.42;
    _dummy.position.set(rx, gy + scale * 0.35, rz);
    _dummy.rotation.set((i % 3) * 0.3, angle, (i % 4) * 0.2);
    _dummy.scale.set(scale * 1.3, scale * 0.78, scale);
    _dummy.updateMatrix();
    rocks.setMatrixAt(placedRocks, _dummy.matrix);
    _tint.set(env.id === 'ancient-desert' ? '#A8744B' : '#5F6260').offsetHSL(0, 0, ((i % 7) - 3) * 0.025);
    rocks.setColorAt(placedRocks, _tint);
    obstacles.push({ x: rx, z: rz, r: scale * 1.4 });
    placedRocks++;
  }
  rocks.count = placedRocks;
  rocks.instanceMatrix.needsUpdate = true;
  if (rocks.instanceColor) rocks.instanceColor.needsUpdate = true;
  rocks.computeBoundingSphere();
  scene.add(rocks);

  // Biome-Specific Instanced Flora (Trees, Ferns/Cycads, Kelp, or Desert Mesas)
  const treeCount = Math.round(90 * env.vegetationDensity * preset.vegetationMultiplier);
  if (treeCount > 0) {
    const trunkGeo = new THREE.CylinderGeometry(0.14, 0.26, env.isUnderwater ? 4.2 : 5.4, 7);
    trunkGeo.translate(0, env.isUnderwater ? 2.1 : 2.7, 0);
    const trunkMat = new THREE.MeshStandardMaterial({
      color: env.isUnderwater ? '#2E5A4C' : '#4E3C2D',
      roughness: 0.88,
    });
    const canopyGeo = env.isUnderwater
      ? new THREE.CylinderGeometry(0.05, 0.5, 2.2, 6)
      : env.id === 'prehistoric-wetlands'
        ? new THREE.CylinderGeometry(0.35, 0.25, 2.6, 8)
        : new THREE.ConeGeometry(1.7, 3.6, 8);
    canopyGeo.translate(0, env.isUnderwater ? 3.5 : 5.2, 0);
    const canopyMat = new THREE.MeshStandardMaterial({
      color:
        env.id === 'permian-landscape'
          ? '#636B3F'
          : env.id === 'ancient-ocean'
            ? '#2E705D'
            : '#3D5F3D',
      roughness: 0.78,
    });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCount);
    trunks.castShadow = preset.shadows;
    canopies.castShadow = preset.shadows;

    let placedTrees = 0;
    for (let i = 0; i < treeCount * 3 && placedTrees < treeCount; i++) {
      const angle = i * 1.618033 * Math.PI * 2;
      const radius = 10 + ((i * 13.1) % 55);
      const tx = Math.cos(angle) * radius;
      const tz = Math.sin(angle) * radius;
      const gy = getGroundHeight(tx, tz);
      if (!env.isUnderwater && env.hasWater && gy < 0.35) continue;

      const s = 0.78 + ((i * 7) % 10) * 0.05;
      _dummy.position.set(tx, gy - 0.1, tz);
      _dummy.rotation.set(0, angle, 0);
      _dummy.scale.setScalar(s);
      _dummy.updateMatrix();
      trunks.setMatrixAt(placedTrees, _dummy.matrix);
      canopies.setMatrixAt(placedTrees, _dummy.matrix);
      _tint.set(env.id === 'ancient-ocean' ? '#367A63' : '#40633F').offsetHSL(0, 0, ((i % 5) - 2) * 0.03);
      canopies.setColorAt(placedTrees, _tint);
      obstacles.push({ x: tx, z: tz, r: 0.9 * s });
      placedTrees++;
    }
    trunks.count = placedTrees;
    canopies.count = placedTrees;
    trunks.instanceMatrix.needsUpdate = true;
    canopies.instanceMatrix.needsUpdate = true;
    if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
    trunks.computeBoundingSphere();
    canopies.computeBoundingSphere();
    scene.add(trunks, canopies);
  }

  // Spawn Native Prehistoric Wildlife with Controlled State Machines
  const actors: WorldCreatureActor[] = [];
  const clickableActors: THREE.Object3D[] = [];
  const shadowTex = createContactShadowTexture();
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.42,
  });

  const nativeSpecies = env.nativeSpeciesIds
    .map((id) => SPECIES_DATABASE.find((s) => s.id === id))
    .filter((s): s is PrehistoricSpecies => Boolean(s));

  nativeSpecies.forEach((species, idx) => {
    const model = buildProceduralCreature(species, maxAnisotropy);
    const scaleFactor =
      species.category === 'sauropods'
        ? 1.85
        : species.category === 'theropods' && species.estimatedLengthMeters.max > 6
          ? 1.45
          : species.category === 'early-arthropods'
            ? 0.85
            : 1.15;
    model.root.scale.setScalar(scaleFactor);

    // Find clear non-water (or underwater) spawn location
    let sx = Math.cos(idx * 2.1 + 0.6) * (10 + idx * 4.5);
    let sz = Math.sin(idx * 2.1 + 0.6) * (10 + idx * 4.5);
    for (let attempt = 0; attempt < 24; attempt++) {
      const a = idx * 1.4 + attempt * 0.55;
      const d = 8 + ((idx * 5 + attempt * 3) % 24);
      const cx = Math.cos(a) * d;
      const cz = Math.sin(a) * d;
      if (
        species.locomotion === 'aquatic-swimming' ||
        species.locomotion === 'powered-flight' ||
        !isWaterAt(cx, cz)
      ) {
        sx = cx;
        sz = cz;
        break;
      }
    }

    const baseY =
      species.locomotion === 'powered-flight'
        ? getGroundHeight(sx, sz) + 7.5 + (idx % 2) * 2.5
        : species.locomotion === 'aquatic-swimming'
          ? Math.max(getGroundHeight(sx, sz) + 2.2, 2.5)
          : getGroundHeight(sx, sz);

    const pos = new THREE.Vector3(sx, baseY, sz);
    model.root.position.copy(pos);
    model.root.traverse((c) => {
      c.userData = { speciesId: species.id };
    });
    scene.add(model.root);
    clickableActors.push(model.root);

    const shadowMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8 * scaleFactor, 2.8 * scaleFactor),
      shadowMat,
    );
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.set(sx, getGroundHeight(sx, sz) + 0.03, sz);
    shadowMesh.visible = species.locomotion !== 'powered-flight' && !env.isUnderwater;
    scene.add(shadowMesh);

    const initialState =
      species.locomotion === 'powered-flight'
        ? 'soaring'
        : species.locomotion === 'aquatic-swimming'
          ? 'swimming'
          : idx % 2 === 0
            ? 'patrolling'
            : 'grazing';

    actors.push({
      species,
      model,
      shadowMesh,
      position: pos,
      heading: idx * 1.3,
      targetAngle: idx * 1.3,
      speed:
        species.locomotion === 'powered-flight'
          ? 4.2
          : species.locomotion === 'aquatic-swimming'
            ? 2.8
            : species.diet === 'carnivore'
              ? 2.1
              : 1.35,
      state: initialState,
      stateTimer: 4 + (idx % 4) * 2.5,
      radius: 1.6 * scaleFactor,
    });
  });

  // Pre-allocated vectors for zero GC updates
  const _dir = new THREE.Vector3();

  return {
    actors,
    clickableActors,
    getGroundHeight,
    isWaterAt,
    update(deltaSec: number, elapsedSec: number) {
      if (waterUniformTime) {
        waterUniformTime.value = elapsedSec;
      }

      for (let i = 0; i < actors.length; i++) {
        const actor = actors[i];
        actor.stateTimer -= deltaSec;

        if (actor.stateTimer <= 0) {
          if (actor.species.locomotion === 'powered-flight') {
            actor.state = 'soaring';
            actor.targetAngle += 0.7;
            actor.stateTimer = 5;
          } else if (actor.species.locomotion === 'aquatic-swimming') {
            actor.state = 'swimming';
            actor.targetAngle += (Math.sin(elapsedSec + i) * 0.9);
            actor.stateTimer = 4.5;
          } else {
            const roll = (Math.sin(elapsedSec * 1.7 + i * 3.1) + 1) * 0.5;
            if (roll < 0.55) {
              actor.state = 'patrolling';
              actor.targetAngle = actor.heading + (roll - 0.25) * 2.4;
              actor.stateTimer = 5.5 + (i % 3);
            } else if (roll < 0.85) {
              actor.state = 'grazing';
              actor.stateTimer = 3.8;
            } else {
              actor.state = 'resting';
              actor.stateTimer = 3.2;
            }
          }
        }

        // Gentle boundary & obstacle steering
        const distFromCenter = Math.hypot(actor.position.x, actor.position.z);
        if (distFromCenter > WORLD_RADIUS * 0.68) {
          actor.targetAngle = Math.atan2(-actor.position.z, -actor.position.x);
        }

        // Smooth heading turn
        const angleDiff = Math.atan2(
          Math.sin(actor.targetAngle - actor.heading),
          Math.cos(actor.targetAngle - actor.heading),
        );
        actor.heading += angleDiff * Math.min(1, deltaSec * 1.6);

        const isMoving =
          actor.state === 'patrolling' ||
          actor.state === 'swimming' ||
          actor.state === 'soaring';

        if (isMoving) {
          const step = actor.speed * deltaSec;
          const nx = actor.position.x + Math.cos(actor.heading) * step;
          const nz = actor.position.z + Math.sin(actor.heading) * step;

          let blocked = false;
          if (
            actor.species.locomotion !== 'aquatic-swimming' &&
            actor.species.locomotion !== 'powered-flight'
          ) {
            if (isWaterAt(nx, nz)) {
              blocked = true;
            } else {
              for (let o = 0; o < obstacles.length; o++) {
                const ob = obstacles[o];
                if (Math.hypot(nx - ob.x, nz - ob.z) < ob.r + actor.radius * 0.6) {
                  blocked = true;
                  break;
                }
              }
            }
          }

          if (blocked) {
            actor.targetAngle += Math.PI * 0.65;
          } else {
            actor.position.x = nx;
            actor.position.z = nz;
          }
        }

        if (actor.species.locomotion === 'powered-flight') {
          actor.position.y = getGroundHeight(actor.position.x, actor.position.z) + 8.0 + Math.sin(elapsedSec * 0.8 + i) * 0.8;
        } else if (actor.species.locomotion === 'aquatic-swimming') {
          actor.position.y = Math.max(getGroundHeight(actor.position.x, actor.position.z) + 1.8, 2.2) + Math.sin(elapsedSec * 1.2 + i) * 0.45;
        } else {
          actor.position.y = getGroundHeight(actor.position.x, actor.position.z);
        }

        actor.model.root.position.copy(actor.position);
        // Model faces +X in local space, so yaw = -heading
        actor.model.root.rotation.y = -actor.heading;

        // Ground contact shadow
        if (actor.shadowMesh.visible) {
          actor.shadowMesh.position.set(
            actor.position.x,
            actor.position.y + 0.03,
            actor.position.z,
          );
        }

        const gait =
          actor.state === 'soaring'
            ? 'fly'
            : actor.state === 'swimming'
              ? 'swim'
              : actor.state === 'patrolling'
                ? 'walk'
                : 'idle';
        updateProceduralCreatureAnimation(actor.model, elapsedSec + i * 1.3, gait, 0, deltaSec);
      }
      void _dir;
    },
  };
}
