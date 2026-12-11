import * as THREE from 'three';
import { KiBlastStyle } from '../types/game';

export interface ActiveProjectile {
  mesh: THREE.Group;
  position: THREE.Vector3;
  velocity: THREE.Vector3;
  owner: 'player' | 'cpu';
  damage: number;
  life: number;
  maxLife: number;
  radius: number;
  color: string;
  isSpecial: boolean;
  isUltimate?: boolean;
  homing: number;
}

export interface ActiveBeam {
  group: THREE.Group;
  core: THREE.Mesh;
  outer: THREE.Mesh;
  origin: THREE.Vector3;
  dir: THREE.Vector3;
  owner: 'player' | 'cpu';
  damage: number;
  life: number;
  maxLife: number;
  hasHit: boolean;
  length: number;
}

export interface ActiveShockwave {
  mesh: THREE.Mesh;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
  isDome?: boolean;
}

export class VfxManager {
  private scene: THREE.Scene;
  public projectiles: ActiveProjectile[] = [];
  public beams: ActiveBeam[] = [];
  public shockwaves: ActiveShockwave[] = [];

  constructor(scene: THREE.Scene) {
    this.scene = scene;
  }

  public spawnProjectile(params: {
    origin: THREE.Vector3;
    target: THREE.Vector3;
    owner: 'player' | 'cpu';
    color: string;
    style: KiBlastStyle;
    damage: number;
    speed?: number;
    radius?: number;
    isSpecial?: boolean;
    isUltimate?: boolean;
    homing?: number;
  }) {
    const group = new THREE.Group();
    const col = new THREE.Color(params.color);
    const radius = params.radius ?? 0.28;

    if (params.style === 'cutting_discs' && !params.isUltimate) {
      const discGeo = new THREE.CylinderGeometry(radius * 1.9, radius * 1.9, 0.06, 16);
      const disc = new THREE.Mesh(
        discGeo,
        new THREE.MeshBasicMaterial({ color: col })
      );
      group.add(disc);
      const inner = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 1.85, 0.05, 6, 18),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      inner.rotation.x = Math.PI / 2;
      group.add(inner);
    } else if (params.style === 'precision_lasers' && !params.isUltimate) {
      const boltGeo = new THREE.CylinderGeometry(0.08, 0.08, 1.3, 8);
      boltGeo.rotateX(Math.PI / 2);
      const bolt = new THREE.Mesh(boltGeo, new THREE.MeshBasicMaterial({ color: col }));
      group.add(bolt);
    } else {
      const core = new THREE.Mesh(
        new THREE.SphereGeometry(radius, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xffffff })
      );
      group.add(core);
      const halo = new THREE.Mesh(
        new THREE.SphereGeometry(radius * 1.45, 12, 10),
        new THREE.MeshBasicMaterial({
          color: col,
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      group.add(halo);
    }

    group.position.copy(params.origin);
    const dir = params.target.clone().sub(params.origin).normalize();
    group.lookAt(params.target);
    this.scene.add(group);

    this.projectiles.push({
      mesh: group,
      position: params.origin.clone(),
      velocity: dir.multiplyScalar(params.speed ?? 38),
      owner: params.owner,
      damage: params.damage,
      life: 0,
      maxLife: params.isUltimate ? 2.6 : 1.8,
      radius,
      color: params.color,
      isSpecial: Boolean(params.isSpecial),
      isUltimate: Boolean(params.isUltimate),
      homing: params.homing ?? 1.8,
    });
  }

  public spawnBeam(params: {
    origin: THREE.Vector3;
    target: THREE.Vector3;
    owner: 'player' | 'cpu';
    color: string;
    damage: number;
    width?: number;
  }) {
    const dir = params.target.clone().sub(params.origin).normalize();
    const length = 42;
    const width = params.width ?? 0.55;
    const group = new THREE.Group();
    group.position.copy(params.origin);
    group.lookAt(params.origin.clone().add(dir));

    const coreGeo = new THREE.CylinderGeometry(width * 0.52, width * 0.52, length, 10);
    coreGeo.rotateX(Math.PI / 2);
    coreGeo.translate(0, 0, length * 0.5);
    const core = new THREE.Mesh(
      coreGeo,
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    group.add(core);

    const outerGeo = new THREE.CylinderGeometry(width, width * 1.25, length, 12, 1, true);
    outerGeo.rotateX(Math.PI / 2);
    outerGeo.translate(0, 0, length * 0.5);
    const outer = new THREE.Mesh(
      outerGeo,
      new THREE.MeshBasicMaterial({
        color: new THREE.Color(params.color),
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    group.add(outer);

    const muzzle = new THREE.Mesh(
      new THREE.SphereGeometry(width * 1.5, 12, 10),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(params.color) })
    );
    group.add(muzzle);

    this.scene.add(group);
    this.beams.push({
      group,
      core,
      outer,
      origin: params.origin.clone(),
      dir,
      owner: params.owner,
      damage: params.damage,
      life: 0,
      maxLife: 0.72,
      hasHit: false,
      length,
    });
  }

  public spawnShockwave(
    pos: THREE.Vector3,
    color: string,
    endScale = 5,
    maxLife = 0.42,
    isDome = false
  ) {
    const geo = isDome
      ? new THREE.SphereGeometry(1, 16, 12)
      : new THREE.TorusGeometry(1, 0.14, 8, 24);
    const mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(color),
      transparent: true,
      opacity: isDome ? 0.55 : 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    if (!isDome) {
      mesh.rotation.x = Math.random() * Math.PI;
      mesh.rotation.y = Math.random() * Math.PI;
    }
    this.scene.add(mesh);
    this.shockwaves.push({
      mesh,
      life: 0,
      maxLife,
      startScale: 0.4,
      endScale,
      isDome,
    });
  }

  public update(dt: number) {
    // Update shockwaves
    for (let i = this.shockwaves.length - 1; i >= 0; i--) {
      const sw = this.shockwaves[i];
      sw.life += dt;
      const t = Math.min(1, sw.life / sw.maxLife);
      const scale = THREE.MathUtils.lerp(sw.startScale, sw.endScale, 1 - Math.pow(1 - t, 3));
      sw.mesh.scale.setScalar(scale);
      const mat = sw.mesh.material as THREE.MeshBasicMaterial;
      mat.opacity = (sw.isDome ? 0.55 : 0.9) * (1 - t);
      if (sw.life >= sw.maxLife) {
        this.scene.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        mat.dispose();
        this.shockwaves.splice(i, 1);
      }
    }

    // Update beams
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life += dt;
      const t = b.life / b.maxLife;
      const pulse = 1 + Math.sin(b.life * 45) * 0.16;
      const shrink = t > 0.6 ? Math.max(0.01, 1 - (t - 0.6) / 0.4) : 1;
      b.outer.scale.set(pulse * shrink, pulse * shrink, 1);
      b.core.scale.set(shrink, shrink, 1);
      if (b.life >= b.maxLife) {
        this.scene.remove(b.group);
        this.beams.splice(i, 1);
      }
    }
  }

  public removeProjectile(index: number) {
    const p = this.projectiles[index];
    if (!p) return;
    this.scene.remove(p.mesh);
    this.projectiles.splice(index, 1);
  }

  public disposeAll() {
    this.projectiles.forEach((p) => this.scene.remove(p.mesh));
    this.beams.forEach((b) => this.scene.remove(b.group));
    this.shockwaves.forEach((s) => this.scene.remove(s.mesh));
    this.projectiles = [];
    this.beams = [];
    this.shockwaves = [];
  }
}
