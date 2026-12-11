import * as THREE from 'three';
import {
  AuraStyle,
  FighterProfile,
  HairStyle,
  TransformationForm,
} from '../types/game';
import {
  addToonOutline,
  createAnimeFaceTexture,
  createCelMaterial,
  createContactShadowTexture,
  createOutfitTexture,
  createOutlineMaterial,
} from './toonMaterials';

export type FighterAnimState =
  | 'idle'
  | 'fly'
  | 'dash'
  | 'charge'
  | 'block'
  | 'punch_1'
  | 'punch_2'
  | 'kick_1'
  | 'heavy_slam'
  | 'ki_blast'
  | 'special_beam'
  | 'special_rush'
  | 'ultimate'
  | 'hit'
  | 'transform'
  | 'intro_sky_landing'
  | 'intro_power_flare'
  | 'intro_blade_draw'
  | 'intro_arms_crossed'
  | 'victory_fist'
  | 'victory_arms_crossed'
  | 'victory_blade_sheathe'
  | 'victory_aura_ascension'
  | 'defeat_kneel';

export interface FighterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  hips: THREE.Group;
  chest: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  hairGroup: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  leftHand: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  rightHand: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  tailGroup: THREE.Group;
  capeMesh: THREE.Mesh | null;
  energyBlade: THREE.Mesh | null;
  auraGroup: THREE.Group;
  auraSpikes: THREE.Mesh[];
  auraShell: THREE.Mesh;
  auraBolts: THREE.Mesh[];
  auraLight: THREE.PointLight;
  contactShadow: THREE.Mesh;
  profile: FighterProfile;
  currentFormIndex: number;
  outlineMat: THREE.MeshBasicMaterial;
}

