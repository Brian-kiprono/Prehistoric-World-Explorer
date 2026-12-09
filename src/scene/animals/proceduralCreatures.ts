import * as THREE from 'three';
import { createCreatureSkinTexture } from '@/scene/core/proceduralTextures';
import type { FossilSpecimen } from '@/types/fossils';
import type { PrehistoricSpecies } from '@/types/species';

export interface CreatureRigParts {
  headGroup: THREE.Group;
  neckGroup: THREE.Group;
  torsoGroup: THREE.Group;
  tailGroup: THREE.Group;
  leftArmOrWing: THREE.Group;
  rightArmOrWing: THREE.Group;
  leftLegOrFin: THREE.Group;
  rightLegOrFin: THREE.Group;
  dorsalAccentGroup: THREE.Group;
}

export interface BuiltCreatureModel {
  root: THREE.Group;
  surfaceGroup: THREE.Group;
  skeletonGroup: THREE.Group;
  rig: CreatureRigParts;
  /** Base rest positions for smooth Exploded-View interpolation */
  restOffsets: Map<THREE.Object3D, THREE.Vector3>;
  explodeDirs: Map<THREE.Object3D, THREE.Vector3>;
  species: PrehistoricSpecies;
}

function makeLatheLimb(
  topR: number,
  midR: number,
  botR: number,
  length: number,
  radialSegments = 12,
): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(botR, 0.04 * length),
    new THREE.Vector2(midR, 0.48 * length),
    new THREE.Vector2(topR, 0.94 * length),
    new THREE.Vector2(0.001, length),
  ];
  const geo = new THREE.LatheGeometry(pts, radialSegments);
  geo.translate(0, -length, 0); // Pivot at top hip/shoulder joint
  geo.computeVertexNormals();
  return geo;
}

function makeTaperedBody(
  radii: Array<[number, number]>,
  radialSegments = 18,
): THREE.LatheGeometry {
  const pts = radii.map(([r, y]) => new THREE.Vector2(Math.max(0.001, r), y));
  const geo = new THREE.LatheGeometry(pts, radialSegments);
  geo.rotateZ(-Math.PI / 2); // Align spine along +X (front = +X, tail = -X)
  geo.computeVertexNormals();
  return geo;
}

function addEyePair(
  headGroup: THREE.Group,
  x: number,
  y: number,
  zOffset: number,
  radius: number,
  irisHex: string,
): void {
  const scleraMat = new THREE.MeshStandardMaterial({
    color: irisHex,
    roughness: 0.14,
    metalness: 0.05,
  });
  const pupilMat = new THREE.MeshStandardMaterial({
    color: 0x0b0c0e,
    roughness: 0.05,
    metalness: 0.1,
  });
  const eyeGeo = new THREE.SphereGeometry(radius, 12, 10);
  const pupilGeo = new THREE.SphereGeometry(radius * 0.52, 8, 8);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(eyeGeo, scleraMat);
    eye.position.set(x, y, side * zOffset);
    const pupil = new THREE.Mesh(pupilGeo, pupilMat);
    pupil.position.set(radius * 0.25, 0, side * radius * 0.62);
    eye.add(pupil);
    headGroup.add(eye);
  }
}

