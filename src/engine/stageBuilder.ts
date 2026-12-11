import * as THREE from 'three';
import { StageDefinition } from '../types/game';
import { addToonOutline, createCelMaterial, createOutlineMaterial } from './toonMaterials';

function createGroundTexture(stage: StageDefinition): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = stage.groundColor;
  ctx.fillRect(0, 0, 512, 512);

  if (stage.id === 'world_tournament') {
    // Ceremonial tournament tiles
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.lineWidth = 4;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
  } else if (stage.id === 'cosmic_void') {
    // Hexagonal energy tiles
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.28)';
    ctx.lineWidth = 3;
    for (let y = 0; y < 512; y += 64) {
      for (let x = 0; x < 512; x += 64) {
        ctx.strokeRect(x + 4, y + 4, 56, 56);
      }
    }
  } else {
    // Cel-shaded anime terrain cracks and grass/rock blotches
    ctx.fillStyle = 'rgba(0,0,0,0.09)';
    for (let i = 0; i < 36; i++) {
      const rx = (i * 97) % 512;
      const ry = (i * 151) % 512;
      ctx.beginPath();
      ctx.ellipse(rx, ry, 28 + (i % 20), 14 + (i % 12), i * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.16)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 16; i++) {
      const sx = (i * 131) % 512;
      const sy = (i * 89) % 512;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(sx + 24, sy + 14);
      ctx.lineTo(sx + 40, sy - 6);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 10);
  return tex;
}