function createHairMeshes(
  hairStyle: HairStyle,
  hairColor: string,
  outlineMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  const hairMat = createCelMaterial(hairColor);

  const addSpike = (
    radius: number,
    height: number,
    pos: [number, number, number],
    rot: [number, number, number],
    scale: [number, number, number] = [1, 1, 1]
  ) => {
    const geo = new THREE.ConeGeometry(radius, height, 6);
    geo.translate(0, height * 0.45, 0);
    const mesh = new THREE.Mesh(geo, hairMat);
    mesh.position.set(...pos);
    mesh.rotation.set(...rot);
    mesh.scale.set(...scale);
    addToonOutline(mesh, 1.07, outlineMat);
    group.add(mesh);
  };

  // Base hair cap
  if (hairStyle !== 'bald_gloss') {
    const capGeo = new THREE.SphereGeometry(0.245, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.62);
    const cap = new THREE.Mesh(capGeo, hairMat);
    cap.position.set(0, 0.02, -0.02);
    cap.rotation.x = -0.22;
    addToonOutline(cap, 1.05, outlineMat);
    group.add(cap);
  }

  switch (hairStyle) {
    case 'spiky_classic': {
      addSpike(0.11, 0.36, [0, 0.14, -0.06], [-0.45, 0, 0], [1.1, 1, 0.9]);
      addSpike(0.1, 0.34, [-0.14, 0.1, -0.04], [-0.3, 0, 0.65]);
      addSpike(0.1, 0.34, [0.14, 0.1, -0.04], [-0.3, 0, -0.65]);
      addSpike(0.09, 0.32, [-0.17, 0.02, -0.08], [-0.6, 0, 1.05]);
      addSpike(0.09, 0.32, [0.17, 0.02, -0.08], [-0.6, 0, -1.05]);
      addSpike(0.09, 0.28, [0, 0.04, -0.18], [-1.15, 0, 0]);
      // Front bangs
      addSpike(0.048, 0.22, [-0.07, 0.15, 0.16], [2.25, 0.15, 0.2]);
      addSpike(0.052, 0.24, [0.06, 0.15, 0.16], [2.25, -0.15, -0.2]);
      break;
    }
    case 'spiky_ascended': {
      addSpike(0.12, 0.48, [0, 0.15, -0.03], [-0.15, 0, 0], [1.1, 1.15, 0.95]);
      addSpike(0.11, 0.44, [-0.11, 0.14, -0.02], [-0.12, 0, 0.38]);
      addSpike(0.11, 0.44, [0.11, 0.14, -0.02], [-0.12, 0, -0.38]);
      addSpike(0.1, 0.38, [-0.17, 0.08, -0.06], [-0.35, 0, 0.78]);
      addSpike(0.1, 0.38, [0.17, 0.08, -0.06], [-0.35, 0, -0.78]);
      addSpike(0.09, 0.34, [0, 0.1, -0.16], [-0.75, 0, 0]);
      // Sharp golden bangs
      addSpike(0.045, 0.23, [0, 0.18, 0.17], [2.45, 0, 0]);
      addSpike(0.042, 0.2, [-0.09, 0.16, 0.15], [2.3, 0.2, 0.22]);
      addSpike(0.042, 0.2, [0.09, 0.16, 0.15], [2.3, -0.2, -0.22]);
      break;
    }
    case 'wild_mane': {
      // Dramatic SSJ3-inspired long wild mane + fierce brow spikes
      addSpike(0.12, 0.46, [0, 0.15, -0.04], [-0.25, 0, 0]);
      addSpike(0.11, 0.42, [-0.13, 0.13, -0.04], [-0.25, 0, 0.45]);
      addSpike(0.11, 0.42, [0.13, 0.13, -0.04], [-0.25, 0, -0.45]);
      // Long cascading back spikes
      for (let i = -2; i <= 2; i++) {
        addSpike(
          0.11,
          0.68 - Math.abs(i) * 0.06,
          [i * 0.08, 0.06, -0.18],
          [-2.35, i * 0.08, i * -0.1],
          [1.0, 1.0, 0.75]
        );
      }
      addSpike(0.05, 0.22, [-0.06, 0.17, 0.16], [2.35, 0.1, 0.18]);
      addSpike(0.05, 0.22, [0.06, 0.17, 0.16], [2.35, -0.1, -0.18]);
      break;
    }
    case 'short_bangs': {
      // Sleek parted bangs (Trunks / Android style)
      for (let i = -3; i <= 3; i++) {
        if (i === 0) continue;
        addSpike(
          0.048,
          0.24,
          [i * 0.05, 0.16, 0.15],
          [2.45, i * 0.12, i * -0.18],
          [1.1, 1, 0.65]
        );
      }
      addSpike(0.13, 0.25, [0, 0.05, -0.16], [-1.7, 0, 0], [1.4, 1, 0.7]);
      break;
    }
    case 'mohawk': {
      for (let i = 0; i < 4; i++) {
        addSpike(0.08, 0.34 - i * 0.03, [0, 0.16 - i * 0.03, 0.08 - i * 0.09], [-0.2 - i * 0.35, 0, 0], [0.65, 1, 1.15]);
      }
      break;
    }
    case 'bald_gloss': {
      // Subtle cranial brow ridge
      const ridgeGeo = new THREE.TorusGeometry(0.19, 0.02, 6, 16, Math.PI);
      const ridge = new THREE.Mesh(ridgeGeo, hairMat);
      ridge.position.set(0, 0.08, 0.04);
      ridge.rotation.x = Math.PI * 0.5;
      group.add(ridge);
      break;
    }
    case 'warrior_ponytail': {
      addSpike(0.1, 0.35, [0, 0.15, -0.02], [-0.3, 0, 0]);
      addSpike(0.09, 0.3, [-0.12, 0.12, -0.02], [-0.3, 0, 0.5]);
      addSpike(0.09, 0.3, [0.12, 0.12, -0.02], [-0.3, 0, -0.5]);
      // Thick long ponytail
      addSpike(0.095, 0.58, [0, 0.08, -0.22], [-2.15, 0, 0], [1, 1, 0.85]);
      addSpike(0.05, 0.22, [0.05, 0.16, 0.16], [2.3, -0.15, -0.2]);
      break;
    }
    case 'bio_horns': {
      addSpike(0.065, 0.38, [-0.14, 0.13, 0.02], [-0.25, 0, 0.65]);
      addSpike(0.065, 0.38, [0.14, 0.13, 0.02], [-0.25, 0, -0.65]);
      addSpike(0.11, 0.24, [0, 0.14, -0.04], [-0.4, 0, 0], [1.2, 1, 1.3]);
      break;
    }
    case 'flowing_instinct': {
      // Feathered upward instinct spikes
      addSpike(0.1, 0.42, [0, 0.15, -0.04], [-0.2, 0, 0]);
      addSpike(0.09, 0.38, [-0.12, 0.13, -0.03], [-0.15, 0, 0.48]);
      addSpike(0.09, 0.38, [0.12, 0.13, -0.03], [-0.15, 0, -0.48]);
      addSpike(0.085, 0.32, [-0.18, 0.05, -0.07], [-0.4, 0, 0.85]);
      addSpike(0.085, 0.32, [0.18, 0.05, -0.07], [-0.4, 0, -0.85]);
      addSpike(0.045, 0.2, [-0.07, 0.17, 0.16], [2.4, 0.2, 0.2]);
      addSpike(0.045, 0.2, [0.07, 0.17, 0.16], [2.4, -0.2, -0.2]);
      break;
    }
    case 'galactic_crest': {
      const crestGeo = new THREE.BoxGeometry(0.12, 0.22, 0.28);
      const crest = new THREE.Mesh(crestGeo, hairMat);
      crest.position.set(0, 0.2, -0.02);
      addToonOutline(crest, 1.07, outlineMat);
      group.add(crest);
      addSpike(0.06, 0.26, [-0.22, 0.04, -0.04], [-0.5, 0, 1.15]);
      addSpike(0.06, 0.26, [0.22, 0.04, -0.04], [-0.5, 0, -1.15]);
      break;
    }
  }

  return group;
}