function buildSkeletonOverlay(species: PrehistoricSpecies): THREE.Group {
  const skel = new THREE.Group();
  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xe2dac8,
    roughness: 0.62,
    metalness: 0.04,
  });
  const darkCavityMat = new THREE.MeshStandardMaterial({
    color: 0x1a1c20,
    roughness: 0.85,
  });

  const isMarine = species.locomotion === 'aquatic-swimming';
  const isSauropod = species.archetype === 'sauropod';
  const isPterosaur = species.archetype === 'pterosaur';

  // Vertebral column along spline
  const spineCurve = new THREE.CatmullRomCurve3(
    isSauropod
      ? [
          new THREE.Vector3(-1.35, 0.72, 0),
          new THREE.Vector3(-0.55, 0.88, 0),
          new THREE.Vector3(0.15, 0.96, 0),
          new THREE.Vector3(0.55, 1.38, 0),
          new THREE.Vector3(0.95, 1.85, 0),
        ]
      : isMarine
        ? [
            new THREE.Vector3(-1.2, 0.6, 0),
            new THREE.Vector3(-0.4, 0.62, 0),
            new THREE.Vector3(0.25, 0.62, 0),
            new THREE.Vector3(0.75, 0.66, 0),
          ]
        : [
            new THREE.Vector3(-1.25, 0.82, 0),
            new THREE.Vector3(-0.45, 0.86, 0),
            new THREE.Vector3(0.15, 0.92, 0),
            new THREE.Vector3(0.62, 1.04, 0),
          ],
  );
  const spineTube = new THREE.Mesh(
    new THREE.TubeGeometry(spineCurve, 24, 0.045, 8, false),
    boneMat,
  );
  spineTube.castShadow = true;
  skel.add(spineTube);

  // Individual neural spine processes & ribcage rings
  const ribCount = 8;
  for (let i = 0; i < ribCount; i++) {
    const t = 0.38 + (i / ribCount) * 0.35;
    const pt = spineCurve.getPoint(t);
    const spineProc = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.14, 0.025), boneMat);
    spineProc.position.set(pt.x, pt.y + 0.08, 0);
    skel.add(spineProc);

    const ribRadius = 0.18 + Math.sin(((i + 1) / ribCount) * Math.PI) * 0.14;
    const rib = new THREE.Mesh(
      new THREE.TorusGeometry(ribRadius, 0.018, 6, 14, Math.PI * 1.45),
      boneMat,
    );
    rib.position.set(pt.x, pt.y - ribRadius * 0.65, 0);
    rib.rotation.y = Math.PI / 2;
    rib.rotation.z = Math.PI * 0.78;
    skel.add(rib);
  }

  // Osteological Skull with Orbit & Antorbital Fenestra
  const skullPos = spineCurve.getPoint(1);
  const skullGrp = new THREE.Group();
  skullGrp.position.copy(skullPos).add(new THREE.Vector3(0.16, 0.02, 0));

  const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.16), boneMat);
  const snout = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.12), boneMat);
  snout.position.set(0.24, -0.02, 0);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.055, 0.11), boneMat);
  jaw.position.set(0.12, -0.11, 0);
  jaw.rotation.z = -0.1;

  for (const side of [-1, 1]) {
    const fenestra = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.17), darkCavityMat);
    fenestra.position.set(0.08, 0.02, side * 0.01);
    skullGrp.add(fenestra);
  }
  skullGrp.add(cranium, snout, jaw);
  skel.add(skullGrp);

  // Skeletal Limbs (or Wings/Flippers)
  if (isPterosaur) {
    for (const side of [-1, 1]) {
      const wingBone = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.018, 1.35, 8), boneMat);
      wingBone.rotation.x = side * (Math.PI / 2 - 0.15);
      wingBone.position.set(0.22, 0.9, side * 0.7);
      skel.add(wingBone);
    }
  } else if (!isMarine) {
    const legOffsets: Array<[number, number]> =
      species.locomotion === 'bipedal-terrestrial'
        ? [[-0.08, 0.18], [-0.08, -0.18]]
        : [
            [-0.2, 0.2],
            [-0.2, -0.2],
            [0.35, 0.2],
            [0.35, -0.2],
          ];
    for (const [lx, lz] of legOffsets) {
      const femur = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.035, 0.44, 8), boneMat);
      femur.position.set(lx, 0.65, lz);
      femur.rotation.z = 0.18;
      const tibia = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.025, 0.42, 8), boneMat);
      tibia.position.set(lx - 0.05, 0.25, lz);
      tibia.rotation.z = -0.12;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.1), boneMat);
      foot.position.set(lx + 0.02, 0.02, lz);
      skel.add(femur, tibia, foot);
    }
  }

  return skel;
}

/**
 * Builds a 14–28 part anatomically proportioned 3D creature reconstruction
 * with distinct morphologies per clade, PBR textured materials, and grounded pivots.
 */
