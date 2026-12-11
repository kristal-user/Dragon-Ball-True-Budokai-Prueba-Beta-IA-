import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { FighterProfile } from '../types/game';
import {
  animateFighterRig,
  buildFighterRig,
  FighterAnimState,
  FighterRig,
  updateAuraVisuals,
} from '../engine/characterRig';
import { createCelMaterial } from '../engine/toonMaterials';

interface FighterPreview3DProps {
  profile: FighterProfile;
  formIndex?: number;
  animState?: FighterAnimState;
  showAura?: boolean;
  autoRotate?: boolean;
  accentColor?: string;
}

export const FighterPreview3D: React.FC<FighterPreview3DProps> = ({
  profile,
  formIndex = 0,
  animState = 'idle',
  showAura = true,
  autoRotate = false,
  accentColor = '#f59e0b',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({
    profile,
    formIndex,
    animState,
    showAura,
    autoRotate,
    yaw: 0.28,
    pitch: 0.1,
    zoom: 4.3,
  });

  const rigHolderRef = useRef<{
    scene: THREE.Scene;
    rig: FighterRig | null;
    pedestalRing: THREE.Mesh | null;
    isSoftwareGl: boolean;
  } | null>(null);

  stateRef.current.profile = profile;
  stateRef.current.formIndex = formIndex;
  stateRef.current.animState = animState;
  stateRef.current.showAura = showAura;
  stateRef.current.autoRotate = autoRotate;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const gl = document.createElement('canvas').getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090f1d');
    scene.fog = new THREE.FogExp2('#090f1d', 0.032);

    const camera = new THREE.PerspectiveCamera(
      42,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      100
    );

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = !isSoftwareGl;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x1e293b, 0.9);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff7ed, 1.45);
    key.position.set(4, 7, 5);
    key.castShadow = !isSoftwareGl;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0x38bdf8, 0.85);
    rim.position.set(-5, 4, -5);
    scene.add(rim);

    // Pedestal
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.45, 1.65, 0.28, 32),
      createCelMaterial('#1e293b')
    );
    base.position.y = -0.14;
    base.receiveShadow = !isSoftwareGl;
    scene.add(base);

    const ringGeo = new THREE.TorusGeometry(1.48, 0.035, 8, 48);
    ringGeo.rotateX(Math.PI / 2);
    const pedestalRing = new THREE.Mesh(
      ringGeo,
      new THREE.MeshBasicMaterial({ color: new THREE.Color(accentColor) })
    );
    pedestalRing.position.y = 0.01;
    scene.add(pedestalRing);

    const rig = buildFighterRig(stateRef.current.profile, stateRef.current.formIndex, {
      castShadow: !isSoftwareGl,
    });
    scene.add(rig.root);

    rigHolderRef.current = { scene, rig, pedestalRing, isSoftwareGl };

    // Pointer Drag Orbit & Wheel Zoom
    let dragging = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      stateRef.current.yaw -= dx * 0.01;
      stateRef.current.pitch = THREE.MathUtils.clamp(
        stateRef.current.pitch + dy * 0.008,
        -0.35,
        0.75
      );
    };
    const onPointerUp = () => {
      dragging = false;
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      stateRef.current.zoom = THREE.MathUtils.clamp(
        stateRef.current.zoom + e.deltaY * 0.003,
        2.5,
        6.5
      );
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      elapsed += dt;

      if (stateRef.current.autoRotate && !dragging) {
        stateRef.current.yaw += dt * 0.5;
      }

      const activeRig = rigHolderRef.current?.rig;
      if (activeRig) {
        animateFighterRig(activeRig, stateRef.current.animState, elapsed, dt, (elapsed % 1.2) / 1.2);
        updateAuraVisuals(activeRig, elapsed, stateRef.current.showAura, 1.1);
      }

      const { yaw, pitch, zoom } = stateRef.current;
      camera.position.set(
        Math.sin(yaw) * Math.cos(pitch) * zoom,
        1.15 + Math.sin(pitch) * zoom * 0.85,
        Math.cos(yaw) * Math.cos(pitch) * zoom
      );
      camera.lookAt(0, 1.05, 0);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(tick, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      rigHolderRef.current = null;
      renderer.dispose();
    };
  }, []);

  // Live rebuild when profile or formIndex changes without tearing down WebGL context
  useEffect(() => {
    const holder = rigHolderRef.current;
    if (!holder) return;
    if (holder.rig) {
      holder.scene.remove(holder.rig.root);
    }
    const nextRig = buildFighterRig(profile, formIndex, { castShadow: !holder.isSoftwareGl });
    holder.scene.add(nextRig.root);
    holder.rig = nextRig;
    if (holder.pedestalRing) {
      const form = profile.transformations[Math.min(formIndex, profile.transformations.length - 1)];
      (holder.pedestalRing.material as THREE.MeshBasicMaterial).color.set(form?.auraColor ?? accentColor);
    }
  }, [profile, formIndex, accentColor]);

  return <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />;
};