function buildAuraSystem(
  form: TransformationForm
): {
  auraGroup: THREE.Group;
  auraSpikes: THREE.Mesh[];
  auraShell: THREE.Mesh;
  auraBolts: THREE.Mesh[];
  auraLight: THREE.PointLight;
} {
  const auraGroup = new THREE.Group();
  const auraSpikes: THREE.Mesh[] = [];
  const auraBolts: THREE.Mesh[] = [];

  const mainColor = new THREE.Color(form.auraColor);
  const secColor = new THREE.Color(form.auraSecondaryColor);

  // Inner translucent cel aura shell
  const shellGeo = new THREE.CylinderGeometry(0.56, 0.72, 2.35, 14, 1, true);
  shellGeo.translate(0, 1.15, 0);
  const shellMat = new THREE.MeshBasicMaterial({
    color: mainColor,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const auraShell = new THREE.Mesh(shellGeo, shellMat);
  auraGroup.add(auraShell);

  // Spiky flame blades arranged in dual concentric rings around fighter
  const spikeCount = form.auraStyle === 'divine_flare' || form.auraStyle === 'astral_prism' ? 16 : 12;
  for (let i = 0; i < spikeCount; i++) {
    const angle = (i / spikeCount) * Math.PI * 2;
    const isOuter = i % 2 === 0;
    const h = isOuter ? 2.15 : 1.55;
    const r = isOuter ? 0.34 : 0.25;
    const spikeGeo = new THREE.ConeGeometry(r, h, 4);
    spikeGeo.translate(0, h * 0.48, 0);
    const spikeMat = new THREE.MeshBasicMaterial({
      color: isOuter ? mainColor : secColor,
      transparent: true,
      opacity: isOuter ? 0.42 : 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const spike = new THREE.Mesh(spikeGeo, spikeMat);
    const ringRadius = isOuter ? 0.62 : 0.42;
    spike.position.set(Math.cos(angle) * ringRadius, 0.05, Math.sin(angle) * ringRadius);
    spike.rotation.y = -angle;
    spike.rotation.z = (isOuter ? -0.18 : 0.1) * Math.cos(angle);
    spike.rotation.x = (isOuter ? 0.18 : -0.1) * Math.sin(angle);
    spike.userData.baseAngle = angle;
    spike.userData.isOuter = isOuter;
    auraGroup.add(spike);
    auraSpikes.push(spike);
  }

  // Rising lightning / energy shards
  const boltCount = 8;
  for (let i = 0; i < boltCount; i++) {
    const boltGeo = new THREE.OctahedronGeometry(0.08, 0);
    boltGeo.scale(0.45, 2.2, 0.45);
    const boltMat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? secColor : mainColor,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const bolt = new THREE.Mesh(boltGeo, boltMat);
    const a = (i / boltCount) * Math.PI * 2;
    bolt.position.set(Math.cos(a) * 0.72, (i / boltCount) * 2.1, Math.sin(a) * 0.72);
    bolt.userData.phase = i * 0.85;
    bolt.userData.angle = a;
    auraGroup.add(bolt);
    auraBolts.push(bolt);
  }

  const auraLight = new THREE.PointLight(mainColor, 1.2, 6);
  auraLight.position.set(0, 1.2, 0);
  auraGroup.add(auraLight);

  return { auraGroup, auraSpikes, auraShell, auraBolts, auraLight };
}

export function buildFighterRig(
  profile: FighterProfile,
  formIndex = 0,
  options?: { castShadow?: boolean }
): FighterRig {
  const safeFormIndex = Math.max(0, Math.min(formIndex, profile.transformations.length - 1));
  const form = profile.transformations[safeFormIndex];
  const castShadow = options?.castShadow ?? true;
  const outlineMat = createOutlineMaterial('#07090f');

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const b = profile.body;
  const c = profile.colors;
  const mScale = form.muscleScale;

  // Contact shadow disc
  const shadowGeo = new THREE.PlaneGeometry(1.65, 1.65);
  shadowGeo.rotateX(-Math.PI / 2);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: createContactShadowTexture(),
    transparent: true,
    depthWrite: false,
    opacity: 0.55,
  });
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.position.y = 0.02;
  root.add(contactShadow);

  const outfitTex = createOutfitTexture(c.primaryOutfit, c.accentTrim, profile.texturePattern);
  const skinMat = createCelMaterial(c.skin);
  const primaryMat = createCelMaterial(c.primaryOutfit, { map: outfitTex });
  const secondaryMat = createCelMaterial(c.secondaryOutfit, { map: outfitTex });
  const accentMat = createCelMaterial(c.accentTrim);
  const bootsMat = createCelMaterial(c.bootsGloves);

  // Hips (centered at y = 0.96 scaled by height)
  const hips = new THREE.Group();
  hips.position.set(0, 0.96, 0);
  bodyPivot.add(hips);

  const pelvisGeo = new THREE.CylinderGeometry(0.18 * b.waistWidth, 0.16 * b.waistWidth, 0.2, 12);
  const pelvis = new THREE.Mesh(pelvisGeo, primaryMat);
  pelvis.castShadow = castShadow;
  addToonOutline(pelvis, 1.06, outlineMat);
  hips.add(pelvis);

  // Belt / Sash
  const beltGeo = new THREE.CylinderGeometry(0.195 * b.waistWidth, 0.195 * b.waistWidth, 0.085, 12);
  const belt = new THREE.Mesh(beltGeo, accentMat);
  belt.position.y = 0.09;
  addToonOutline(belt, 1.06, outlineMat);
  hips.add(belt);

  // Mystic robe waist skirt or Saiyan armor tassets
  if (profile.outfit === 'mystic_robe' || profile.outfit === 'gi_classic') {
    const skirtGeo = new THREE.CylinderGeometry(0.19 * b.waistWidth, 0.25 * b.waistWidth, 0.28, 12, 1, true);
    const skirtMat = createCelMaterial(
      profile.outfit === 'mystic_robe' ? c.primaryOutfit : c.accentTrim,
      { side: THREE.DoubleSide }
    );
    const skirt = new THREE.Mesh(skirtGeo, skirtMat);
    skirt.position.y = -0.06;
    hips.add(skirt);
  }

  // Chest / Torso
  const chest = new THREE.Group();
  chest.position.set(0, 0.12, 0);
  hips.add(chest);

  const torsoMat =
    profile.outfit === 'saiyan_armor' || profile.outfit === 'bio_carapace'
      ? secondaryMat
      : primaryMat;

  const torsoGeo = new THREE.CylinderGeometry(
    0.26 * b.chestWidth * mScale,
    0.175 * b.waistWidth,
    0.46,
    12
  );
  torsoGeo.scale(1, 1, 0.72 * b.chestDepth);
  const torso = new THREE.Mesh(torsoGeo, torsoMat);
  torso.position.y = 0.24;
  torso.castShadow = castShadow;
  addToonOutline(torso, 1.05, outlineMat);
  chest.add(torso);

  // Outfit-specific chest accents
  if (profile.outfit === 'gi_classic') {
    // Undershirt V-neck collar
    const innerGeo = new THREE.CylinderGeometry(0.14 * b.chestWidth, 0.08, 0.22, 10);
    innerGeo.scale(1, 1, 0.74 * b.chestDepth);
    const innerMesh = new THREE.Mesh(innerGeo, secondaryMat);
    innerMesh.position.set(0, 0.36, 0.03);
    chest.add(innerMesh);
  } else if (profile.outfit === 'saiyan_armor') {
    // Ribbed chest plates + shoulder straps
    const plateGeo = new THREE.BoxGeometry(0.38 * b.chestWidth * mScale, 0.22, 0.26 * b.chestDepth);
    const plate = new THREE.Mesh(plateGeo, secondaryMat);
    plate.position.set(0, 0.34, 0.015);
    addToonOutline(plate, 1.05, outlineMat);
    chest.add(plate);

    const trimGeo = new THREE.BoxGeometry(0.32 * b.chestWidth, 0.06, 0.28 * b.chestDepth);
    const trim = new THREE.Mesh(trimGeo, accentMat);
    trim.position.set(0, 0.25, 0.02);
    chest.add(trim);
  } else if (profile.outfit === 'tactical_vest') {
    // Open jacket flaps
    [-1, 1].forEach((dir) => {
      const flapGeo = new THREE.BoxGeometry(0.15 * b.chestWidth, 0.42, 0.24 * b.chestDepth);
      const flap = new THREE.Mesh(flapGeo, primaryMat);
      flap.position.set(dir * 0.13 * b.chestWidth, 0.23, 0.02);
      addToonOutline(flap, 1.05, outlineMat);
      chest.add(flap);
    });
    const innerShirt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18 * b.chestWidth, 0.15 * b.waistWidth, 0.42, 10),
      secondaryMat
    );
    innerShirt.scale.set(1, 1, 0.68);
    innerShirt.position.set(0, 0.23, 0.01);
    chest.add(innerShirt);
  } else if (profile.outfit === 'bio_carapace') {
    const coreGeo = new THREE.SphereGeometry(0.11, 12, 10);
    coreGeo.scale(1.1, 0.9, 0.55);
    const core = new THREE.Mesh(coreGeo, accentMat);
    core.position.set(0, 0.34, 0.15 * b.chestDepth);
    addToonOutline(core, 1.07, outlineMat);
    chest.add(core);
  }

  // Cape accessory
  let capeMesh: THREE.Mesh | null = null;
  if (profile.accessories.cape) {
    const capeGeo = new THREE.BoxGeometry(0.56 * b.shoulderWidth, 1.15, 0.04);
    capeGeo.translate(0, -0.55, 0);
    const capeMat = createCelMaterial(profile.accessories.capeColor, { side: THREE.DoubleSide });
    capeMesh = new THREE.Mesh(capeGeo, capeMat);
    capeMesh.position.set(0, 0.46, -0.17 * b.chestDepth);
    capeMesh.rotation.x = 0.14;
    addToonOutline(capeMesh, 1.04, outlineMat);
    chest.add(capeMesh);
  }

  // Back Sword accessory
  let energyBlade: THREE.Mesh | null = null;
  if (profile.accessories.backSword) {
    const scabbardGroup = new THREE.Group();
    scabbardGroup.position.set(-0.08, 0.26, -0.19 * b.chestDepth);
    scabbardGroup.rotation.z = -0.55;
    const scabbardGeo = new THREE.BoxGeometry(0.07, 0.92, 0.04);
    const scabbard = new THREE.Mesh(scabbardGeo, secondaryMat);
    addToonOutline(scabbard, 1.08, outlineMat);
    scabbardGroup.add(scabbard);
    const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.2, 8), accentMat);
    hilt.position.y = 0.54;
    scabbardGroup.add(hilt);
    chest.add(scabbardGroup);
  }

  // Tail accessory
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, -0.02, -0.15);
  hips.add(tailGroup);
  if (profile.accessories.tail) {
    const tailColor = profile.outfit === 'bio_carapace' ? c.secondaryOutfit : '#5c3317';
    const tailMat = createCelMaterial(tailColor);
    if (profile.accessories.tailWrapped) {
      const wrapGeo = new THREE.TorusGeometry(0.21 * b.waistWidth, 0.032, 8, 20);
      wrapGeo.rotateX(Math.PI / 2);
      const wrap = new THREE.Mesh(wrapGeo, tailMat);
      wrap.position.set(0, 0.11, 0.15);
      addToonOutline(wrap, 1.07, outlineMat);
      tailGroup.add(wrap);
    } else {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.08, -0.08, -0.25),
        new THREE.Vector3(-0.1, 0.04, -0.48),
        new THREE.Vector3(0.14, 0.22, -0.62),
      ]);
      const tailGeo = new THREE.TubeGeometry(curve, 14, 0.036, 8, false);
      const tailMesh = new THREE.Mesh(tailGeo, tailMat);
      addToonOutline(tailMesh, 1.08, outlineMat);
      tailGroup.add(tailMesh);
    }
  }

  // Neck & Head
  const neck = new THREE.Group();
  neck.position.set(0, 0.47, 0);
  chest.add(neck);

  const neckGeo = new THREE.CylinderGeometry(0.078 * b.neckThickness, 0.095 * b.neckThickness, 0.14, 10);
  const neckMesh = new THREE.Mesh(neckGeo, skinMat);
  neckMesh.position.y = 0.05;
  addToonOutline(neckMesh, 1.07, outlineMat);
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.18, 0.02);
  head.scale.setScalar(b.headScale);
  neck.add(head);

  const faceTex = createAnimeFaceTexture(c.skin, form.eyeColor, form.hairColor, profile.accessories.scar);
  const headGeo = new THREE.SphereGeometry(0.215, 20, 16);
  headGeo.scale(0.92, 1.08, 0.96);
  // Rotate sphere so UV center (0.5, 0.5) faces +Z
  headGeo.rotateY(-Math.PI / 2);
  const headMat = createCelMaterial('#ffffff', { map: faceTex });
  const headMesh = new THREE.Mesh(headGeo, headMat);
  headMesh.castShadow = castShadow;
  addToonOutline(headMesh, 1.055, outlineMat);
  head.add(headMesh);

  // Ears
  [-1, 1].forEach((dir) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
    ear.scale.set(0.55, 1.15, 0.7);
    ear.position.set(dir * 0.2, -0.01, -0.01);
    addToonOutline(ear, 1.08, outlineMat);
    head.add(ear);
  });

  // Scouter accessory
  if (profile.accessories.scouter) {
    const scouterGroup = new THREE.Group();
    const lensGeo = new THREE.BoxGeometry(0.11, 0.075, 0.02);
    const lensMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(profile.accessories.scouterColor),
      transparent: true,
      opacity: 0.72,
    });
    const lens = new THREE.Mesh(lensGeo, lensMat);
    lens.position.set(0.095, 0.02, 0.215);
    scouterGroup.add(lens);

    const earUnit = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.09, 0.1), accentMat);
    earUnit.position.set(0.21, 0.02, 0.04);
    addToonOutline(earUnit, 1.07, outlineMat);
    scouterGroup.add(earUnit);
    head.add(scouterGroup);
  }

  // Halo accessory
  if (profile.accessories.halo) {
    const haloGeo = new THREE.TorusGeometry(0.16, 0.018, 8, 24);
    haloGeo.rotateX(Math.PI / 2);
    const halo = new THREE.Mesh(
      haloGeo,
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    halo.position.set(0, 0.42, -0.02);
    head.add(halo);
  }

  // Hair Group
  const hairGroup = createHairMeshes(form.hairStyle, form.hairColor, outlineMat);
  head.add(hairGroup);

  // Arms Builder
  const buildArm = (dir: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(dir * 0.28 * b.shoulderWidth * mScale, 0.42, 0);
    chest.add(shoulder);

    // Deltoid / Pauldron
    const deltGeo = new THREE.SphereGeometry(0.105 * b.shoulderBulk * mScale, 12, 10);
    const delt = new THREE.Mesh(
      deltGeo,
      profile.outfit === 'saiyan_armor' || profile.outfit === 'bio_carapace'
        ? secondaryMat
        : profile.outfit === 'tactical_vest'
        ? primaryMat
        : skinMat
    );
    delt.castShadow = castShadow;
    addToonOutline(delt, 1.06, outlineMat);
    shoulder.add(delt);

    if (profile.outfit === 'saiyan_armor') {
      const pauldronGeo = new THREE.BoxGeometry(0.22 * b.shoulderBulk, 0.07, 0.2);
      const pauldron = new THREE.Mesh(pauldronGeo, secondaryMat);
      pauldron.position.set(dir * 0.06, 0.06, 0);
      pauldron.rotation.z = dir * -0.25;
      addToonOutline(pauldron, 1.06, outlineMat);
      shoulder.add(pauldron);
    }

    // Upper Arm
    const upperArmGeo = new THREE.CylinderGeometry(
      0.08 * b.armThickness * mScale,
      0.07 * b.armThickness * mScale,
      0.29,
      10
    );
    upperArmGeo.translate(0, -0.15, 0);
    const upperArmMat = profile.outfit === 'tactical_vest' ? primaryMat : skinMat;
    const upperArm = new THREE.Mesh(upperArmGeo, upperArmMat);
    upperArm.castShadow = castShadow;
    addToonOutline(upperArm, 1.06, outlineMat);
    shoulder.add(upperArm);

    // Elbow & Forearm
    const elbow = new THREE.Group();
    elbow.position.set(0, -0.3, 0);
    shoulder.add(elbow);

    const forearmGeo = new THREE.CylinderGeometry(
      0.072 * b.forearmBulk * mScale,
      0.056 * b.forearmBulk * mScale,
      0.27,
      10
    );
    forearmGeo.translate(0, -0.135, 0);
    const forearm = new THREE.Mesh(forearmGeo, skinMat);
    forearm.castShadow = castShadow;
    addToonOutline(forearm, 1.06, outlineMat);
    elbow.add(forearm);

    // Wristband / Gauntlet
    const wristGeo = new THREE.CylinderGeometry(
      0.066 * b.forearmBulk * mScale,
      0.06 * b.forearmBulk * mScale,
      0.11,
      10
    );
    const wrist = new THREE.Mesh(wristGeo, bootsMat);
    wrist.position.y = -0.22;
    addToonOutline(wrist, 1.07, outlineMat);
    elbow.add(wrist);

    // Fist / Hand
    const hand = new THREE.Group();
    hand.position.set(0, -0.3, 0);
    elbow.add(hand);

    const fistGeo = new THREE.SphereGeometry(0.064 * b.forearmBulk, 10, 8);
    fistGeo.scale(0.95, 1.15, 1.05);
    const fistMat = profile.outfit === 'saiyan_armor' ? bootsMat : skinMat;
    const fist = new THREE.Mesh(fistGeo, fistMat);
    addToonOutline(fist, 1.07, outlineMat);
    hand.add(fist);

    return { shoulder, elbow, hand };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Energy blade mesh attached to right hand for blade_arts combo style
  if (profile.combat.comboStyle === 'blade_arts') {
    const bladeGeo = new THREE.ConeGeometry(0.055, 0.92, 4);
    bladeGeo.translate(0, 0.45, 0);
    const bladeMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(profile.combat.kiColor),
      transparent: true,
      opacity: 0.85,
    });
    energyBlade = new THREE.Mesh(bladeGeo, bladeMat);
    energyBlade.rotation.x = Math.PI / 2;
    energyBlade.visible = false;
    rightArm.hand.add(energyBlade);
  }

  // Legs Builder
  const buildLeg = (dir: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(dir * 0.125 * b.waistWidth, -0.06, 0);
    hips.add(hip);

    const thighGeo = new THREE.CylinderGeometry(
      0.108 * b.legThickness * mScale,
      0.085 * b.legThickness * mScale,
      0.42,
      10
    );
    thighGeo.translate(0, -0.21, 0);
    const legMat = profile.outfit === 'saiyan_armor' ? primaryMat : primaryMat;
    const thigh = new THREE.Mesh(thighGeo, legMat);
    thigh.castShadow = castShadow;
    addToonOutline(thigh, 1.06, outlineMat);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    hip.add(knee);

    const shinGeo = new THREE.CylinderGeometry(
      0.084 * b.calfBulk * mScale,
      0.062 * b.calfBulk * mScale,
      0.38,
      10
    );
    shinGeo.translate(0, -0.19, 0);
    const shin = new THREE.Mesh(shinGeo, bootsMat);
    shin.castShadow = castShadow;
    addToonOutline(shin, 1.06, outlineMat);
    knee.add(shin);

    // Boot Foot
    const footGeo = new THREE.BoxGeometry(0.11 * b.calfBulk, 0.09, 0.22);
    const foot = new THREE.Mesh(footGeo, bootsMat);
    foot.position.set(0, -0.41, 0.045);
    foot.castShadow = castShadow;
    addToonOutline(foot, 1.06, outlineMat);
    knee.add(foot);

    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Aura System
  const aura = buildAuraSystem(form);
  aura.auraGroup.visible = false;
  bodyPivot.add(aura.auraGroup);

  // Scale whole rig by height
  bodyPivot.scale.setScalar(b.height);

  return {
    root,
    bodyPivot,
    hips,
    chest,
    neck,
    head,
    hairGroup,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    leftHand: leftArm.hand,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    rightHand: rightArm.hand,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    tailGroup,
    capeMesh,
    energyBlade,
    auraGroup: aura.auraGroup,
    auraSpikes: aura.auraSpikes,
    auraShell: aura.auraShell,
    auraBolts: aura.auraBolts,
    auraLight: aura.auraLight,
    contactShadow,
    profile,
    currentFormIndex: safeFormIndex,
    outlineMat,
  };
}