export function buildProceduralCreature(
  species: PrehistoricSpecies,
  maxAnisotropy = 4,
): BuiltCreatureModel {
  const root = new THREE.Group();
  const surfaceGroup = new THREE.Group();
  root.add(surfaceGroup);

  const skinTex = createCreatureSkinTexture(
    species.colorScheme.primaryHex,
    species.colorScheme.secondaryHex,
    species.colorScheme.integumentType,
    maxAnisotropy,
  );

  const primaryMat = new THREE.MeshStandardMaterial({
    map: skinTex,
    roughness: species.colorScheme.integumentType === 'smooth-skin' ? 0.38 : 0.72,
    metalness: 0.04,
  });
  const secondaryMat = new THREE.MeshStandardMaterial({
    color: species.colorScheme.secondaryHex,
    roughness: 0.62,
    metalness: 0.05,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: species.colorScheme.bellyHex,
    roughness: 0.78,
    metalness: 0.02,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: species.colorScheme.accentHex,
    roughness: 0.46,
    metalness: 0.08,
  });
  const toothMat = new THREE.MeshStandardMaterial({
    color: 0xe8e2d0,
    roughness: 0.25,
    metalness: 0.05,
  });

  const headGroup = new THREE.Group();
  const neckGroup = new THREE.Group();
  const torsoGroup = new THREE.Group();
  const tailGroup = new THREE.Group();
  const leftArmOrWing = new THREE.Group();
  const rightArmOrWing = new THREE.Group();
  const leftLegOrFin = new THREE.Group();
  const rightLegOrFin = new THREE.Group();
  const dorsalAccentGroup = new THREE.Group();

  surfaceGroup.add(
    torsoGroup,
    neckGroup,
    headGroup,
    tailGroup,
    leftArmOrWing,
    rightArmOrWing,
    leftLegOrFin,
    rightLegOrFin,
    dorsalAccentGroup,
  );

  const arch = species.archetype;

  if (arch === 'theropod-large' || arch === 'theropod-feathered' || arch === 'archaeopteryx') {
    const isSmall = arch !== 'theropod-large';
    const bodyScale = arch === 'archaeopteryx' ? 0.75 : 1.0;

    // Sculpted horizontal torso
    const torsoMesh = new THREE.Mesh(
      makeTaperedBody([
        [0.01, -0.58],
        [0.24, -0.34],
        [0.31, 0.02],
        [0.25, 0.36],
        [0.01, 0.54],
      ]),
      primaryMat,
    );
    torsoMesh.scale.set(1.0, 1.12, 0.82);
    torsoMesh.position.set(0, 0.96, 0);
    torsoMesh.castShadow = true;
    torsoGroup.add(torsoMesh);

    const bellyPlate = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), bellyMat);
    bellyPlate.scale.set(1.7, 0.65, 0.74);
    bellyPlate.position.set(0.02, 0.82, 0);
    torsoGroup.add(bellyPlate);

    // S-curved neck
    const neckCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.42, 0.98, 0),
      new THREE.Vector3(0.56, 1.12, 0),
      new THREE.Vector3(0.68, 1.24, 0),
    ]);
    const neckMesh = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 12, 0.13, 12, false), primaryMat);
    neckMesh.castShadow = true;
    neckGroup.add(neckMesh);

    // Sculpted theropod skull + jaws + teeth
    headGroup.position.set(0.7, 1.26, 0);
    const cranium = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.19), primaryMat);
    cranium.position.set(0.1, 0.02, 0);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.15, 0.14), primaryMat);
    snout.position.set(0.31, 0.0, 0);
    const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 0.13), secondaryMat);
    lowerJaw.position.set(0.18, -0.09, 0);
    lowerJaw.rotation.z = -0.08;
    cranium.castShadow = true;
    headGroup.add(cranium, snout, lowerJaw);

    // Brow crests (accentuated on Allosaurus)
    for (const side of [-1, 1]) {
      const crest = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.12, 6), accentMat);
      crest.rotation.z = -0.6;
      crest.position.set(0.14, 0.14, side * 0.075);
      headGroup.add(crest);
    }

    // Serrated teeth row
    for (let t = 0; t < 5; t++) {
      for (const side of [-1, 1]) {
        const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.055, 5), toothMat);
        tooth.rotation.z = Math.PI;
        tooth.position.set(0.16 + t * 0.055, -0.06, side * 0.055);
        headGroup.add(tooth);
      }
    }
    addEyePair(headGroup, 0.12, 0.06, 0.085, 0.03, '#D8A648');

    // Articulated tail
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.46, 0.96, 0),
      new THREE.Vector3(-0.88, 0.92, 0),
      new THREE.Vector3(-1.35, 0.94, 0),
      new THREE.Vector3(-1.75, 0.98, 0),
    ]);
    const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 16, 0.12, 10, false), primaryMat);
    tailMesh.scale.set(1, 1, 0.72);
    tailMesh.castShadow = true;
    tailGroup.add(tailMesh);

    if (isSmall) {
      // Feathered tail fan & winged forelimbs
      const fan = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.22, 0.45, 8), accentMat);
      fan.rotation.z = Math.PI / 2;
      fan.scale.set(0.2, 1, 1);
      fan.position.set(-1.62, 0.98, 0);
      tailGroup.add(fan);
    }

    // Forelimbs / Wings
    for (const [grp, side] of [
      [leftArmOrWing, 1],
      [rightArmOrWing, -1],
    ] as const) {
      grp.position.set(0.32, 0.86, side * 0.22);
      if (arch === 'archaeopteryx' || arch === 'theropod-feathered') {
        const arm = new THREE.Mesh(makeLatheLimb(0.04, 0.03, 0.02, 0.34), primaryMat);
        arm.rotation.z = 0.5;
        const wingFan = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.38, 0.03), accentMat);
        wingFan.position.set(-0.08, -0.18, side * 0.05);
        wingFan.rotation.y = side * 0.25;
        grp.add(arm, wingFan);
      } else {
        const arm = new THREE.Mesh(makeLatheLimb(0.045, 0.032, 0.022, 0.26), primaryMat);
        arm.rotation.z = 0.65;
        const claw = new THREE.Mesh(new THREE.ConeGeometry(0.015, 0.07, 6), toothMat);
        claw.position.set(0.16, -0.22, 0);
        claw.rotation.z = -1.2;
        grp.add(arm, claw);
      }
    }

    // Powerful bipedal hindlimbs (grounded at y = 0)
    for (const [grp, side] of [
      [leftLegOrFin, 1],
      [rightLegOrFin, -1],
    ] as const) {
      grp.position.set(-0.08, 0.88, side * 0.2);
      const thigh = new THREE.Mesh(makeLatheLimb(0.14, 0.11, 0.07, 0.46), primaryMat);
      thigh.rotation.z = 0.15;
      const shin = new THREE.Mesh(makeLatheLimb(0.07, 0.055, 0.042, 0.44), secondaryMat);
      shin.position.set(-0.06, -0.44, 0);
      shin.rotation.z = -0.18;
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.13), secondaryMat);
      foot.position.set(0.06, -0.85, 0);
      thigh.castShadow = true;
      shin.castShadow = true;
      grp.add(thigh, shin, foot);
    }

    root.scale.setScalar(bodyScale);
  } else if (arch === 'sauropod') {
    const isBrach = species.id.includes('brachiosaurus');
    // Barrel torso
    const torsoMesh = new THREE.Mesh(
      makeTaperedBody([
        [0.01, -0.68],
        [0.32, -0.35],
        [0.42, 0.05],
        [0.38, 0.45],
        [0.01, 0.66],
      ]),
      primaryMat,
    );
    torsoMesh.position.set(0, isBrach ? 1.15 : 0.98, 0);
    torsoMesh.rotation.z = isBrach ? 0.22 : 0.0;
    torsoMesh.castShadow = true;
    torsoGroup.add(torsoMesh);

    // Towering or sweeping neck
    const neckPts = isBrach
      ? [
          new THREE.Vector3(0.45, 1.24, 0),
          new THREE.Vector3(0.75, 1.85, 0),
          new THREE.Vector3(1.02, 2.5, 0),
        ]
      : [
          new THREE.Vector3(0.5, 1.04, 0),
          new THREE.Vector3(1.15, 1.18, 0),
          new THREE.Vector3(1.85, 1.28, 0),
        ];
    const neckCurve = new THREE.CatmullRomCurve3(neckPts);
    const neckMesh = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 18, 0.14, 12, false), primaryMat);
    neckMesh.castShadow = true;
    neckGroup.add(neckMesh);

    const headTip = neckPts[neckPts.length - 1];
    headGroup.position.set(headTip.x, headTip.y, 0);
    const headMesh = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.14), primaryMat);
    headMesh.position.set(0.12, 0, 0);
    const crest = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), accentMat);
    crest.position.set(0.04, 0.08, 0);
    headGroup.add(headMesh, crest);
    addEyePair(headGroup, 0.1, 0.04, 0.068, 0.022, '#C89B54');

    // Whip or counterbalance tail
    const tailPts = isBrach
      ? [new THREE.Vector3(-0.55, 0.98, 0), new THREE.Vector3(-1.2, 0.85, 0), new THREE.Vector3(-1.85, 0.78, 0)]
      : [new THREE.Vector3(-0.55, 0.96, 0), new THREE.Vector3(-1.4, 0.94, 0), new THREE.Vector3(-2.35, 0.96, 0)];
    const tailMesh = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tailPts), 18, 0.12, 10, false),
      primaryMat,
    );
    tailMesh.castShadow = true;
    tailGroup.add(tailMesh);

    // Columnar limbs
    const legSpecs: Array<[THREE.Group, number, number, number]> = [
      [leftArmOrWing, 0.4, 1, isBrach ? 1.15 : 0.86],
      [rightArmOrWing, 0.4, -1, isBrach ? 1.15 : 0.86],
      [leftLegOrFin, -0.38, 1, 0.94],
      [rightLegOrFin, -0.38, -1, 0.94],
    ];
    for (const [grp, lx, side, len] of legSpecs) {
      grp.position.set(lx, len, side * 0.28);
      const col = new THREE.Mesh(makeLatheLimb(0.13, 0.11, 0.11, len), primaryMat);
      col.castShadow = true;
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.14, 0.08, 12), secondaryMat);
      pad.position.set(0, -len + 0.04, 0);
      grp.add(col, pad);
    }
  } else if (arch === 'ceratopsian' || arch === 'stegosaur' || arch === 'mammoth') {
    const isSteg = arch === 'stegosaur';
    const isMam = arch === 'mammoth';
    const isCat = species.id === 'smilodon-fatalis';

    const torsoMesh = new THREE.Mesh(
      makeTaperedBody([
        [0.01, -0.62],
        [0.28, -0.32],
        [0.34, 0.04],
        [0.3, 0.38],
        [0.01, 0.56],
      ]),
      primaryMat,
    );
    torsoMesh.position.set(0, 0.78, 0);
    torsoMesh.castShadow = true;
    torsoGroup.add(torsoMesh);

    headGroup.position.set(0.56, isSteg ? 0.68 : 0.86, 0);

    if (isMam) {
      // Domed woolly head, trunk, and curved ivory tusks
      const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), primaryMat);
      cranium.scale.set(1.1, 1.2, 0.95);
      const trunkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.22, -0.02, 0),
        new THREE.Vector3(0.36, -0.28, 0),
        new THREE.Vector3(0.34, -0.62, 0),
        new THREE.Vector3(0.42, -0.74, 0),
      ]);
      const trunk = new THREE.Mesh(new THREE.TubeGeometry(trunkCurve, 14, 0.065, 10, false), primaryMat);
      headGroup.add(cranium, trunk);
      for (const side of [-1, 1]) {
        const tuskCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.18, -0.06, side * 0.1),
          new THREE.Vector3(0.55, -0.22, side * 0.2),
          new THREE.Vector3(0.82, 0.04, side * 0.18),
        ]);
        const tusk = new THREE.Mesh(new THREE.TubeGeometry(tuskCurve, 12, 0.032, 8, false), toothMat);
        headGroup.add(tusk);
      }
      addEyePair(headGroup, 0.16, 0.06, 0.21, 0.028, '#4A3525');
    } else if (isCat) {
      // Smilodon feline skull + elongated upper saber canines
      const skull = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.22), primaryMat);
      skull.position.set(0.12, 0, 0);
      const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.16), bellyMat);
      muzzle.position.set(0.28, -0.03, 0);
      headGroup.add(skull, muzzle);
      for (const side of [-1, 1]) {
        const saber = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.18, 6), toothMat);
        saber.rotation.z = Math.PI + 0.12;
        saber.position.set(0.3, -0.14, side * 0.055);
        headGroup.add(saber);
      }
      addEyePair(headGroup, 0.2, 0.05, 0.09, 0.028, '#D9A74A');
    } else if (isSteg) {
      // Narrow low head + 2 rows of dorsal osteoderm plates + 4-spike thagomizer
      const smallHead = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.13, 0.11), primaryMat);
      smallHead.position.set(0.18, -0.04, 0);
      headGroup.add(smallHead);
      addEyePair(headGroup, 0.16, 0.0, 0.055, 0.02, '#B6894A');

      const plateShape = new THREE.Shape();
      plateShape.moveTo(-0.1, 0);
      plateShape.lineTo(0, 0.34);
      plateShape.lineTo(0.12, 0.18);
      plateShape.lineTo(0.08, 0);
      const plateGeo = new THREE.ExtrudeGeometry(plateShape, { depth: 0.025, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01 });
      for (let i = 0; i < 6; i++) {
        const plate = new THREE.Mesh(plateGeo, accentMat);
        const s = 0.7 + Math.sin((i / 5) * Math.PI) * 0.55;
        plate.scale.set(s, s, 1);
        plate.position.set(-0.48 + i * 0.19, 0.98, i % 2 === 0 ? 0.05 : -0.075);
        plate.castShadow = true;
        dorsalAccentGroup.add(plate);
      }
    } else {
      // Triceratops frill + 3 horns + beak
      const skull = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.22, 0.24), primaryMat);
      skull.position.set(0.12, -0.02, 0);
      const frill = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.34, 0.07, 16), accentMat);
      frill.rotation.z = Math.PI / 2 - 0.35;
      frill.position.set(-0.08, 0.18, 0);
      frill.castShadow = true;
      const nasalHorn = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.14, 8), toothMat);
      nasalHorn.rotation.z = -0.7;
      nasalHorn.position.set(0.32, 0.09, 0);
      headGroup.add(skull, frill, nasalHorn);
      for (const side of [-1, 1]) {
        const browHorn = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.44, 10), toothMat);
        browHorn.rotation.z = -0.98;
        browHorn.position.set(0.28, 0.18, side * 0.11);
        headGroup.add(browHorn);
      }
      addEyePair(headGroup, 0.14, 0.04, 0.11, 0.025, '#C89B54');
    }

    // Tail
    const tailLen = isMam || isCat ? -0.82 : -1.45;
    const tailCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.5, 0.78, 0),
      new THREE.Vector3(tailLen * 0.65, 0.72, 0),
      new THREE.Vector3(tailLen, isSteg ? 0.85 : 0.64, 0),
    ]);
    const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 12, 0.09, 10, false), primaryMat);
    tailGroup.add(tailMesh);
    if (isSteg) {
      for (const side of [-1, 1]) {
        for (let s = 0; s < 2; s++) {
          const spike = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.24, 6), toothMat);
          spike.rotation.x = side * 0.85;
          spike.rotation.z = 0.3;
          spike.position.set(-1.32 - s * 0.12, 0.86, side * 0.12);
          tailGroup.add(spike);
        }
      }
    }

    // 4 Grounded legs
    for (const [grp, lx, side] of [
      [leftArmOrWing, 0.34, 1],
      [rightArmOrWing, 0.34, -1],
      [leftLegOrFin, -0.34, 1],
      [rightLegOrFin, -0.34, -1],
    ] as const) {
      grp.position.set(lx, 0.7, side * 0.24);
      const leg = new THREE.Mesh(makeLatheLimb(0.11, 0.09, 0.08, 0.7), primaryMat);
      leg.castShadow = true;
      grp.add(leg);
    }
  } else if (arch === 'synapsid-sail' || arch === 'amphibian-flathead') {
    const isSail = arch === 'synapsid-sail';
    const torsoMesh = new THREE.Mesh(
      makeTaperedBody([
        [0.01, -0.58],
        [0.2, -0.25],
        [0.24, 0.05],
        [0.21, 0.35],
        [0.01, 0.54],
      ]),
      primaryMat,
    );
    torsoMesh.scale.set(1, isSail ? 0.9 : 0.55, isSail ? 0.85 : 1.15);
    torsoMesh.position.set(0, isSail ? 0.42 : 0.24, 0);
    torsoMesh.castShadow = true;
    torsoGroup.add(torsoMesh);

    if (isSail) {
      const sailShape = new THREE.Shape();
      sailShape.moveTo(-0.46, 0);
      sailShape.quadraticCurveTo(0, 0.88, 0.44, 0);
      const sailGeo = new THREE.ExtrudeGeometry(sailShape, { depth: 0.03, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008 });
      const sail = new THREE.Mesh(sailGeo, accentMat);
      sail.position.set(0, 0.56, -0.015);
      sail.castShadow = true;
      dorsalAccentGroup.add(sail);
    }

    headGroup.position.set(0.56, isSail ? 0.44 : 0.24, 0);
    if (isSail) {
      const skull = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.16), primaryMat);
      skull.position.set(0.16, 0, 0);
      headGroup.add(skull);
      addEyePair(headGroup, 0.14, 0.06, 0.075, 0.025, '#C89B54');
    } else {
      // Boomerang Diplocaulus head
      const boomerang = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.45, 3), primaryMat);
      boomerang.rotation.z = -Math.PI / 2;
      boomerang.scale.set(0.35, 1, 1.45);
      headGroup.add(boomerang);
      addEyePair(headGroup, 0.1, 0.06, 0.08, 0.02, '#8CA37A');
    }

    const tailMesh = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.48, isSail ? 0.42 : 0.24, 0),
          new THREE.Vector3(-1.1, isSail ? 0.34 : 0.2, 0),
          new THREE.Vector3(-1.6, isSail ? 0.24 : 0.18, 0),
        ]),
        12,
        0.075,
        8,
        false,
      ),
      primaryMat,
    );
    tailGroup.add(tailMesh);

    const h = isSail ? 0.36 : 0.18;
    for (const [grp, lx, side] of [
      [leftArmOrWing, 0.3, 1],
      [rightArmOrWing, 0.3, -1],
      [leftLegOrFin, -0.3, 1],
      [rightLegOrFin, -0.3, -1],
    ] as const) {
      grp.position.set(lx, h, side * 0.22);
      const limb = new THREE.Mesh(makeLatheLimb(0.065, 0.05, 0.04, h), primaryMat);
      limb.rotation.x = side * 0.22;
      grp.add(limb);
    }
  } else if (arch === 'pterosaur') {
    const torsoMesh = new THREE.Mesh(
      makeTaperedBody([
        [0.01, -0.35],
        [0.16, 0],
        [0.01, 0.35],
      ]),
      primaryMat,
    );
    torsoMesh.position.set(0, 1.15, 0);
    torsoGroup.add(torsoMesh);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.085, 0.55, 10), primaryMat);
    neck.position.set(0.42, 1.32, 0);
    neck.rotation.z = -0.65;
    neckGroup.add(neck);

    headGroup.position.set(0.66, 1.54, 0);
    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.64, 8), secondaryMat);
    beak.rotation.z = -Math.PI / 2;
    beak.position.set(0.32, 0, 0);
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.03), accentMat);
    crest.position.set(-0.14, 0.08, 0);
    crest.rotation.z = 0.28;
    headGroup.add(beak, crest);
    addEyePair(headGroup, 0.04, 0.04, 0.05, 0.02, '#D8A648');

    // Broad pterosaur wing membranes
    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0);
    wingShape.lineTo(0.28, 0.1);
    wingShape.lineTo(0.08, 1.55);
    wingShape.lineTo(-0.26, 0.65);
    wingShape.closePath();
    const wingGeo = new THREE.ShapeGeometry(wingShape);
    const wingMat = new THREE.MeshStandardMaterial({
      color: species.colorScheme.bellyHex,
      roughness: 0.75,
      side: THREE.DoubleSide,
    });

    for (const [grp, side] of [
      [leftArmOrWing, 1],
      [rightArmOrWing, -1],
    ] as const) {
      grp.position.set(0.18, 1.2, side * 0.12);
      const spar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.015, 1.55, 8), primaryMat);
      spar.rotation.x = side * Math.PI * 0.5;
      spar.position.set(0.08, 0, side * 0.75);
      const mem = new THREE.Mesh(wingGeo, wingMat);
      mem.rotation.x = side * Math.PI * 0.5;
      grp.add(spar, mem);
    }

    for (const [grp, side] of [
      [leftLegOrFin, 1],
      [rightLegOrFin, -1],
    ] as const) {
      grp.position.set(-0.28, 1.12, side * 0.09);
      const leg = new THREE.Mesh(makeLatheLimb(0.035, 0.025, 0.02, 0.36), secondaryMat);
      leg.rotation.z = -1.2;
      grp.add(leg);
    }
  } else {
    // Aquatic & Arthropod swimmers: marine-mosasaur, marine-plesiosaur, placoderm-fish, anomalocaris
    const isPlesio = arch === 'marine-plesiosaur';
    const isDunk = arch === 'placoderm-fish';
    const isAnom = arch === 'anomalocaris';

    const torsoMesh = new THREE.Mesh(
      makeTaperedBody([
        [0.01, -0.78],
        [0.24, -0.35],
        [0.32, 0.1],
        [0.26, 0.45],
        [0.01, 0.65],
      ]),
      primaryMat,
    );
    torsoMesh.scale.set(1, isAnom ? 0.35 : 0.85, isAnom ? 1.2 : 0.85);
    torsoMesh.position.set(0, 0.68, 0);
    torsoMesh.castShadow = true;
    torsoGroup.add(torsoMesh);

    if (isPlesio) {
      const neckCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.45, 0.68, 0),
        new THREE.Vector3(0.95, 0.82, 0),
        new THREE.Vector3(1.38, 0.94, 0),
      ]);
      const neck = new THREE.Mesh(new THREE.TubeGeometry(neckCurve, 14, 0.075, 10, false), primaryMat);
      neckGroup.add(neck);
      headGroup.position.set(1.42, 0.96, 0);
    } else {
      headGroup.position.set(0.56, 0.68, 0);
    }

    if (isDunk) {
      const armorShield = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12), accentMat);
      armorShield.scale.set(1.35, 0.95, 0.92);
      const jawBlade = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.18), secondaryMat);
      jawBlade.position.set(0.18, -0.11, 0);
      jawBlade.rotation.z = -0.15;
      headGroup.add(armorShield, jawBlade);
      addEyePair(headGroup, 0.14, 0.06, 0.22, 0.032, '#C89B54');
    } else if (isAnom) {
      const headCarapace = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.24), primaryMat);
      headGroup.add(headCarapace);
      for (const side of [-1, 1]) {
        const appCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0.15, 0, side * 0.08),
          new THREE.Vector3(0.38, -0.05, side * 0.12),
          new THREE.Vector3(0.46, -0.14, side * 0.06),
        ]);
        const app = new THREE.Mesh(new THREE.TubeGeometry(appCurve, 8, 0.028, 6, false), accentMat);
        headGroup.add(app);
      }
      addEyePair(headGroup, 0.08, 0.08, 0.18, 0.038, '#E09A48');
    } else {
      const snout = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.5, 10), primaryMat);
      snout.rotation.z = -Math.PI / 2;
      snout.scale.set(0.75, 1, 0.8);
      snout.position.set(0.2, 0.0, 0);
      headGroup.add(snout);
      addEyePair(headGroup, 0.08, 0.04, 0.09, 0.024, '#C89B54');
    }

    // Tail & Fluke
    const tailMesh = new THREE.Mesh(
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.62, 0.68, 0),
          new THREE.Vector3(-1.15, 0.66, 0),
          new THREE.Vector3(-1.62, 0.62, 0),
        ]),
        14,
        0.11,
        10,
        false,
      ),
      primaryMat,
    );
    const fluke = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 4), secondaryMat);
    fluke.scale.set(0.2, 1, 0.7);
    fluke.position.set(-1.62, 0.62, 0);
    fluke.rotation.z = 0.5;
    tailGroup.add(tailMesh, fluke);

    // Hydrofoil flippers / lateral lobes
    for (const [grp, lx, side] of [
      [leftArmOrWing, 0.22, 1],
      [rightArmOrWing, 0.22, -1],
      [leftLegOrFin, -0.32, 1],
      [rightLegOrFin, -0.32, -1],
    ] as const) {
      grp.position.set(lx, 0.56, side * 0.2);
      const flipper = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55, 6), secondaryMat);
      flipper.scale.set(0.32, 1, 0.75);
      flipper.rotation.x = side * Math.PI * 0.45;
      flipper.position.set(0, 0, side * 0.25);
      grp.add(flipper);
    }
  }

  // Build osteological skeletal overlay (hidden initially; shown in Skeletal Mode)
  const skeletonGroup = buildSkeletonOverlay(species);
  skeletonGroup.visible = false;
  root.add(skeletonGroup);

  // Record rest positions & explosion vectors for smooth Exploded View
  const restOffsets = new Map<THREE.Object3D, THREE.Vector3>();
  const explodeDirs = new Map<THREE.Object3D, THREE.Vector3>();
  const entries: Array<[THREE.Object3D, THREE.Vector3]> = [
    [headGroup, new THREE.Vector3(0.55, 0.28, 0)],
    [neckGroup, new THREE.Vector3(0.28, 0.16, 0)],
    [torsoGroup, new THREE.Vector3(0, 0.1, 0)],
    [tailGroup, new THREE.Vector3(-0.62, 0.08, 0)],
    [leftArmOrWing, new THREE.Vector3(0.1, -0.05, 0.45)],
    [rightArmOrWing, new THREE.Vector3(0.1, -0.05, -0.45)],
    [leftLegOrFin, new THREE.Vector3(-0.12, -0.18, 0.42)],
    [rightLegOrFin, new THREE.Vector3(-0.12, -0.18, -0.42)],
    [dorsalAccentGroup, new THREE.Vector3(0, 0.55, 0)],
  ];
  for (const [obj, dir] of entries) {
    restOffsets.set(obj, obj.position.clone());
    explodeDirs.set(obj, dir);
  }

  return {
    root,
    surfaceGroup,
    skeletonGroup,
    rig: {
      headGroup,
      neckGroup,
      torsoGroup,
      tailGroup,
      leftArmOrWing,
      rightArmOrWing,
      leftLegOrFin,
      rightLegOrFin,
      dorsalAccentGroup,
    },
    restOffsets,
    explodeDirs,
    species,
  };
}

