import * as THREE from 'three';
import { MUSEUM_WINGS } from '@/data/exhibitions/museumDatabase';
import { SPECIES_DATABASE } from '@/data/species/speciesDatabase';
import { buildProceduralCreature } from '@/scene/animals/proceduralCreatures';
import {
  createContactShadowTexture,
  createMuseumStoneTexture,
} from '@/scene/core/proceduralTextures';

export interface MuseumSceneHandle {
  clickableMeshes: THREE.Object3D[];
  centerpieceGroup: THREE.Group;
  update: (elapsedSec: number) => void;
}

/**
 * Builds the 3D Virtual Natural History Museum Grand Rotunda:
 * travertine limestone floor, ribbed architectural arches, central skeletal mount,
 * and 5 interactive gallery plinths linked directly to MUSEUM_WINGS.
 */
export function buildMuseumScene(scene: THREE.Scene): MuseumSceneHandle {
  scene.background = new THREE.Color('#13161B');
  scene.fog = new THREE.FogExp2('#13161B', 0.018);

  // Warm museum spotlight + cool skylight hemisphere fill
  const hemi = new THREE.HemisphereLight(0xcdd8e6, 0x3b3228, 0.75);
  scene.add(hemi);

  const skyKey = new THREE.DirectionalLight(0xffe7c4, 1.35);
  skyKey.position.set(10, 22, 12);
  skyKey.castShadow = true;
  skyKey.shadow.mapSize.set(1024, 1024);
  skyKey.shadow.camera.left = -22;
  skyKey.shadow.camera.right = 22;
  skyKey.shadow.camera.top = 22;
  skyKey.shadow.camera.bottom = -22;
  skyKey.shadow.bias = -0.0004;
  scene.add(skyKey);

  const rimLight = new THREE.DirectionalLight(0x7fa2c9, 0.55);
  rimLight.position.set(-14, 10, -12);
  scene.add(rimLight);

  // Travertine stone floor
  const floorTex = createMuseumStoneTexture();
  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    roughness: 0.42,
    metalness: 0.06,
  });
  const floor = new THREE.Mesh(new THREE.CircleGeometry(28, 48), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Brass inlay ring around central rotunda plinth
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc89b54,
    roughness: 0.28,
    metalness: 0.85,
  });
  const rotundaRing = new THREE.Mesh(new THREE.RingGeometry(4.2, 4.35, 48), brassMat);
  rotundaRing.rotation.x = -Math.PI / 2;
  rotundaRing.position.y = 0.015;
  scene.add(rotundaRing);

  // Architectural limestone ribs & colonnade dome
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x2c3038,
    roughness: 0.72,
    metalness: 0.05,
  });
  const columnCount = 12;
  for (let i = 0; i < columnCount; i++) {
    const angle = (i / columnCount) * Math.PI * 2;
    const radius = 19.5;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 11.5, 12), stoneMat);
    col.position.set(Math.cos(angle) * radius, 5.75, Math.sin(angle) * radius);
    col.castShadow = true;
    col.receiveShadow = true;
    scene.add(col);

    // Overhead arch rib curving toward skylight oculus
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(angle) * radius, 11.2, Math.sin(angle) * radius),
      new THREE.Vector3(Math.cos(angle) * 11, 15.6, Math.sin(angle) * 11),
      new THREE.Vector3(Math.cos(angle) * 4.5, 17.4, Math.sin(angle) * 4.5),
    ]);
    const archRib = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 12, 0.24, 8, false), stoneMat);
    scene.add(archRib);
  }

  const oculusRing = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.32, 10, 40), brassMat);
  oculusRing.rotation.x = Math.PI / 2;
  oculusRing.position.y = 17.5;
  scene.add(oculusRing);

  // Central Rotunda Skeletal Mount (Tyrannosaurus rex skeleton)
  const centerpieceGroup = new THREE.Group();
  const centralPlinth = new THREE.Mesh(new THREE.CylinderGeometry(3.5, 3.8, 0.55, 32), stoneMat);
  centralPlinth.position.y = 0.275;
  centralPlinth.receiveShadow = true;
  centralPlinth.castShadow = true;
  centerpieceGroup.add(centralPlinth);

  const trex = SPECIES_DATABASE.find((s) => s.id === 'tyrannosaurus-rex') ?? SPECIES_DATABASE[0];
  const builtTrex = buildProceduralCreature(trex);
  builtTrex.surfaceGroup.visible = false;
  builtTrex.skeletonGroup.visible = true;
  builtTrex.root.scale.setScalar(2.1);
  builtTrex.root.position.y = 0.55;
  centerpieceGroup.add(builtTrex.root);
  scene.add(centerpieceGroup);

  // 5 Interactive Gallery Plinths arranged around the rotunda
  const clickableMeshes: THREE.Object3D[] = [];
  const shadowTex = createContactShadowTexture();
  const shadowMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.45,
  });

  MUSEUM_WINGS.forEach((wing, idx) => {
    const angle = ((idx / MUSEUM_WINGS.length) * Math.PI * 2) - Math.PI * 0.5;
    const dist = 11.8;
    const px = Math.cos(angle) * dist;
    const pz = Math.sin(angle) * dist;

    const plinth = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.9, 2.2), stoneMat);
    plinth.position.set(px, 0.45, pz);
    plinth.rotation.y = -angle + Math.PI / 2;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    plinth.userData = { wingId: wing.id };
    scene.add(plinth);
    clickableMeshes.push(plinth);

    // Brass trim plaque
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(2.86, 0.08, 2.26), brassMat);
    plaque.position.set(px, 0.9, pz);
    plaque.rotation.y = -angle + Math.PI / 2;
    scene.add(plaque);

    // Specimen preview mounted on the wing plinth
    const featId = wing.featuredSpeciesIds[0];
    const featSpecies = SPECIES_DATABASE.find((s) => s.id === featId) ?? SPECIES_DATABASE[0];
    const specimen = buildProceduralCreature(featSpecies);
    specimen.root.scale.setScalar(0.95);
    specimen.root.position.set(px, 0.94, pz);
    specimen.root.rotation.y = -angle + Math.PI;
    specimen.root.traverse((child) => {
      child.userData = { wingId: wing.id };
    });
    scene.add(specimen.root);
    clickableMeshes.push(specimen.root);

    const contact = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), shadowMat);
    contact.rotation.x = -Math.PI / 2;
    contact.position.set(px, 0.02, pz);
    scene.add(contact);
  });

  return {
    clickableMeshes,
    centerpieceGroup,
    update(elapsedSec: number) {
      centerpieceGroup.rotation.y = elapsedSec * 0.08;
    },
  };
}