export function applyFormToRig(rig: FighterRig, formIndex: number) {
  const safeIdx = Math.max(0, Math.min(formIndex, rig.profile.transformations.length - 1));
  const form = rig.profile.transformations[safeIdx];
  rig.currentFormIndex = safeIdx;

  // Swap Hair
  rig.head.remove(rig.hairGroup);
  rig.hairGroup = createHairMeshes(form.hairStyle, form.hairColor, rig.outlineMat);
  rig.head.add(rig.hairGroup);

  // Update Face Eye Color
  const headMesh = rig.head.children[0] as THREE.Mesh;
  if (headMesh && headMesh.material instanceof THREE.MeshToonMaterial) {
    headMesh.material.map = createAnimeFaceTexture(
      rig.profile.colors.skin,
      form.eyeColor,
      form.hairColor,
      rig.profile.accessories.scar
    );
    headMesh.material.needsUpdate = true;
  }

  // Rebuild Aura
  const wasVisible = rig.auraGroup.visible;
  rig.bodyPivot.remove(rig.auraGroup);
  const nextAura = buildAuraSystem(form);
  nextAura.auraGroup.visible = wasVisible;
  rig.auraGroup = nextAura.auraGroup;
  rig.auraSpikes = nextAura.auraSpikes;
  rig.auraShell = nextAura.auraShell;
  rig.auraBolts = nextAura.auraBolts;
  rig.auraLight = nextAura.auraLight;
  rig.bodyPivot.add(rig.auraGroup);
}