/**
 * Biomechanically grounded procedural locomotion & idle breathing update.
 * Uses zero per-frame allocations.
 */
export function updateProceduralCreatureAnimation(
  model: BuiltCreatureModel,
  elapsedSec: number,
  gait: 'idle' | 'walk' | 'swim' | 'fly',
  explodeAmount = 0,
  deltaSec = 0.016,
): void {
  const { rig, restOffsets, explodeDirs } = model;

  // Smoothly damp exploded-view separation
  for (const [obj, rest] of restOffsets.entries()) {
    const dir = explodeDirs.get(obj)!;
    const tx = rest.x + dir.x * explodeAmount;
    const ty = rest.y + dir.y * explodeAmount;
    const tz = rest.z + dir.z * explodeAmount;
    obj.position.x = THREE.MathUtils.damp(obj.position.x, tx, 8, deltaSec);
    obj.position.y = THREE.MathUtils.damp(obj.position.y, ty, 8, deltaSec);
    obj.position.z = THREE.MathUtils.damp(obj.position.z, tz, 8, deltaSec);
  }

  const breath = Math.sin(elapsedSec * 1.9) * 0.025;
  rig.torsoGroup.scale.y = 1 + breath;

  if (gait === 'fly') {
    const flap = Math.sin(elapsedSec * 4.2) * 0.42;
    rig.leftArmOrWing.rotation.x = flap;
    rig.rightArmOrWing.rotation.x = -flap;
    rig.headGroup.rotation.y = Math.sin(elapsedSec * 0.9) * 0.12;
  } else if (gait === 'swim') {
    const wave = Math.sin(elapsedSec * 3.1);
    rig.tailGroup.rotation.y = wave * 0.24;
    rig.torsoGroup.rotation.y = -wave * 0.06;
    rig.leftArmOrWing.rotation.z = Math.sin(elapsedSec * 2.6) * 0.22;
    rig.rightArmOrWing.rotation.z = Math.sin(elapsedSec * 2.6 + Math.PI) * 0.22;
    rig.leftLegOrFin.rotation.z = Math.sin(elapsedSec * 2.6 + 1.1) * 0.18;
    rig.rightLegOrFin.rotation.z = Math.sin(elapsedSec * 2.6 + 1.1 + Math.PI) * 0.18;
  } else if (gait === 'walk') {
    const stride = Math.sin(elapsedSec * 3.4);
    rig.leftLegOrFin.rotation.z = stride * 0.28;
    rig.rightLegOrFin.rotation.z = -stride * 0.28;
    rig.leftArmOrWing.rotation.z = -stride * 0.22;
    rig.rightArmOrWing.rotation.z = stride * 0.22;
    rig.tailGroup.rotation.y = stride * 0.1;
    rig.headGroup.rotation.y = Math.sin(elapsedSec * 1.2) * 0.1;
  } else {
    // Subtle attentive idle scanning
    rig.headGroup.rotation.y = Math.sin(elapsedSec * 0.8) * 0.14;
    rig.headGroup.rotation.z = Math.sin(elapsedSec * 1.3) * 0.04;
    rig.tailGroup.rotation.y = Math.sin(elapsedSec * 1.1) * 0.08;
  }
}

