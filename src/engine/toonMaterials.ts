import * as THREE from 'three';
import { TexturePattern } from '../types/game';

let cachedGradientMap: THREE.DataTexture | null = null;
const textureCache = new Map<string, THREE.CanvasTexture>();

export function getToonGradientMap(): THREE.DataTexture {
  if (cachedGradientMap) return cachedGradientMap;
  // Crisp 4-band anime cel-shading ramp
  const colors = new Uint8Array([72, 142, 212, 255]);
  const tex = new THREE.DataTexture(colors, 4, 1, THREE.RedFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedGradientMap = tex;
  return tex;
}

export function createCelMaterial(
  colorHex: string,
  options?: {
    map?: THREE.Texture | null;
    emissive?: string;
    emissiveIntensity?: number;
    side?: THREE.Side;
    transparent?: boolean;
    opacity?: number;
  }
): THREE.MeshToonMaterial {
  return new THREE.MeshToonMaterial({
    color: new THREE.Color(colorHex),
    gradientMap: getToonGradientMap(),
    map: options?.map ?? null,
    emissive: options?.emissive ? new THREE.Color(options.emissive) : new THREE.Color(0x000000),
    emissiveIntensity: options?.emissiveIntensity ?? 0,
    side: options?.side ?? THREE.FrontSide,
    transparent: options?.transparent ?? false,
    opacity: options?.opacity ?? 1,
  });
}

export function createOutlineMaterial(colorHex = '#07090f'): THREE.MeshBasicMaterial {
  return new THREE.MeshBasicMaterial({
    color: new THREE.Color(colorHex),
    side: THREE.BackSide,
  });
}

export function addToonOutline(
  mesh: THREE.Mesh,
  thickness = 1.055,
  outlineMat?: THREE.Material
): THREE.Mesh {
  const mat = outlineMat ?? createOutlineMaterial();
  const outline = new THREE.Mesh(mesh.geometry, mat);
  outline.scale.setScalar(thickness);
  outline.userData.isOutline = true;
  mesh.add(outline);
  return outline;
}

export function createOutfitTexture(
  primaryColor: string,
  accentColor: string,
  pattern: TexturePattern
): THREE.CanvasTexture {
  const key = `outfit_${primaryColor}_${accentColor}_${pattern}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 256);

  if (pattern === 'anime_smooth') {
    ctx.strokeStyle = 'rgba(0,0,0,0.14)';
    ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.moveTo(20 + i * 38, 0);
      ctx.quadraticCurveTo(35 + i * 38, 128, 18 + i * 38, 256);
      ctx.stroke();
    }
  } else if (pattern === 'manga_halftone') {
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let y = 8; y < 256; y += 16) {
      for (let x = 8; x < 256; x += 16) {
        const offset = (y / 16) % 2 === 0 ? 0 : 8;
        ctx.beginPath();
        ctx.arc((x + offset) % 256, y, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (pattern === 'bio_scales') {
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2.5;
    for (let y = 0; y < 256; y += 24) {
      for (let x = 0; x < 256; x += 28) {
        const ox = (y / 24) % 2 === 0 ? 0 : 14;
        ctx.beginPath();
        ctx.arc(x + ox, y, 13, 0, Math.PI);
        ctx.stroke();
      }
    }
  } else if (pattern === 'tactical_weave') {
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.lineWidth = 2;
    for (let i = -256; i < 512; i += 20) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + 256, 256);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i, 256);
      ctx.lineTo(i + 256, 0);
      ctx.stroke();
    }
  } else if (pattern === 'energy_cracks') {
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 8; i++) {
      let x = (i * 37) % 256;
      let y = 0;
      ctx.beginPath();
      ctx.moveTo(x, y);
      while (y < 256) {
        y += 32;
        x += (Math.sin(x + y) > 0 ? 1 : -1) * 16;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  textureCache.set(key, tex);
  return tex;
}

export function createAnimeFaceTexture(
  skinColor: string,
  eyeColor: string,
  hairColor: string,
  scar: boolean
): THREE.CanvasTexture {
  const key = `face_${skinColor}_${eyeColor}_${hairColor}_${scar}`;
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Fill base skin
  ctx.fillStyle = skinColor;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle cel chin/cheek shadow band
  ctx.fillStyle = 'rgba(0,0,0,0.08)';
  ctx.beginPath();
  ctx.ellipse(256, 355, 110, 48, 0, 0, Math.PI);
  ctx.fill();

  const cx = 256;
  const eyeY = 236;

  // Draw sharp anime eyes (left & right)
  const drawEye = (dir: -1 | 1) => {
    const ex = cx + dir * 48;

    // Eyebrow (intense diagonal)
    ctx.strokeStyle = hairColor;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(ex - dir * 24, eyeY - 14);
    ctx.lineTo(ex + dir * 24, eyeY - 28);
    ctx.stroke();

    // Sclera (angled polygon)
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(ex - dir * 24, eyeY + 2);
    ctx.lineTo(ex + dir * 22, eyeY - 10);
    ctx.lineTo(ex + dir * 18, eyeY + 14);
    ctx.lineTo(ex - dir * 18, eyeY + 14);
    ctx.closePath();
    ctx.fill();

    // Upper lash ink
    ctx.strokeStyle = '#09090b';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(ex - dir * 25, eyeY + 2);
    ctx.lineTo(ex + dir * 23, eyeY - 10);
    ctx.stroke();

    // Iris
    ctx.fillStyle = eyeColor;
    ctx.beginPath();
    ctx.ellipse(ex - dir * 2, eyeY + 3, 10, 11, 0, 0, Math.PI * 2);
    ctx.fill();

    // Pupil
    ctx.fillStyle = '#09090b';
    ctx.beginPath();
    ctx.arc(ex - dir * 2, eyeY + 4, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Eye highlight
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - dir * 6, eyeY - 1, 3, 0, Math.PI * 2);
    ctx.fill();
  };

  drawEye(-1);
  drawEye(1);

  // Anime nose line + shadow
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(cx + 3, 255);
  ctx.lineTo(cx - 4, 282);
  ctx.lineTo(cx + 5, 286);
  ctx.stroke();

  // Confident warrior smirk
  ctx.strokeStyle = '#18181b';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 22, 316);
  ctx.quadraticCurveTo(cx + 4, 322, cx + 26, 310);
  ctx.stroke();

  // Optional battle scar
  if (scar) {
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(cx - 72, 200);
    ctx.lineTo(cx - 34, 296);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const key = 'contact_shadow';
  const cached = textureCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.65)');
  grad.addColorStop(0.6, 'rgba(0, 0, 0, 0.25)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  textureCache.set(key, tex);
  return tex;
}