export function updateAuraVisuals(
  rig: FighterRig,
  time: number,
  active: boolean,
  intensityBoost = 1.0,
  auraStyle?: AuraStyle
) {
  rig.auraGroup.visible = active;
  if (!active) return;

  const form = rig.profile.transformations[rig.currentFormIndex];
  const style = auraStyle ?? form.auraStyle;
  const power = form.auraIntensity * intensityBoost;

  rig.auraLight.intensity = (1.1 + Math.sin(time * 24) * 0.35) * power;
  rig.auraShell.scale.set(
    1 + Math.sin(time * 18) * 0.06,
    1 + Math.cos(time * 22) * 0.07,
    1 + Math.sin(time * 18) * 0.06
  );

  for (let i = 0; i < rig.auraSpikes.length; i++) {
    const spike = rig.auraSpikes[i];
    const phase = time * (style === 'bio_lightning' ? 28 : 18) + i * 1.17;
    const flicker = 0.8 + Math.sin(phase) * 0.28;
    spike.scale.set(
      (0.85 + power * 0.15) * (0.9 + Math.cos(phase) * 0.12),
      flicker * (0.85 + power * 0.25),
      0.85 + power * 0.15
    );
    if (style === 'abyss_storm' || style === 'astral_prism') {
      spike.rotation.y += 0.025;
    }
  }

  for (let i = 0; i < rig.auraBolts.length; i++) {
    const bolt = rig.auraBolts[i];
    const p = (time * 2.4 + (bolt.userData.phase as number)) % 2.4;
    const a = (bolt.userData.angle as number) + time * (style === 'astral_prism' ? 2.4 : 0.8);
    const radius = 0.55 + Math.sin(time * 8 + i) * 0.18;
    bolt.position.set(Math.cos(a) * radius, p, Math.sin(a) * radius);
    bolt.rotation.y = a;
    bolt.scale.setScalar(0.8 + Math.sin(time * 30 + i) * 0.35);
  }
}