function createSkyDome(stage: StageDefinition): THREE.Mesh {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, stage.skyTop);
  grad.addColorStop(0.55, stage.skyBottom);
  grad.addColorStop(1, stage.fogColor);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 256);

  // Add anime stylized suns / moons or nebula bands
  if (stage.id === 'namek_emerald') {
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(20, 70, 8, 0, Math.PI * 2);
    ctx.arc(46, 52, 6, 0, Math.PI * 2);
    ctx.arc(32, 92, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (stage.id === 'cosmic_void') {
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (let i = 0; i < 32; i++) {
      ctx.fillRect((i * 19) % 64, (i * 29) % 160, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const skyGeo = new THREE.SphereGeometry(280, 24, 16);
  const skyMat = new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false });
  return new THREE.Mesh(skyGeo, skyMat);
}

export function buildStageEnvironment(
  scene: THREE.Scene,
  stage: StageDefinition,
  isSoftwareGl: boolean
): THREE.Group {
  const group = new THREE.Group();
  const outlineMat = createOutlineMaterial('#0f172a');

  scene.background = new THREE.Color(stage.fogColor);
  scene.fog = new THREE.FogExp2(stage.fogColor, 0.0052);

  // Sky Dome
  group.add(createSkyDome(stage));

  // Main Ground / Platform
  const groundTex = createGroundTexture(stage);

  if (stage.id === 'world_tournament') {
    // Elevated square tatami arena surrounded by outer plaza
    const plazaGeo = new THREE.CylinderGeometry(160, 160, 2, 32);
    const plazaMat = createCelMaterial('#cbd5e1');
    const plaza = new THREE.Mesh(plazaGeo, plazaMat);
    plaza.position.y = -3.2;
    plaza.receiveShadow = !isSoftwareGl;
    group.add(plaza);

    const ringGeo = new THREE.BoxGeometry(stage.arenaRadius * 1.85, 2.2, stage.arenaRadius * 1.85);
    const ringMat = createCelMaterial(stage.groundColor, { map: groundTex });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = -1.1;
    ring.receiveShadow = !isSoftwareGl;
    addToonOutline(ring, 1.01, outlineMat);
    group.add(ring);

    // Golden border rim
    const rimGeo = new THREE.BoxGeometry(stage.arenaRadius * 1.9, 0.35, stage.arenaRadius * 1.9);
    const rim = new THREE.Mesh(rimGeo, createCelMaterial('#f59e0b'));
    rim.position.y = -0.15;
    group.add(rim);

    // 4 Corner Ceremonial Pillars
    const corners = [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ];
    corners.forEach(([cx, cz]) => {
      const pGeo = new THREE.CylinderGeometry(1.4, 1.8, 12, 8);
      const pillar = new THREE.Mesh(pGeo, createCelMaterial('#dc2626'));
      pillar.position.set(cx * (stage.arenaRadius * 0.94), 5.5, cz * (stage.arenaRadius * 0.94));
      pillar.castShadow = !isSoftwareGl;
      addToonOutline(pillar, 1.03, outlineMat);
      group.add(pillar);

      const orb = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 10), createCelMaterial('#fbbf24'));
      orb.position.set(pillar.position.x, 12.2, pillar.position.z);
      addToonOutline(orb, 1.04, outlineMat);
      group.add(orb);
    });
  } else if (stage.id === 'cosmic_void') {
    // Giant central cosmic arena disc
    const discGeo = new THREE.CylinderGeometry(stage.arenaRadius * 1.08, stage.arenaRadius * 0.85, 4, 12);
    const discMat = createCelMaterial(stage.groundColor, { map: groundTex });
    const disc = new THREE.Mesh(discGeo, discMat);
    disc.position.y = -2.0;
    disc.receiveShadow = !isSoftwareGl;
    addToonOutline(disc, 1.015, outlineMat);
    group.add(disc);

    // Glowing outer energy ring
    const glowRingGeo = new THREE.TorusGeometry(stage.arenaRadius * 1.09, 0.45, 8, 48);
    glowRingGeo.rotateX(Math.PI / 2);
    const glowRing = new THREE.Mesh(
      glowRingGeo,
      new THREE.MeshBasicMaterial({ color: new THREE.Color(stage.accentColor) })
    );
    glowRing.position.y = 0.05;
    group.add(glowRing);

    // Central Time Pillar
    const centerPillar = new THREE.Mesh(
      new THREE.CylinderGeometry(2.4, 3.2, 26, 8),
      createCelMaterial('#1e293b')
    );
    centerPillar.position.set(0, 12, -stage.arenaRadius * 0.82);
    addToonOutline(centerPillar, 1.03, outlineMat);
    group.add(centerPillar);
  } else {
    // Open natural terrain (Namek or Rocky Canyon) extending beyond horizon
    const terrainGeo = new THREE.CircleGeometry(240, 48);
    terrainGeo.rotateX(-Math.PI / 2);
    const terrainMat = createCelMaterial(stage.groundColor, { map: groundTex });
    const terrain = new THREE.Mesh(terrainGeo, terrainMat);
    terrain.position.y = 0;
    terrain.receiveShadow = !isSoftwareGl;
    group.add(terrain);

    if (stage.id === 'namek_emerald') {
      // Emerald turquoise ocean outer ring
      const waterGeo = new THREE.RingGeometry(48, 240, 48);
      waterGeo.rotateX(-Math.PI / 2);
      const water = new THREE.Mesh(
        waterGeo,
        createCelMaterial('#0891b2', { transparent: true, opacity: 0.85 })
      );
      water.position.y = 0.03;
      group.add(water);
    }
  }

  // Natural perimeter rock formations / Ajissa trees (InstancedMesh for performance!)
  const rockCount = 26;
  const rockGeo = new THREE.DodecahedronGeometry(3.2, 0);
  const rockColor =
    stage.id === 'namek_emerald'
      ? '#166534'
      : stage.id === 'cosmic_void'
      ? '#475569'
      : stage.id === 'world_tournament'
      ? '#94a3b8'
      : '#7c2d12';
  const rockMat = createCelMaterial(rockColor);
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  rockInst.castShadow = !isSoftwareGl;
  rockInst.receiveShadow = !isSoftwareGl;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < rockCount; i++) {
    const a = (i / rockCount) * Math.PI * 2 + (i % 3) * 0.07;
    const dist = stage.arenaRadius + 10 + (i % 4) * 14;
    const scaleY = 1.2 + (i % 5) * 0.95;
    const scaleXZ = 0.9 + (i % 3) * 0.55;
    dummy.position.set(Math.cos(a) * dist, scaleY * 1.4 - 0.5, Math.sin(a) * dist);
    dummy.rotation.set((i % 3) * 0.2, a, (i % 2) * 0.15);
    dummy.scale.set(scaleXZ, scaleY, scaleXZ);
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
  }
  rockInst.computeBoundingSphere();
  group.add(rockInst);

  // Destructible-style arena boulders inside perimeter (away from center spawn)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const dist = stage.arenaRadius * 0.68;
    const boulder = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.75 + (i % 2) * 0.6, 0),
      createCelMaterial(stage.id === 'world_tournament' ? '#cbd5e1' : stage.groundColor)
    );
    boulder.position.set(Math.cos(a) * dist, 1.1, Math.sin(a) * dist);
    boulder.rotation.set(i * 0.4, i * 0.7, 0);
    boulder.castShadow = !isSoftwareGl;
    addToonOutline(boulder, 1.04, outlineMat);
    group.add(boulder);
  }

  scene.add(group);
  return group;
}