/**
 * Builds distinct, sculptural 3D fossil specimens for the Fossil Archive & Lab Inspector.
 */
export function buildProceduralFossil(fossil: FossilSpecimen): THREE.Group {
  const group = new THREE.Group();
  const fossilMat = new THREE.MeshStandardMaterial({
    color: fossil.fossilType === 'amber-inclusion' ? 0xc87d28 : 0xb8ad96,
    roughness: fossil.fossilType === 'amber-inclusion' ? 0.18 : 0.66,
    metalness: 0.06,
    transparent: fossil.fossilType === 'amber-inclusion',
    opacity: fossil.fossilType === 'amber-inclusion' ? 0.85 : 1,
  });
  const matrixMat = new THREE.MeshStandardMaterial({
    color: 0x4b473f,
    roughness: 0.88,
    metalness: 0.02,
  });

  if (fossil.shapeKind === 'ammonite') {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 48; i++) {
      const t = (i / 48) * Math.PI * 5.2;
      const r = 0.08 + (i / 48) * 0.72;
      pts.push(new THREE.Vector3(Math.cos(t) * r, Math.sin(t) * r, 0));
    }
    const spiral = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, 0.14, 12, false),
      fossilMat,
    );
    spiral.castShadow = true;
    spiral.position.y = 0.9;
    group.add(spiral);
  } else if (fossil.shapeKind === 'tooth') {
    const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.35, 16), fossilMat);
    tooth.scale.set(1.0, 1, 0.6);
    tooth.rotation.z = Math.PI + 0.15;
    tooth.position.y = 0.85;
    const rootBase = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.2, 0.45, 14), matrixMat);
    rootBase.scale.set(1, 1, 0.62);
    rootBase.position.y = 1.4;
    tooth.castShadow = true;
    group.add(tooth, rootBase);
  } else if (fossil.shapeKind === 'footprint' || fossil.shapeKind === 'leaf') {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.22, 1.35), matrixMat);
    slab.position.y = 0.25;
    slab.receiveShadow = true;
    slab.castShadow = true;
    group.add(slab);
    for (let t = -1; t <= 1; t++) {
      const toe = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.5, 4, 8), fossilMat);
      toe.rotation.x = Math.PI / 2;
      toe.rotation.z = t * 0.38;
      toe.position.set(t * 0.28, 0.37, 0);
      group.add(toe);
    }
  } else if (fossil.shapeKind === 'skull') {
    const cranium = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.62, 0.56), fossilMat);
    cranium.position.set(0, 0.82, 0);
    const orbitDark = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.58), matrixMat);
    orbitDark.position.set(0.18, 0.9, 0);
    const jaw = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.18, 0.44), fossilMat);
    jaw.position.set(0.05, 0.45, 0);
    jaw.rotation.z = -0.1;
    cranium.castShadow = true;
    group.add(cranium, orbitDark, jaw);
  } else {
    // Vertebra / Osteoderm / Egg
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.58, 16), fossilMat);
    core.rotation.z = Math.PI / 2;
    core.position.y = 0.68;
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.82, 0.1), fossilMat);
    spine.position.y = 1.15;
    core.castShadow = true;
    group.add(core, spine);
  }

  return group;
}