function dampAngle(cur: number, target: number, lambda: number, dt: number): number {
  return THREE.MathUtils.damp(cur, target, lambda, dt);
}

export function animateFighterRig(
  rig: FighterRig,
  state: FighterAnimState,
  time: number,
  dt: number,
  stateProgress = 0
) {
  const speed = 18;
  const breath = Math.sin(time * 4.5);

  // Target joint angles
  let bodyRx = 0, bodyRy = 0, bodyRz = 0, bodyY = 0;
  let chestRx = 0, chestRy = 0;
  let headRx = 0, headRy = 0;
  let lShX = -0.35, lShY = 0, lShZ = 0.22, lElX = -1.1;
  let rShX = -0.35, rShY = 0, rShZ = -0.22, rElX = -1.1;
  let lHipX = -0.15, lHipZ = 0.1, lKneeX = 0.25;
  let rHipX = 0.18, rHipZ = -0.1, rKneeX = 0.25;

  if (rig.energyBlade) {
    rig.energyBlade.visible =
      state === 'punch_1' ||
      state === 'punch_2' ||
      state === 'heavy_slam' ||
      state === 'special_rush' ||
      state === 'intro_blade_draw' ||
      state === 'victory_blade_sheathe';
  }

  switch (state) {
    case 'idle': {
      bodyY = breath * 0.035;
      chestRx = 0.08;
      chestRy = -0.28;
      headRy = 0.25;
      lShX = -0.65;
      lShZ = 0.25;
      lElX = -1.35;
      rShX = -0.45;
      rShZ = -0.28;
      rElX = -1.2;
      lHipX = -0.22;
      lKneeX = 0.32;
      rHipX = 0.18;
      rKneeX = 0.28;
      break;
    }
    case 'fly':
    case 'dash': {
      const intense = state === 'dash';
      bodyRx = intense ? 0.85 : 0.38;
      bodyY = Math.sin(time * 12) * 0.04;
      headRx = intense ? -0.65 : -0.28;
      lShX = 0.65;
      lShZ = 0.28;
      lElX = -0.2;
      rShX = 0.65;
      rShZ = -0.28;
      rElX = -0.2;
      lHipX = 0.15;
      lKneeX = 0.4;
      rHipX = 0.35;
      rKneeX = 0.15;
      break;
    }
    case 'charge':
    case 'transform': {
      const shake = Math.sin(time * 48) * 0.04;
      bodyY = -0.08;
      bodyRz = shake;
      chestRx = -0.22;
      headRx = state === 'transform' ? -0.45 : -0.2;
      lShX = -0.45;
      lShZ = 0.65;
      lElX = -1.55;
      rShX = -0.45;
      rShZ = -0.65;
      rElX = -1.55;
      lHipX = -0.35;
      lHipZ = 0.32;
      lKneeX = 0.62;
      rHipX = -0.35;
      rHipZ = -0.32;
      rKneeX = 0.62;
      break;
    }
    case 'block': {
      chestRx = 0.14;
      lShX = -1.25;
      lShY = -0.55;
      lElX = -1.6;
      rShX = -1.25;
      rShY = 0.55;
      rElX = -1.6;
      lHipX = -0.25;
      lKneeX = 0.45;
      rHipX = 0.2;
      rKneeX = 0.35;
      break;
    }
    case 'punch_1': {
      chestRy = -0.75;
      headRy = 0.65;
      rShX = -1.55;
      rShY = 0.2;
      rElX = -0.1;
      lShX = 0.35;
      lElX = -1.4;
      lHipX = -0.3;
      lKneeX = 0.45;
      rHipX = 0.35;
      break;
    }
    case 'punch_2': {
      chestRy = 0.75;
      headRy = -0.65;
      lShX = -1.58;
      lShY = -0.2;
      lElX = -0.1;
      rShX = 0.35;
      rElX = -1.4;
      lHipX = 0.3;
      rHipX = -0.3;
      rKneeX = 0.45;
      break;
    }
    case 'kick_1': {
      bodyRz = 0.45;
      chestRy = 0.4;
      rHipX = -1.55;
      rHipZ = -0.35;
      rKneeX = 0.1;
      lHipX = 0.2;
      lKneeX = 0.2;
      lShX = -0.5;
      lShZ = 0.6;
      rShX = 0.3;
      rShZ = -0.5;
      break;
    }
    case 'heavy_slam': {
      bodyRx = 0.45;
      lShX = -1.95 + stateProgress * 1.4;
      lShZ = 0.2;
      lElX = -0.25;
      rShX = -1.95 + stateProgress * 1.4;
      rShZ = -0.2;
      rElX = -0.25;
      break;
    }
    case 'ki_blast': {
      chestRy = -0.35;
      rShX = -1.45;
      rElX = -0.15;
      lShX = -1.1;
      lElX = -0.6;
      break;
    }
    case 'special_beam': {
      if (stateProgress < 0.45) {
        // Gather at hip (Kame/Galick stance)
        chestRy = 0.7;
        lShX = -0.6;
        lShY = -0.6;
        lElX = -1.2;
        rShX = -0.6;
        rShY = -0.9;
        rElX = -1.2;
      } else {
        // Double palm forward blast
        chestRx = 0.22;
        lShX = -1.55;
        lShZ = -0.15;
        lElX = -0.05;
        rShX = -1.55;
        rShZ = 0.15;
        rElX = -0.05;
      }
      break;
    }
    case 'special_rush': {
      const f = Math.sin(time * 36);
      bodyRx = 0.32;
      chestRy = f * 0.7;
      lShX = -1.45 + f * 0.45;
      lElX = -0.25;
      rShX = -1.45 - f * 0.45;
      rElX = -0.25;
      break;
    }
    case 'ultimate': {
      if (stateProgress < 0.5) {
        // Arms raised gathering cosmic sphere
        chestRx = -0.25;
        headRx = -0.35;
        lShX = -2.85;
        lShZ = 0.22;
        lElX = -0.1;
        rShX = -2.85;
        rShZ = -0.22;
        rElX = -0.1;
      } else {
        // Unleash forward
        bodyRx = 0.35;
        lShX = -1.55;
        lElX = -0.05;
        rShX = -1.55;
        rElX = -0.05;
      }
      break;
    }
    case 'hit': {
      bodyRx = -0.45;
      chestRx = -0.35;
      headRx = -0.4;
      lShX = -0.2;
      lShZ = 0.85;
      rShX = -0.2;
      rShZ = -0.85;
      lHipX = 0.2;
      rHipX = 0.35;
      break;
    }
    case 'intro_sky_landing': {
      bodyY = stateProgress < 0.5 ? (1 - stateProgress * 2) * 3.5 : 0;
      lHipX = stateProgress > 0.5 ? -0.5 : 0.1;
      lKneeX = stateProgress > 0.5 ? 0.9 : 0.2;
      rShX = -0.55;
      break;
    }
    case 'intro_power_flare': {
      chestRx = -0.18;
      lShX = -0.5;
      lShZ = 0.7;
      lElX = -1.3;
      rShX = -0.5;
      rShZ = -0.7;
      rElX = -1.3;
      break;
    }
    case 'intro_blade_draw': {
      chestRy = -0.4;
      rShX = -1.35;
      rShZ = -0.45;
      rElX = -0.25;
      lShX = -0.4;
      lElX = -1.1;
      break;
    }
    case 'intro_arms_crossed':
    case 'victory_arms_crossed': {
      bodyY = 0.22 + breath * 0.04;
      lShX = -1.15;
      lShY = -0.65;
      lElX = -1.65;
      rShX = -1.15;
      rShY = 0.65;
      rElX = -1.65;
      break;
    }
    case 'victory_fist': {
      chestRx = -0.1;
      rShX = -2.65;
      rElX = -0.25;
      lShX = -0.3;
      lShZ = 0.35;
      break;
    }
    case 'victory_blade_sheathe': {
      chestRy = 0.3;
      rShX = -1.6;
      rElX = -1.1;
      lShX = -0.3;
      break;
    }
    case 'victory_aura_ascension': {
      bodyY = 0.28 + breath * 0.05;
      chestRx = -0.18;
      headRx = -0.2;
      lShX = -0.45;
      lShZ = 0.75;
      rShX = -0.45;
      rShZ = -0.75;
      break;
    }
    case 'defeat_kneel': {
      bodyY = -0.34;
      chestRx = 0.42;
      headRx = 0.38;
      lHipX = -1.25;
      lKneeX = 1.65;
      rHipX = 0.35;
      rKneeX = 1.45;
      lShX = -0.65;
      lElX = -0.35;
      rShX = 0.15;
      rElX = -0.8;
      break;
    }
  }

  rig.bodyPivot.position.y = dampAngle(rig.bodyPivot.position.y, bodyY, speed, dt);
  rig.bodyPivot.rotation.x = dampAngle(rig.bodyPivot.rotation.x, bodyRx, speed, dt);
  rig.bodyPivot.rotation.y = dampAngle(rig.bodyPivot.rotation.y, bodyRy, speed, dt);
  rig.bodyPivot.rotation.z = dampAngle(rig.bodyPivot.rotation.z, bodyRz, speed, dt);

  rig.chest.rotation.x = dampAngle(rig.chest.rotation.x, chestRx, speed, dt);
  rig.chest.rotation.y = dampAngle(rig.chest.rotation.y, chestRy, speed, dt);
  rig.head.rotation.x = dampAngle(rig.head.rotation.x, headRx, speed, dt);
  rig.head.rotation.y = dampAngle(rig.head.rotation.y, headRy, speed, dt);

  rig.leftShoulder.rotation.x = dampAngle(rig.leftShoulder.rotation.x, lShX, speed, dt);
  rig.leftShoulder.rotation.y = dampAngle(rig.leftShoulder.rotation.y, lShY, speed, dt);
  rig.leftShoulder.rotation.z = dampAngle(rig.leftShoulder.rotation.z, lShZ, speed, dt);
  rig.leftElbow.rotation.x = dampAngle(rig.leftElbow.rotation.x, lElX, speed, dt);

  rig.rightShoulder.rotation.x = dampAngle(rig.rightShoulder.rotation.x, rShX, speed, dt);
  rig.rightShoulder.rotation.y = dampAngle(rig.rightShoulder.rotation.y, rShY, speed, dt);
  rig.rightShoulder.rotation.z = dampAngle(rig.rightShoulder.rotation.z, rShZ, speed, dt);
  rig.rightElbow.rotation.x = dampAngle(rig.rightElbow.rotation.x, rElX, speed, dt);

  rig.leftHip.rotation.x = dampAngle(rig.leftHip.rotation.x, lHipX, speed, dt);
  rig.leftHip.rotation.z = dampAngle(rig.leftHip.rotation.z, lHipZ, speed, dt);
  rig.leftKnee.rotation.x = dampAngle(rig.leftKnee.rotation.x, lKneeX, speed, dt);

  rig.rightHip.rotation.x = dampAngle(rig.rightHip.rotation.x, rHipX, speed, dt);
  rig.rightHip.rotation.z = dampAngle(rig.rightHip.rotation.z, rHipZ, speed, dt);
  rig.rightKnee.rotation.x = dampAngle(rig.rightKnee.rotation.x, rKneeX, speed, dt);

  if (rig.capeMesh) {
    const capeFlutter = state === 'dash' || state === 'charge' ? 0.55 + Math.sin(time * 22) * 0.18 : 0.14 + Math.sin(time * 5) * 0.05;
    rig.capeMesh.rotation.x = dampAngle(rig.capeMesh.rotation.x, capeFlutter, 12, dt);
  }
}
