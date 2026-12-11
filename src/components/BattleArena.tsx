import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  DifficultyLevel,
  FighterProfile,
  MatchSummary,
  StageDefinition,
} from '../types/game';
import {
  animateFighterRig,
  applyFormToRig,
  buildFighterRig,
  FighterAnimState,
  FighterRig,
  updateAuraVisuals,
} from '../engine/characterRig';
import { buildStageEnvironment } from '../engine/stageBuilder';
import { VfxManager } from '../engine/vfxManager';
import { soundEngine } from '../utils/sound';
import {
  ArrowLeft,
  Flame,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Swords,
  UserCog,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';

interface BattleArenaProps {
  playerProfile: FighterProfile;
  cpuProfile: FighterProfile;
  stage: StageDefinition;
  difficulty: DifficultyLevel;
  onExitToMenu: () => void;
  onExitToCharSelect: () => void;
  onEditCustomWarrior?: (profile: FighterProfile) => void;
}

interface FighterRuntime {
  profile: FighterProfile;
  rig: FighterRig;
  hp: number;
  maxHp: number;
  ki: number; // 0 - 150 (100+ = Sparking! mode)
  skillStocks: number; // 0 - 5
  skillProgress: number; // 0 - 1
  formIndex: number;
  sparkingTimer: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  animState: FighterAnimState;
  stateTimer: number;
  stateDuration: number;
  comboStep: number;
  comboWindow: number;
  hitStun: number;
  invulnTimer: number;
  isBlocking: boolean;
  isCharging: boolean;
  sonicSwayWindow: number;
  cooldownKi: number;
  cooldownSpecial1: number;
  cooldownSpecial2: number;
  cooldownDash: number;
  aiThinkTimer: number;
  aiPlan: 'approach' | 'combo' | 'ki' | 'block' | 'charge' | 'dash';
}

interface HudState {
  phase: 'intro' | 'fighting' | 'outro' | 'results';
  introStep: 0 | 1 | 2;
  timer: number;
  pHp: number;
  pMaxHp: number;
  pKi: number;
  pStocks: number;
  pStockPct: number;
  pFormIdx: number;
  pFormName: string;
  pSparking: boolean;
  cHp: number;
  cMaxHp: number;
  cKi: number;
  cStocks: number;
  cStockPct: number;
  cFormIdx: number;
  cFormName: string;
  cSparking: boolean;
  comboCount: number;
  comboDamage: number;
  bannerText: string | null;
  dialogueSpeaker: string | null;
  dialogueLine: string | null;
  dialogueSide: 'player' | 'cpu';
  paused: boolean;
  summary: MatchSummary | null;
}

const _v1 = new THREE.Vector3();
const _v2 = new THREE.Vector3();
const _v3 = new THREE.Vector3();
const _camTarget = new THREE.Vector3();
const _camPos = new THREE.Vector3();

function getHealthBarLayers(hp: number, maxHp: number) {
  const totalBars = 4;
  const perBar = maxHp / totalBars;
  const clamped = Math.max(0, hp);
  const fullBars = Math.floor(clamped / perBar);
  const currentBarFrac = clamped === 0 ? 0 : (clamped % perBar) / perBar || (clamped > 0 ? 1 : 0);
  const palette = ['#ef4444', '#f97316', '#eab308', '#22c55e'];
  const activeIdx = Math.min(totalBars - 1, Math.max(0, Math.ceil(clamped / perBar) - 1));
  const underIdx = Math.max(0, activeIdx - 1);
  return {
    activeColor: palette[activeIdx],
    underColor: activeIdx > 0 ? palette[underIdx] : '#1e293b',
    fillPct: clamped === maxHp ? 100 : currentBarFrac * 100,
    stocksLeft: Math.max(0, fullBars + (currentBarFrac > 0 && clamped < maxHp ? 1 : 0)),
  };
}

export const BattleArena: React.FC<BattleArenaProps> = ({
  playerProfile,
  cpuProfile,
  stage,
  difficulty,
  onExitToMenu,
  onExitToCharSelect,
  onEditCustomWarrior,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [muted, setMuted] = useState(soundEngine.isMuted());
  const [rematchNonce, setRematchNonce] = useState(0);

  const actionTriggerRef = useRef<(action: string) => void>(() => {});
  const holdActionRef = useRef<Record<string, boolean>>({});
  const pausedRef = useRef(false);
  const skipIntroRef = useRef(false);

  const [hud, setHud] = useState<HudState>({
    phase: 'intro',
    introStep: 0,
    timer: 180,
    pHp: playerProfile.baseStats.hp,
    pMaxHp: playerProfile.baseStats.hp,
    pKi: 35,
    pStocks: 2,
    pStockPct: 0,
    pFormIdx: 0,
    pFormName: playerProfile.transformations[0].name,
    pSparking: false,
    cHp: cpuProfile.baseStats.hp,
    cMaxHp: cpuProfile.baseStats.hp,
    cKi: 35,
    cStocks: 2,
    cStockPct: 0,
    cFormIdx: 0,
    cFormName: cpuProfile.transformations[0].name,
    cSparking: false,
    comboCount: 0,
    comboDamage: 0,
    bannerText: null,
    dialogueSpeaker: playerProfile.name,
    dialogueLine: playerProfile.presentation.introLine,
    dialogueSide: 'player',
    paused: false,
    summary: null,
  });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    pausedRef.current = false;
    skipIntroRef.current = false;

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
    const camera = new THREE.PerspectiveCamera(
      56,
      container.clientWidth / Math.max(1, container.clientHeight),
      0.1,
      500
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
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // 3-Point Anime Lighting Rig
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.5);
    keyLight.position.set(18, 28, 16);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -28;
    keyLight.shadow.camera.right = 28;
    keyLight.shadow.camera.top = 28;
    keyLight.shadow.camera.bottom = -28;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 0.7);
    rimLight.position.set(-16, 12, -18);
    scene.add(rimLight);

    buildStageEnvironment(scene, stage, isSoftwareGl);
    const vfx = new VfxManager(scene);

    // Build Player & CPU Rigs
    const playerRig = buildFighterRig(playerProfile, 0, { castShadow: !isSoftwareGl });
    const cpuRig = buildFighterRig(cpuProfile, 0, { castShadow: !isSoftwareGl });
    scene.add(playerRig.root);
    scene.add(cpuRig.root);

    const createRuntime = (
      profile: FighterProfile,
      rig: FighterRig,
      startPos: THREE.Vector3
    ): FighterRuntime => ({
      profile,
      rig,
      hp: profile.baseStats.hp,
      maxHp: profile.baseStats.hp,
      ki: 40,
      skillStocks: 2,
      skillProgress: 0,
      formIndex: 0,
      sparkingTimer: 0,
      pos: startPos.clone(),
      vel: new THREE.Vector3(),
      animState: 'idle',
      stateTimer: 0,
      stateDuration: 0,
      comboStep: 0,
      comboWindow: 0,
      hitStun: 0,
      invulnTimer: 0,
      isBlocking: false,
      isCharging: false,
      sonicSwayWindow: 0,
      cooldownKi: 0,
      cooldownSpecial1: 0,
      cooldownSpecial2: 0,
      cooldownDash: 0,
      aiThinkTimer: 0.4,
      aiPlan: 'approach',
    });

    const p1 = createRuntime(playerProfile, playerRig, new THREE.Vector3(0, 0, 10));
    const cpu = createRuntime(cpuProfile, cpuRig, new THREE.Vector3(0, 0, -10));

    let phase: 'intro' | 'fighting' | 'outro' | 'results' = 'intro';
    let phaseClock = 0;
    let matchClock = 180;
    let totalFightTime = 0;
    let playerDamageDealt = 0;
    let currentComboCount = 0;
    let currentComboDmg = 0;
    let maxComboCount = 0;
    let comboResetTimer = 0;
    let transformsUsed = 0;
    let specialsLanded = 0;
    let bannerText: string | null = null;
    let bannerTimer = 0;
    let cameraShake = 0;
    let outroClock = 0;
    let winnerSide: 'player' | 'cpu' = 'player';

    const showBanner = (text: string, duration = 1.3) => {
      bannerText = text;
      bannerTimer = duration;
    };

    const getIntroState = (f: FighterRuntime): FighterAnimState => {
      switch (f.profile.presentation.introAnim) {
        case 'sky_landing':
          return 'intro_sky_landing';
        case 'blade_draw':
          return 'intro_blade_draw';
        case 'arms_crossed_levitate':
          return 'intro_arms_crossed';
        default:
          return 'intro_power_flare';
      }
    };

    const getVictoryState = (f: FighterRuntime): FighterAnimState => {
      switch (f.profile.presentation.victoryAnim) {
        case 'arms_crossed_smirk':
          return 'victory_arms_crossed';
        case 'blade_sheathe':
          return 'victory_blade_sheathe';
        case 'aura_ascension':
          return 'victory_aura_ascension';
        default:
          return 'victory_fist';
      }
    };

    const applyDamage = (
      attacker: FighterRuntime,
      defender: FighterRuntime,
      rawDamage: number,
      knockbackDir: THREE.Vector3,
      knockbackForce: number,
      isHeavy = false,
      isSpecial = false
    ) => {
      if (defender.invulnTimer > 0 || phase !== 'fighting') return;

      // Check Sonic Sway (timed guard!)
      if (defender.sonicSwayWindow > 0) {
        soundEngine.playVanish();
        defender.invulnTimer = 0.45;
        defender.ki = Math.min(150, defender.ki + 18);
        vfx.spawnShockwave(defender.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), '#38bdf8', 3.2, 0.25);
        showBanner('¡SONIC SWAY!', 0.9);
        return;
      }

      const atkForm = attacker.profile.transformations[attacker.formIndex];
      const defForm = defender.profile.transformations[defender.formIndex];
      const atkMult =
        (attacker.profile.baseStats.attack / 90) *
        atkForm.powerMultiplier *
        (attacker.sparkingTimer > 0 ? 1.22 : 1.0);
      const defMult = (defender.profile.baseStats.defense / 90) * (1 + (defForm.powerMultiplier - 1) * 0.35);

      let dmg = Math.round((rawDamage * atkMult) / Math.max(0.7, defMult));

      if (defender.isBlocking) {
        dmg = Math.round(dmg * 0.22);
        soundEngine.playBlock();
        defender.vel.addScaledVector(knockbackDir, knockbackForce * 0.3);
        vfx.spawnShockwave(defender.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), '#94a3b8', 2.2, 0.2);
      } else {
        soundEngine.playPunch(isHeavy || isSpecial);
        defender.hitStun = isHeavy ? 0.42 : 0.24;
        defender.animState = 'hit';
        defender.stateTimer = 0;
        defender.stateDuration = defender.hitStun;
        defender.vel.addScaledVector(knockbackDir, knockbackForce);
        if (isHeavy) {
          defender.vel.y += 4.5;
          cameraShake = Math.max(cameraShake, 0.35);
        } else {
          cameraShake = Math.max(cameraShake, 0.14);
        }
        vfx.spawnShockwave(
          defender.pos.clone().add(new THREE.Vector3(0, 1.2, 0)),
          attacker.profile.transformations[attacker.formIndex].auraColor,
          isHeavy ? 4.5 : 2.6,
          0.26
        );
      }

      defender.hp = Math.max(0, defender.hp - dmg);
      defender.ki = Math.min(150, defender.ki + 4);
      attacker.ki = Math.min(150, attacker.ki + (attacker.sparkingTimer > 0 ? 0 : 6));

      if (attacker === p1) {
        playerDamageDealt += dmg;
        currentComboCount += 1;
        currentComboDmg += dmg;
        maxComboCount = Math.max(maxComboCount, currentComboCount);
        comboResetTimer = 1.9;
        if (isSpecial) specialsLanded += 1;
      }

      if (defender.hp <= 0) {
        phase = 'outro';
        outroClock = 0;
        winnerSide = defender === cpu ? 'player' : 'cpu';
        soundEngine.playExplosion();
        showBanner('¡K.O.!', 2.0);
        cameraShake = 0.6;
      }
    };

    const performTransform = (f: FighterRuntime) => {
      if (f.formIndex >= f.profile.transformations.length - 1) return;
      if (f.skillStocks < 1 && f.sparkingTimer <= 0) {
        if (f === p1) showBanner('Necesitas 1 Punto de Habilidad', 1.0);
        return;
      }
      if (f.sparkingTimer <= 0) f.skillStocks -= 1;

      const nextIdx = f.formIndex + 1;
      applyFormToRig(f.rig, nextIdx);
      f.formIndex = nextIdx;
      const form = f.profile.transformations[nextIdx];

      // Bonus HP recovery & burst
      f.hp = Math.min(f.maxHp, f.hp + Math.round(f.maxHp * 0.08));
      f.ki = Math.min(150, f.ki + 25);
      f.animState = 'transform';
      f.stateTimer = 0;
      f.stateDuration = 0.85;
      f.invulnTimer = 0.9;

      soundEngine.playTransform();
      vfx.spawnShockwave(f.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), form.auraColor, 12, 0.7, true);
      vfx.spawnShockwave(f.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), form.auraSecondaryColor, 9, 0.55);
      showBanner(`¡${form.name.toUpperCase()}!`, 1.6);
      cameraShake = 0.45;
      if (f === p1) transformsUsed += 1;
    };

    const performMelee = (attacker: FighterRuntime, defender: FighterRuntime) => {
      if (attacker.hitStun > 0 || attacker.stateDuration > 0.16 && attacker.animState !== 'idle' && attacker.animState !== 'fly' && attacker.animState !== 'dash') return;

      const toDef = _v1.copy(defender.pos).sub(attacker.pos);
      const dist = toDef.length();
      const dir = toDef.clone().normalize();

      // Snap-lunge closer like Sparking Zero Rush!
      if (dist > 2.2 && dist < 11.5) {
        attacker.vel.copy(dir).multiplyScalar(24);
      }

      const maxCombo = attacker.sparkingTimer > 0 ? 7 : 5;
      attacker.comboStep = attacker.comboWindow > 0 ? (attacker.comboStep + 1) % maxCombo : 0;
      attacker.comboWindow = 0.85;

      const seq: FighterAnimState[] = ['punch_1', 'punch_2', 'kick_1', 'punch_1', 'heavy_slam'];
      const chosen = seq[attacker.comboStep % seq.length];
      const isFinisher = attacker.comboStep === maxCombo - 1;

      attacker.animState = isFinisher ? 'heavy_slam' : chosen;
      attacker.stateTimer = 0;
      attacker.stateDuration = isFinisher ? 0.34 : 0.22;

      if (dist <= 4.6) {
        applyDamage(
          attacker,
          defender,
          isFinisher ? 1750 : 920,
          dir,
          isFinisher ? 19 : 7,
          isFinisher,
          false
        );
      } else {
        soundEngine.playDash();
      }
    };

    const performKiBlast = (attacker: FighterRuntime, defender: FighterRuntime) => {
      if (attacker.cooldownKi > 0 || attacker.hitStun > 0) return;
      if (attacker.ki < 4 && attacker.sparkingTimer <= 0) return;
      if (attacker.sparkingTimer <= 0) attacker.ki -= 4;

      attacker.cooldownKi = 0.22;
      attacker.animState = 'ki_blast';
      attacker.stateTimer = 0;
      attacker.stateDuration = 0.22;
      soundEngine.playKiBlast();

      const origin = attacker.pos.clone().add(new THREE.Vector3(0, 1.35, 0));
      const target = defender.pos.clone().add(new THREE.Vector3(0, 1.2, 0));
      vfx.spawnProjectile({
        origin,
        target,
        owner: attacker === p1 ? 'player' : 'cpu',
        color: attacker.profile.combat.kiColor,
        style: attacker.profile.combat.kiBlastStyle,
        damage: 780,
        speed: 38,
        radius: 0.26,
      });
    };

    const performVanish = (fighter: FighterRuntime, opponent: FighterRuntime) => {
      if (fighter.ki < 14 && fighter.sparkingTimer <= 0) return;
      if (fighter.sparkingTimer <= 0) fighter.ki -= 14;

      // Leave afterimage shockwave at old position
      vfx.spawnShockwave(fighter.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), '#e2e8f0', 3.4, 0.25);
      soundEngine.playVanish();

      // Teleport directly behind opponent
      const oppToFighter = fighter.pos.clone().sub(opponent.pos).normalize();
      const behind = opponent.pos.clone().addScaledVector(oppToFighter, -2.5);
      behind.y = opponent.pos.y;
      fighter.pos.copy(behind);
      fighter.invulnTimer = 0.35;
      fighter.hitStun = 0;
      fighter.animState = 'kick_1';
      fighter.stateTimer = 0;
      fighter.stateDuration = 0.26;

      showBanner('¡TELETRANSPORTACIÓN!', 0.9);
      const kickDir = opponent.pos.clone().sub(fighter.pos).normalize();
      applyDamage(fighter, opponent, 1150, kickDir, 13, true, false);
    };

    const performSpecial1 = (attacker: FighterRuntime, defender: FighterRuntime) => {
      const sp = attacker.profile.combat.special1;
      if (attacker.cooldownSpecial1 > 0 || attacker.hitStun > 0) return;
      if (attacker.ki < sp.kiCost && attacker.sparkingTimer <= 0) {
        if (attacker === p1) showBanner(`Ki insuficiente (${sp.kiCost})`, 0.9);
        return;
      }
      if (attacker.sparkingTimer <= 0) attacker.ki -= sp.kiCost;

      attacker.cooldownSpecial1 = 1.6;
      attacker.animState = 'special_beam';
      attacker.stateTimer = 0;
      attacker.stateDuration = 0.72;
      attacker.invulnTimer = 0.3;

      showBanner(sp.name.toUpperCase(), 1.35);
      soundEngine.playSpecialBeam();

      const origin = attacker.pos.clone().add(new THREE.Vector3(0, 1.3, 0));
      const target = defender.pos.clone().add(new THREE.Vector3(0, 1.2, 0));

      if (attacker.profile.combat.special1Type === 'kame_beam') {
        vfx.spawnBeam({
          origin,
          target,
          owner: attacker === p1 ? 'player' : 'cpu',
          color: sp.color,
          damage: 3600 * sp.damageScale,
          width: 0.65,
        });
      } else {
        const count = attacker.profile.combat.special1Type === 'ki_barrage' ? 4 : 1;
        for (let i = 0; i < count; i++) {
          const offset = new THREE.Vector3((i - 1.5) * 0.45, (i % 2) * 0.3, 0);
          vfx.spawnProjectile({
            origin: origin.clone().add(offset),
            target,
            owner: attacker === p1 ? 'player' : 'cpu',
            color: sp.color,
            style:
              attacker.profile.combat.special1Type === 'destructor_disc'
                ? 'cutting_discs'
                : 'rapid_spheres',
            damage: (3400 * sp.damageScale) / count,
            speed: 40,
            radius: count > 1 ? 0.42 : 0.72,
            isSpecial: true,
            homing: 3.4,
          });
        }
      }
    };

    const performSpecial2 = (attacker: FighterRuntime, defender: FighterRuntime) => {
      const sp = attacker.profile.combat.special2;
      if (attacker.cooldownSpecial2 > 0 || attacker.hitStun > 0) return;
      if (attacker.ki < sp.kiCost && attacker.sparkingTimer <= 0) {
        if (attacker === p1) showBanner(`Ki insuficiente (${sp.kiCost})`, 0.9);
        return;
      }
      if (attacker.sparkingTimer <= 0) attacker.ki -= sp.kiCost;

      attacker.cooldownSpecial2 = 1.8;
      attacker.animState = 'special_rush';
      attacker.stateTimer = 0;
      attacker.stateDuration = 0.65;
      attacker.invulnTimer = 0.45;

      showBanner(sp.name.toUpperCase(), 1.35);
      soundEngine.playDash();

      // Instant high-speed rush right into melee range!
      const dir = defender.pos.clone().sub(attacker.pos).normalize();
      attacker.pos.copy(defender.pos).addScaledVector(dir, -2.3);
      vfx.spawnShockwave(attacker.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), sp.color, 5.5, 0.38);

      applyDamage(attacker, defender, 3900 * sp.damageScale, dir, 17, true, true);
    };

    const performUltimate = (attacker: FighterRuntime, defender: FighterRuntime) => {
      const ult = attacker.profile.combat.ultimate;
      if (attacker.sparkingTimer <= 0 && attacker.ki < 95) {
        if (attacker === p1) showBanner('¡Activa MODO SPARKING para el Definitivo!', 1.3);
        return;
      }
      attacker.sparkingTimer = 0;
      attacker.ki = 15;
      attacker.animState = 'ultimate';
      attacker.stateTimer = 0;
      attacker.stateDuration = 1.05;
      attacker.invulnTimer = 1.1;

      showBanner(`¡DEFINITIVO: ${ult.name.toUpperCase()}!`, 2.0);
      soundEngine.playTransform();
      cameraShake = 0.5;

      const origin = attacker.pos.clone().add(new THREE.Vector3(0, 2.2, 0));
      const target = defender.pos.clone().add(new THREE.Vector3(0, 1.2, 0));

      if (attacker.profile.combat.ultimateType === 'final_celestial_beam') {
        vfx.spawnBeam({
          origin,
          target,
          owner: attacker === p1 ? 'player' : 'cpu',
          color: ult.color,
          damage: 6800 * ult.damageScale,
          width: 1.35,
        });
      } else {
        vfx.spawnProjectile({
          origin,
          target,
          owner: attacker === p1 ? 'player' : 'cpu',
          color: ult.color,
          style: 'rapid_spheres',
          damage: 6800 * ult.damageScale,
          speed: 32,
          radius: 1.45,
          isSpecial: true,
          isUltimate: true,
          homing: 3.8,
        });
      }
    };

    const triggerSparkingMode = (f: FighterRuntime) => {
      if (f.sparkingTimer > 0) return;
      if (f.ki < 98 || f.skillStocks < 1) return;
      f.skillStocks -= 1;
      f.ki = 150;
      f.sparkingTimer = 12.5;
      soundEngine.playTransform();
      const form = f.profile.transformations[f.formIndex];
      vfx.spawnShockwave(f.pos.clone().add(new THREE.Vector3(0, 1.2, 0)), form.auraColor, 10, 0.6, true);
      showBanner('¡MODO SPARKING ACTIVADO!', 1.5);
      cameraShake = 0.4;
    };

    // Keyboard & UI Action Bindings
    const keys = new Set<string>();

    const handleAction = (act: string) => {
      if (phase === 'intro') {
        skipIntroRef.current = true;
        return;
      }
      if (phase !== 'fighting' || pausedRef.current) return;

      switch (act) {
        case 'melee':
          performMelee(p1, cpu);
          break;
        case 'ki':
          performKiBlast(p1, cpu);
          break;
        case 'vanish':
          performVanish(p1, cpu);
          break;
        case 'dash': {
          if (p1.cooldownDash <= 0 && (p1.ki >= 6 || p1.sparkingTimer > 0)) {
            if (p1.sparkingTimer <= 0) p1.ki -= 6;
            p1.cooldownDash = 0.5;
            const d = cpu.pos.clone().sub(p1.pos).normalize();
            p1.vel.copy(d).multiplyScalar(32);
            p1.animState = 'dash';
            p1.stateTimer = 0;
            p1.stateDuration = 0.35;
            soundEngine.playDash();
            vfx.spawnShockwave(p1.pos.clone().add(new THREE.Vector3(0, 1.1, 0)), p1.profile.transformations[p1.formIndex].auraColor, 3.6, 0.26);
          }
          break;
        }
        case 'transform':
          performTransform(p1);
          break;
        case 'sparking':
          triggerSparkingMode(p1);
          break;
        case 'special1':
          performSpecial1(p1, cpu);
          break;
        case 'special2':
          performSpecial2(p1, cpu);
          break;
        case 'ultimate':
          performUltimate(p1, cpu);
          break;
        case 'block_tap':
          p1.sonicSwayWindow = 0.22;
          break;
      }
    };

    actionTriggerRef.current = handleAction;

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (k === 'escape') {
        pausedRef.current = !pausedRef.current;
        setHud((prev) => ({ ...prev, paused: pausedRef.current }));
        return;
      }
      if (phase === 'intro' && (k === ' ' || k === 'enter')) {
        skipIntroRef.current = true;
        return;
      }
      if (keys.has(k)) return;
      keys.add(k);

      if (k === 'j') handleAction('melee');
      else if (k === 'k') handleAction('ki');
      else if (k === 'v') handleAction('vanish');
      else if (k === 'f') handleAction('dash');
      else if (k === 't') handleAction('transform');
      else if (k === 'r') handleAction('sparking');
      else if (k === '1') handleAction('special1');
      else if (k === '2') handleAction('special2');
      else if (k === '3') handleAction('ultimate');
      else if (k === 'l') p1.sonicSwayWindow = 0.22;
    };

    const onKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / Math.max(1, container.clientHeight);
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    // Main Game Loop
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let hudSyncAccum = 0;

    const updateFighterPhysics = (f: FighterRuntime, other: FighterRuntime, dt: number) => {
      // Decay cooldowns & timers
      f.cooldownKi = Math.max(0, f.cooldownKi - dt);
      f.cooldownSpecial1 = Math.max(0, f.cooldownSpecial1 - dt);
      f.cooldownSpecial2 = Math.max(0, f.cooldownSpecial2 - dt);
      f.cooldownDash = Math.max(0, f.cooldownDash - dt);
      f.hitStun = Math.max(0, f.hitStun - dt);
      f.invulnTimer = Math.max(0, f.invulnTimer - dt);
      f.comboWindow = Math.max(0, f.comboWindow - dt);
      f.sonicSwayWindow = Math.max(0, f.sonicSwayWindow - dt);

      if (f.sparkingTimer > 0) {
        f.sparkingTimer = Math.max(0, f.sparkingTimer - dt);
        f.ki = Math.max(0, (f.sparkingTimer / 12.5) * 150);
      } else {
        // Skill stock passive charge
        f.skillProgress += dt * 0.14;
        if (f.skillProgress >= 1) {
          f.skillProgress -= 1;
          if (f.skillStocks < 5) f.skillStocks += 1;
        }
      }

      if (f.stateDuration > 0) {
        f.stateTimer += dt;
        if (f.stateTimer >= f.stateDuration) {
          f.stateDuration = 0;
          f.stateTimer = 0;
          f.animState = f.pos.y > 0.35 ? 'fly' : 'idle';
        }
      }

      // Gravity when airborne & not dashing/charging
      if (f.pos.y > 0 && !f.isCharging && f.animState !== 'dash') {
        f.vel.y -= 14 * dt;
      }

      // Integrate velocity
      f.pos.addScaledVector(f.vel, dt);
      f.vel.multiplyScalar(Math.pow(0.015, dt));

      // Ground floor & altitude cap
      if (f.pos.y < 0) {
        f.pos.y = 0;
        if (f.vel.y < 0) f.vel.y = 0;
      }
      if (f.pos.y > 16) f.pos.y = 16;

      // Arena perimeter bounds
      const maxR = stage.arenaRadius - 2;
      const xzDist = Math.hypot(f.pos.x, f.pos.z);
      if (xzDist > maxR) {
        const s = maxR / xzDist;
        f.pos.x *= s;
        f.pos.z *= s;
      }

      // Minimum fighter separation
      const sep = _v2.copy(f.pos).sub(other.pos);
      const sepLen = sep.length();
      if (sepLen < 1.35 && sepLen > 0.001) {
        sep.normalize().multiplyScalar((1.35 - sepLen) * 0.5);
        f.pos.add(sep);
      }

      // Apply transform to 3D rig
      f.rig.root.position.copy(f.pos);
      f.rig.contactShadow.position.y = -f.pos.y + 0.02;
      f.rig.contactShadow.scale.setScalar(Math.max(0.35, 1 - f.pos.y * 0.05));

      // Smoothly face opponent
      const dx = other.pos.x - f.pos.x;
      const dz = other.pos.z - f.pos.z;
      const targetYaw = Math.atan2(dx, dz);
      f.rig.root.rotation.y = targetYaw;

      const prog = f.stateDuration > 0 ? Math.min(1, f.stateTimer / f.stateDuration) : 0;
      animateFighterRig(f.rig, f.animState, elapsed, dt, prog);
      const auraActive = f.isCharging || f.sparkingTimer > 0 || f.animState === 'transform' || f.animState === 'dash' || f.animState === 'ultimate';
      updateAuraVisuals(
        f.rig,
        elapsed,
        auraActive,
        f.sparkingTimer > 0 ? 1.55 : f.isCharging ? 1.35 : 1.0
      );
    };

    const stepPlayerInput = (dt: number) => {
      const isHoldBlock = keys.has('l') || holdActionRef.current.block;
      const isHoldCharge = keys.has('c') || holdActionRef.current.charge;
      p1.isBlocking = isHoldBlock && p1.hitStun <= 0;
      p1.isCharging = isHoldCharge && !p1.isBlocking && p1.hitStun <= 0;

      if (p1.isCharging) {
        p1.animState = 'charge';
        p1.ki = Math.min(150, p1.ki + dt * 36);
        if (p1.ki >= 100 && p1.sparkingTimer <= 0 && p1.skillStocks >= 1) {
          triggerSparkingMode(p1);
        }
        return;
      }

      if (p1.isBlocking) {
        p1.animState = 'block';
        return;
      }

      if (p1.hitStun > 0 || p1.stateDuration > 0) return;

      const form = p1.profile.transformations[p1.formIndex];
      const moveSpeed =
        (11 + (p1.profile.baseStats.speed - 85) * 0.12) *
        form.speedMultiplier *
        (p1.sparkingTimer > 0 ? 1.2 : 1.0);

      const forward = _v1.copy(cpu.pos).sub(p1.pos);
      forward.y = 0;
      if (forward.lengthSq() > 0.001) forward.normalize();
      else forward.set(0, 0, -1);

      const right = _v2.set(-forward.z, 0, forward.x);
      const move = _v3.set(0, 0, 0);

      if (keys.has('w') || keys.has('arrowup')) move.add(forward);
      if (keys.has('s') || keys.has('arrowdown')) move.sub(forward);
      if (keys.has('d') || keys.has('arrowright')) move.add(right);
      if (keys.has('a') || keys.has('arrowleft')) move.sub(right);

      if (keys.has(' ') || keys.has('e')) p1.vel.y = 9.5;
      if (keys.has('q') || keys.has('shift')) p1.vel.y = -9.5;

      if (move.lengthSq() > 0.001) {
        move.normalize();
        p1.pos.addScaledVector(move, moveSpeed * dt);
        p1.animState = 'fly';
      } else {
        p1.animState = p1.pos.y > 0.35 ? 'fly' : 'idle';
      }
    };

    const stepCpuAi = (dt: number) => {
      if (cpu.hitStun > 0) return;

      const aggro = difficulty === 'principiante' ? 0.55 : difficulty === 'guerrero' ? 0.85 : 1.18;
      cpu.aiThinkTimer -= dt * aggro;

      const dist = cpu.pos.distanceTo(p1.pos);
      const form = cpu.profile.transformations[cpu.formIndex];
      const moveSpeed = 10.5 * form.speedMultiplier * (difficulty === 'leyenda' ? 1.15 : 0.95);

      // Transform mid-match when HP drops below 70% or 40%
      if (
        cpu.formIndex < cpu.profile.transformations.length - 1 &&
        cpu.skillStocks >= 1 &&
        cpu.hp < cpu.maxHp * (0.78 - cpu.formIndex * 0.25)
      ) {
        performTransform(cpu);
        return;
      }

      if (cpu.aiThinkTimer <= 0) {
        cpu.aiThinkTimer = 0.35 + Math.random() * 0.45;
        cpu.isBlocking = false;
        cpu.isCharging = false;

        if (cpu.ki >= 100 && cpu.skillStocks >= 1 && Math.random() < 0.45 * aggro) {
          triggerSparkingMode(cpu);
        }

        if (cpu.sparkingTimer > 0 && dist < 24 && Math.random() < 0.38 * aggro) {
          performUltimate(cpu, p1);
          return;
        }

        if (dist < 4.3) {
          const roll = Math.random();
          if (roll < 0.56 * aggro) cpu.aiPlan = 'combo';
          else if (roll < 0.78) cpu.aiPlan = 'block';
          else cpu.aiPlan = 'dash';
        } else if (dist < 18) {
          const roll = Math.random();
          if (cpu.ki >= 38 && roll < 0.3 * aggro) {
            if (Math.random() < 0.55) performSpecial1(cpu, p1);
            else performSpecial2(cpu, p1);
            return;
          }
          if (roll < 0.48) cpu.aiPlan = 'approach';
          else if (roll < 0.72) cpu.aiPlan = 'ki';
          else if (cpu.ki < 45) cpu.aiPlan = 'charge';
          else cpu.aiPlan = 'dash';
        } else {
          cpu.aiPlan = cpu.ki < 40 ? 'charge' : 'dash';
        }
      }

      if (cpu.stateDuration > 0) return;

      const toP1 = _v1.copy(p1.pos).sub(cpu.pos).normalize();

      if (cpu.aiPlan === 'combo') {
        performMelee(cpu, p1);
      } else if (cpu.aiPlan === 'block') {
        cpu.isBlocking = true;
        cpu.animState = 'block';
      } else if (cpu.aiPlan === 'charge') {
        cpu.isCharging = true;
        cpu.animState = 'charge';
        cpu.ki = Math.min(150, cpu.ki + dt * 30);
      } else if (cpu.aiPlan === 'ki') {
        performKiBlast(cpu, p1);
        cpu.aiPlan = 'approach';
      } else if (cpu.aiPlan === 'dash') {
        if (cpu.cooldownDash <= 0) {
          cpu.cooldownDash = 0.9;
          cpu.vel.copy(toP1).multiplyScalar(25);
          cpu.animState = 'dash';
          cpu.stateTimer = 0;
          cpu.stateDuration = 0.32;
        }
      } else {
        cpu.pos.addScaledVector(toP1, moveSpeed * dt);
        cpu.animState = 'fly';
      }
    };

    const updateProjectilesAndBeams = (dt: number) => {
      for (let i = vfx.projectiles.length - 1; i >= 0; i--) {
        const proj = vfx.projectiles[i];
        proj.life += dt;
        const targetFighter = proj.owner === 'player' ? cpu : p1;
        const attacker = proj.owner === 'player' ? p1 : cpu;

        // Gentle homing steer
        const desired = _v1
          .copy(targetFighter.pos)
          .add(new THREE.Vector3(0, 1.2, 0))
          .sub(proj.position)
          .normalize();
        const speed = proj.velocity.length();
        proj.velocity.lerp(desired.multiplyScalar(speed), Math.min(1, proj.homing * dt));
        proj.position.addScaledVector(proj.velocity, dt);
        proj.mesh.position.copy(proj.position);
        proj.mesh.lookAt(proj.position.clone().add(proj.velocity));

        const hitDist = proj.position.distanceTo(
          _v2.copy(targetFighter.pos).add(new THREE.Vector3(0, 1.15, 0))
        );
        if (hitDist < proj.radius + 1.05) {
          const kb = proj.velocity.clone().normalize();
          applyDamage(
            attacker,
            targetFighter,
            proj.damage,
            kb,
            proj.isUltimate ? 24 : proj.isSpecial ? 14 : 5,
            Boolean(proj.isUltimate || proj.isSpecial),
            proj.isSpecial
          );
          if (proj.isUltimate) {
            soundEngine.playExplosion();
            vfx.spawnShockwave(proj.position.clone(), proj.color, 14, 0.75, true);
          }
          vfx.removeProjectile(i);
          continue;
        }

        if (proj.life >= proj.maxLife || proj.position.y < -0.5) {
          vfx.removeProjectile(i);
        }
      }

      // Beam hit checks
      for (let i = 0; i < vfx.beams.length; i++) {
        const b = vfx.beams[i];
        if (b.hasHit) continue;
        const targetFighter = b.owner === 'player' ? cpu : p1;
        const attacker = b.owner === 'player' ? p1 : cpu;
        const targetCenter = _v1.copy(targetFighter.pos).add(new THREE.Vector3(0, 1.2, 0));
        const toTarget = targetCenter.sub(b.origin);
        const projLen = toTarget.dot(b.dir);
        if (projLen > 0 && projLen < b.length) {
          const closest = _v2.copy(b.origin).addScaledVector(b.dir, projLen);
          const perpDist = closest.distanceTo(
            _v3.copy(targetFighter.pos).add(new THREE.Vector3(0, 1.2, 0))
          );
          if (perpDist < 1.85) {
            b.hasHit = true;
            soundEngine.playExplosion();
            applyDamage(attacker, targetFighter, b.damage, b.dir, 20, true, true);
            vfx.spawnShockwave(closest, '#ffffff', 7.5, 0.45, true);
          }
        }
      }
    };

    const tick = () => {
      const now = performance.now();
      const rawDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const dt = pausedRef.current ? 0 : rawDt;
      elapsed += dt;

      if (bannerTimer > 0) {
        bannerTimer -= rawDt;
        if (bannerTimer <= 0) bannerText = null;
      }

      if (comboResetTimer > 0) {
        comboResetTimer -= dt;
        if (comboResetTimer <= 0) {
          currentComboCount = 0;
          currentComboDmg = 0;
        }
      }

      if (phase === 'intro') {
        phaseClock += rawDt;
        if (skipIntroRef.current) {
          phase = 'fighting';
          p1.animState = 'idle';
          cpu.animState = 'idle';
          showBanner('¡A LUCHAR!', 1.2);
        } else if (phaseClock < 3.0) {
          p1.animState = getIntroState(p1);
          cpu.animState = 'idle';
          const prog = phaseClock / 3.0;
          animateFighterRig(p1.rig, p1.animState, elapsed, rawDt, prog);
          animateFighterRig(cpu.rig, 'idle', elapsed, rawDt, 0);
          updateAuraVisuals(p1.rig, elapsed, true, 1.15);
          updateAuraVisuals(cpu.rig, elapsed, false);
          p1.rig.root.position.copy(p1.pos);
          cpu.rig.root.position.copy(cpu.pos);
          p1.rig.root.lookAt(cpu.pos);
          cpu.rig.root.lookAt(p1.pos);

          _camPos.set(p1.pos.x + 2.8, p1.pos.y + 1.85, p1.pos.z - 4.0);
          _camTarget.set(p1.pos.x, p1.pos.y + 1.35, p1.pos.z);
          camera.position.lerp(_camPos, 0.12);
          camera.lookAt(_camTarget);
        } else if (phaseClock < 6.0) {
          p1.animState = 'idle';
          cpu.animState = getIntroState(cpu);
          const prog = (phaseClock - 3.0) / 3.0;
          animateFighterRig(p1.rig, 'idle', elapsed, rawDt, 0);
          animateFighterRig(cpu.rig, cpu.animState, elapsed, rawDt, prog);
          updateAuraVisuals(p1.rig, elapsed, false);
          updateAuraVisuals(cpu.rig, elapsed, true, 1.15);

          _camPos.set(cpu.pos.x - 2.8, cpu.pos.y + 1.85, cpu.pos.z + 4.0);
          _camTarget.set(cpu.pos.x, cpu.pos.y + 1.35, cpu.pos.z);
          camera.position.lerp(_camPos, 0.12);
          camera.lookAt(_camTarget);
        } else if (phaseClock < 6.9) {
          showBanner('¡A LUCHAR!', 1.0);
          _camPos.set(0, 6.5, 22);
          _camTarget.set(0, 1.5, 0);
          camera.position.lerp(_camPos, 0.15);
          camera.lookAt(_camTarget);
        } else {
          phase = 'fighting';
          p1.animState = 'idle';
          cpu.animState = 'idle';
        }
      } else if (phase === 'fighting') {
        if (!pausedRef.current) {
          totalFightTime += dt;
          matchClock = Math.max(0, matchClock - dt);
          if (matchClock <= 0) {
            phase = 'outro';
            outroClock = 0;
            winnerSide = p1.hp / p1.maxHp >= cpu.hp / cpu.maxHp ? 'player' : 'cpu';
            showBanner('¡TIEMPO AGOTADO!', 2.0);
          }

          stepPlayerInput(dt);
          stepCpuAi(dt);
          updateFighterPhysics(p1, cpu, dt);
          updateFighterPhysics(cpu, p1, dt);
          updateProjectilesAndBeams(dt);
          vfx.update(dt);
        }

        // Dynamic Sparking! Over-the-shoulder Lock-On Camera
        const pToC = _v1.copy(cpu.pos).sub(p1.pos);
        const dist = Math.max(3.5, pToC.length());
        const dirXZ = _v2.set(pToC.x, 0, pToC.z).normalize();
        const rightXZ = _v3.set(-dirXZ.z, 0, dirXZ.x);

        const camDist = THREE.MathUtils.clamp(5.2 + dist * 0.25, 5.5, 11.5);
        _camPos
          .copy(p1.pos)
          .addScaledVector(dirXZ, -camDist)
          .addScaledVector(rightXZ, 2.25)
          .add(new THREE.Vector3(0, 2.55 + Math.max(0, (cpu.pos.y - p1.pos.y) * 0.15), 0));

        if (cameraShake > 0) {
          _camPos.x += (Math.random() - 0.5) * cameraShake;
          _camPos.y += (Math.random() - 0.5) * cameraShake;
          cameraShake = Math.max(0, cameraShake - rawDt * 1.8);
        }

        _camTarget
          .copy(p1.pos)
          .lerp(cpu.pos, 0.58)
          .add(new THREE.Vector3(0, 1.35, 0));

        camera.position.lerp(_camPos, 1 - Math.exp(-8 * rawDt));
        camera.lookAt(_camTarget);
      } else if (phase === 'outro') {
        outroClock += rawDt;
        vfx.update(rawDt);
        const winner = winnerSide === 'player' ? p1 : cpu;
        const loser = winnerSide === 'player' ? cpu : p1;

        winner.animState = getVictoryState(winner);
        loser.animState = 'defeat_kneel';
        loser.pos.y = THREE.MathUtils.damp(loser.pos.y, 0, 8, rawDt);
        winner.pos.y = THREE.MathUtils.damp(winner.pos.y, 0, 8, rawDt);

        winner.rig.root.position.copy(winner.pos);
        loser.rig.root.position.copy(loser.pos);
        animateFighterRig(winner.rig, winner.animState, elapsed, rawDt, 1);
        animateFighterRig(loser.rig, 'defeat_kneel', elapsed, rawDt, 1);
        updateAuraVisuals(winner.rig, elapsed, true, 1.2);
        updateAuraVisuals(loser.rig, elapsed, false);

        // Focus winner first, then show loser kneeling
        const focus = outroClock < 2.2 ? winner : loser;
        const orbitAngle = outroClock * 0.35;
        _camPos.set(
          focus.pos.x + Math.sin(orbitAngle) * 3.8,
          focus.pos.y + 1.75,
          focus.pos.z + Math.cos(orbitAngle) * 3.8
        );
        _camTarget.set(focus.pos.x, focus.pos.y + 1.15, focus.pos.z);
        camera.position.lerp(_camPos, 0.1);
        camera.lookAt(_camTarget);

        if (outroClock >= 4.2) {
          phase = 'results';
        }
      }

      // Sync React HUD at ~18Hz
      hudSyncAccum += rawDt;
      if (hudSyncAccum >= 0.055 || phase === 'results') {
        hudSyncAccum = 0;

        let dSpeaker: string | null = null;
        let dLine: string | null = null;
        let dSide: 'player' | 'cpu' = 'player';
        if (phase === 'intro') {
          if (phaseClock < 3.0) {
            dSpeaker = p1.profile.name;
            dLine =
              p1.profile.id === 'kaelen' && cpu.profile.id === 'varkon' && p1.profile.presentation.rivalIntroLine
                ? p1.profile.presentation.rivalIntroLine
                : p1.profile.presentation.introLine;
            dSide = 'player';
          } else if (phaseClock < 6.0) {
            dSpeaker = cpu.profile.name;
            dLine =
              cpu.profile.id === 'varkon' && p1.profile.id === 'kaelen' && cpu.profile.presentation.rivalIntroLine
                ? cpu.profile.presentation.rivalIntroLine
                : cpu.profile.presentation.introLine;
            dSide = 'cpu';
          }
        } else if (phase === 'outro') {
          const winner = winnerSide === 'player' ? p1 : cpu;
          const loser = winnerSide === 'player' ? cpu : p1;
          if (outroClock < 2.2) {
            dSpeaker = winner.profile.name;
            dLine = winner.profile.presentation.victoryLine;
            dSide = winnerSide;
          } else {
            dSpeaker = loser.profile.name;
            dLine = loser.profile.presentation.defeatLine;
            dSide = winnerSide === 'player' ? 'cpu' : 'player';
          }
        }

        setHud({
          phase,
          introStep: phaseClock < 3 ? 0 : phaseClock < 6 ? 1 : 2,
          timer: Math.ceil(matchClock),
          pHp: p1.hp,
          pMaxHp: p1.maxHp,
          pKi: p1.ki,
          pStocks: p1.skillStocks,
          pStockPct: p1.skillProgress * 100,
          pFormIdx: p1.formIndex,
          pFormName: p1.profile.transformations[p1.formIndex].name,
          pSparking: p1.sparkingTimer > 0,
          cHp: cpu.hp,
          cMaxHp: cpu.maxHp,
          cKi: cpu.ki,
          cStocks: cpu.skillStocks,
          cStockPct: cpu.skillProgress * 100,
          cFormIdx: cpu.formIndex,
          cFormName: cpu.profile.transformations[cpu.formIndex].name,
          cSparking: cpu.sparkingTimer > 0,
          comboCount: currentComboCount,
          comboDamage: currentComboDmg,
          bannerText,
          dialogueSpeaker: dSpeaker,
          dialogueLine: dLine,
          dialogueSide: dSide,
          paused: pausedRef.current,
          summary:
            phase === 'results'
              ? {
                  winnerSide,
                  playerName: p1.profile.name,
                  cpuName: cpu.profile.name,
                  playerFormName: p1.profile.transformations[p1.formIndex].name,
                  cpuFormName: cpu.profile.transformations[cpu.formIndex].name,
                  durationSeconds: Math.round(totalFightTime),
                  damageDealt: playerDamageDealt,
                  maxCombo: maxComboCount,
                  transformationsUsed: transformsUsed,
                  specialsLanded,
                  playerRemainingHpPct: Math.round((p1.hp / p1.maxHp) * 100),
                }
              : null,
        });
      }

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
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', onResize);
      vfx.disposeAll();
      renderer.dispose();
    };
  }, [playerProfile, cpuProfile, stage, difficulty, rematchNonce]);

  const pBars = getHealthBarLayers(hud.pHp, hud.pMaxHp);
  const cBars = getHealthBarLayers(hud.cHp, hud.cMaxHp);
  const canTransform = hud.pFormIdx < playerProfile.transformations.length - 1;
  const nextFormName = canTransform
    ? playerProfile.transformations[hud.pFormIdx + 1].name
    : '';

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#070b14]">
      {/* Dedicated WebGL Mount */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Top Combat HUD (Only during fighting) */}
      {hud.phase === 'fighting' && (
        <div className="pointer-events-none absolute top-0 left-0 right-0 z-10 p-4 md:px-8 flex items-start justify-between gap-4">
          {/* Player 1 Status */}
          <div className="w-[40%] max-w-[440px]">
            <div className="flex items-baseline justify-between mb-1">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-display text-2xl font-extrabold tracking-wide text-white truncate">
                  {playerProfile.name}
                </span>
                <span className="text-xs font-semibold text-amber-400 whitespace-nowrap">
                  {hud.pFormName}
                </span>
              </div>
              <div className="flex items-center gap-1.5 font-mono-num text-xs text-slate-300">
                <span>HP {hud.pHp.toLocaleString()}</span>
                <span aria-hidden="true">·</span>
                <span className="text-amber-300 font-bold">x{pBars.stocksLeft}</span>
              </div>
            </div>

            {/* Layered HP Bar */}
            <div
              className="relative h-5 w-full bg-slate-900/90 border border-slate-600/80 overflow-hidden clip-slant-right"
              style={{ backgroundColor: pBars.underColor }}
            >
              <div
                className="h-full transition-all duration-100"
                style={{
                  width: `${pBars.fillPct}%`,
                  backgroundColor: pBars.activeColor,
                }}
              />
            </div>

            {/* Ki Bar + Skill Stocks */}
            <div className="mt-1.5 flex items-center gap-3">
              <div className="relative h-3 flex-1 bg-slate-900/90 border border-slate-700 overflow-hidden clip-slant-right">
                <div
                  className="h-full transition-all duration-75"
                  style={{
                    width: `${Math.min(100, hud.pKi)}%`,
                    backgroundColor: hud.pSparking ? '#f59e0b' : '#06b6d4',
                  }}
                />
                {hud.pKi > 100 && (
                  <div
                    className="absolute inset-y-0 left-0 bg-amber-300/80"
                    style={{ width: `${Math.min(100, (hud.pKi - 100) * 2)}%` }}
                  />
                )}
              </div>
              <div className="flex items-center gap-1.5 bg-slate-900/90 border border-amber-500/40 px-2.5 py-0.5 text-xs font-mono-num">
                <Zap className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-amber-300 font-bold">{hud.pStocks}</span>
                <span className="text-slate-400">/ 5</span>
              </div>
            </div>
            {hud.pSparking && (
              <div className="mt-1 font-display text-sm font-extrabold tracking-wider text-amber-300">
                ¡MODO SPARKING ACTIVO!
              </div>
            )}
          </div>

          {/* Match Timer & Utility */}
          <div className="flex flex-col items-center shrink-0 pointer-events-auto">
            <div className="bg-slate-950/90 border border-slate-700 px-5 py-1.5 clip-slant-both flex items-center gap-3">
              <span className="font-mono-num text-2xl md:text-3xl font-bold text-white">
                {hud.timer}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <button
                onClick={() => {
                  pausedRef.current = !pausedRef.current;
                  setHud((prev) => ({ ...prev, paused: pausedRef.current }));
                }}
                className="px-2.5 py-1 bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-xs text-slate-200 flex items-center gap-1 cursor-pointer"
                title="Pausar (Esc)"
              >
                {hud.paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                <span>Pausa</span>
              </button>
              <button
                onClick={toggleMute}
                className="p-1.5 bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
                title="Silenciar audio"
              >
                {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* CPU Status */}
          <div className="w-[40%] max-w-[440px]">
            <div className="flex items-baseline justify-between mb-1">
              <div className="flex items-center gap-1.5 font-mono-num text-xs text-slate-300">
                <span className="text-amber-300 font-bold">x{cBars.stocksLeft}</span>
                <span aria-hidden="true">·</span>
                <span>HP {hud.cHp.toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-xs font-semibold text-cyan-400 whitespace-nowrap">
                  {hud.cFormName}
                </span>
                <span className="font-display text-2xl font-extrabold tracking-wide text-white truncate">
                  {cpuProfile.name}
                </span>
              </div>
            </div>

            <div
              className="relative h-5 w-full bg-slate-900/90 border border-slate-600/80 overflow-hidden clip-slant-left"
              style={{ backgroundColor: cBars.underColor }}
            >
              <div
                className="h-full ml-auto transition-all duration-100"
                style={{
                  width: `${cBars.fillPct}%`,
                  backgroundColor: cBars.activeColor,
                }}
              />
            </div>

            <div className="mt-1.5 flex items-center gap-3">
              <div className="flex items-center gap-1.5 bg-slate-900/90 border border-cyan-500/40 px-2.5 py-0.5 text-xs font-mono-num">
                <span className="text-cyan-300 font-bold">{hud.cStocks}</span>
                <span className="text-slate-400">/ 5</span>
                <Zap className="w-3.5 h-3.5 text-cyan-400" />
              </div>
              <div className="relative h-3 flex-1 bg-slate-900/90 border border-slate-700 overflow-hidden clip-slant-left">
                <div
                  className="h-full ml-auto transition-all duration-75"
                  style={{
                    width: `${Math.min(100, hud.cKi)}%`,
                    backgroundColor: hud.cSparking ? '#f59e0b' : '#06b6d4',
                  }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Combo Counter Popup */}
      {hud.phase === 'fighting' && hud.comboCount > 1 && (
        <div className="pointer-events-none absolute left-6 top-36 z-10 bg-slate-950/85 border-b-2 border-amber-400 px-4 py-2 clip-slant-right">
          <div className="font-display text-4xl font-extrabold italic text-amber-400 leading-none font-mono-num">
            {hud.comboCount} GOLPES
          </div>
          <div className="text-xs font-mono-num text-slate-200 mt-0.5">
            {hud.comboDamage.toLocaleString()} DAÑO TOTAL
          </div>
        </div>
      )}

      {/* Center Action Callout Banner */}
      {hud.bannerText && (
        <div className="pointer-events-none absolute inset-x-0 top-1/4 z-20 flex justify-center">
          <div className="bg-slate-950/90 border-y-2 border-amber-400 px-10 py-2.5 clip-slant-both">
            <span className="font-display text-3xl md:text-5xl font-extrabold italic tracking-wider text-white">
              {hud.bannerText}
            </span>
          </div>
        </div>
      )}

      {/* Intro & Outro Dialogue Overlay */}
      {(hud.phase === 'intro' || hud.phase === 'outro') && hud.dialogueLine && (
        <div className="absolute inset-x-0 bottom-8 z-20 px-6 flex flex-col items-center gap-3">
          <div className="w-full max-w-3xl bg-slate-950/95 border border-slate-700 p-5 clip-slant-both">
            <div className="flex items-center justify-between mb-1.5">
              <span
                className={`font-display text-xl font-extrabold tracking-wide ${
                  hud.dialogueSide === 'player' ? 'text-amber-400' : 'text-cyan-400'
                }`}
              >
                {hud.dialogueSpeaker}
              </span>
              {hud.phase === 'intro' && (
                <button
                  onClick={() => {
                    skipIntroRef.current = true;
                  }}
                  className="text-xs font-semibold text-slate-300 hover:text-amber-400 cursor-pointer whitespace-nowrap"
                >
                  Saltar Intro [Espacio]
                </button>
              )}
            </div>
            <p className="text-base md:text-lg text-slate-100 leading-relaxed">
              “{hud.dialogueLine}”
            </p>
          </div>
        </div>
      )}

      {/* Compact Bottom Combat Control Dock */}
      {hud.phase === 'fighting' && !hud.paused && (
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 w-[min(980px,96vw)] bg-slate-950/90 border border-slate-700/90 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => actionTriggerRef.current('melee')}
              className="px-2.5 py-1.5 bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-xs font-semibold text-amber-200 cursor-pointer whitespace-nowrap flex items-center gap-1"
            >
              <Swords className="w-3.5 h-3.5" />
              <span>[J] Golpe</span>
            </button>
            <button
              onClick={() => actionTriggerRef.current('ki')}
              className="px-2.5 py-1.5 bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-400/50 text-xs font-semibold text-cyan-200 cursor-pointer whitespace-nowrap"
            >
              [K] Ráfaga Ki
            </button>
            <button
              onMouseDown={() => {
                holdActionRef.current.block = true;
                actionTriggerRef.current('block_tap');
              }}
              onMouseUp={() => {
                holdActionRef.current.block = false;
              }}
              onMouseLeave={() => {
                holdActionRef.current.block = false;
              }}
              className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap flex items-center gap-1"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>[L] Guardia</span>
            </button>
            <button
              onMouseDown={() => {
                holdActionRef.current.charge = true;
              }}
              onMouseUp={() => {
                holdActionRef.current.charge = false;
              }}
              onMouseLeave={() => {
                holdActionRef.current.charge = false;
              }}
              className="px-2.5 py-1.5 bg-sky-500/20 hover:bg-sky-500/35 border border-sky-400/50 text-xs font-semibold text-sky-200 cursor-pointer whitespace-nowrap flex items-center gap-1"
            >
              <Flame className="w-3.5 h-3.5" />
              <span>[C] Cargar Ki</span>
            </button>
            <button
              onClick={() => actionTriggerRef.current('dash')}
              className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
            >
              [F] Dragon Dash
            </button>
            <button
              onClick={() => actionTriggerRef.current('vanish')}
              className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-xs font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
            >
              [V] Vanish
            </button>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => actionTriggerRef.current('special1')}
              className="px-2.5 py-1.5 bg-blue-600/30 hover:bg-blue-600/50 border border-blue-400/60 text-xs font-semibold text-blue-100 cursor-pointer whitespace-nowrap"
            >
              [1] {playerProfile.combat.special1.name}
            </button>
            <button
              onClick={() => actionTriggerRef.current('special2')}
              className="px-2.5 py-1.5 bg-orange-600/30 hover:bg-orange-600/50 border border-orange-400/60 text-xs font-semibold text-orange-100 cursor-pointer whitespace-nowrap"
            >
              [2] {playerProfile.combat.special2.name}
            </button>
            <button
              onClick={() => actionTriggerRef.current('ultimate')}
              disabled={!hud.pSparking && hud.pKi < 95}
              className={`px-2.5 py-1.5 border text-xs font-bold whitespace-nowrap transition-colors ${
                hud.pSparking || hud.pKi >= 95
                  ? 'bg-amber-500 text-slate-950 border-amber-300 cursor-pointer hover:bg-amber-400'
                  : 'bg-slate-900 text-slate-500 border-slate-700 cursor-not-allowed'
              }`}
            >
              [3] {playerProfile.combat.ultimate.name}
            </button>
            {canTransform && (
              <button
                onClick={() => actionTriggerRef.current('transform')}
                className="px-2.5 py-1.5 bg-emerald-500/25 hover:bg-emerald-500/40 border border-emerald-400/70 text-xs font-bold text-emerald-200 cursor-pointer whitespace-nowrap flex items-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>[T] {nextFormName}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Pause Modal */}
      {hud.paused && hud.phase === 'fighting' && (
        <div className="absolute inset-0 z-30 bg-slate-950/85 flex items-center justify-center p-6">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 p-6 space-y-5">
            <h2 className="font-display text-3xl font-extrabold tracking-wide text-white text-center">
              COMBATE EN PAUSA
            </h2>
            <div className="text-xs text-slate-300 space-y-1.5 bg-slate-950/80 p-3.5 border border-slate-800">
              <div><strong className="text-amber-400">WASD / Flechas:</strong> Mover · <strong className="text-amber-400">Espacio / Q:</strong> Subir / Bajar</div>
              <div><strong className="text-amber-400">J:</strong> Combo Rush · <strong className="text-amber-400">K:</strong> Ráfaga Ki · <strong className="text-amber-400">L:</strong> Guardia / Sonic Sway</div>
              <div><strong className="text-amber-400">C:</strong> Cargar Ki (100% + 1 Stock = Sparking!)</div>
              <div><strong className="text-amber-400">F:</strong> Dragon Dash · <strong className="text-amber-400">V:</strong> Vanish · <strong className="text-amber-400">T:</strong> Transformar</div>
              <div><strong className="text-amber-400">1 / 2 / 3:</strong> Especiales y Ataque Definitivo</div>
            </div>
            <div className="flex flex-col gap-2.5">
              <button
                onClick={() => {
                  pausedRef.current = false;
                  setHud((prev) => ({ ...prev, paused: false }));
                }}
                className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer"
              >
                Reanudar Combate
              </button>
              <button
                onClick={() => setRematchNonce((n) => n + 1)}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm border border-slate-700 cursor-pointer"
              >
                Reiniciar Combate
              </button>
              <button
                onClick={onExitToCharSelect}
                className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm border border-slate-700 cursor-pointer"
              >
                Selector de Personajes
              </button>
              <button
                onClick={onExitToMenu}
                className="w-full py-2.5 bg-slate-950 hover:bg-slate-800 text-slate-300 font-semibold text-sm border border-slate-800 cursor-pointer"
              >
                Volver al Menú Principal
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Post-Match Results Modal (Shown on BOTH Win and Loss) */}
      {hud.phase === 'results' && hud.summary && (
        <div className="absolute inset-0 z-30 bg-slate-950/85 flex items-center justify-center p-4">
          <div className="w-full max-w-xl bg-slate-900 border border-slate-700 p-6 md:p-8 space-y-6">
            <div className="text-center space-y-1">
              <div
                className={`font-display text-5xl font-extrabold italic tracking-wider ${
                  hud.summary.winnerSide === 'player' ? 'text-amber-400' : 'text-rose-500'
                }`}
              >
                {hud.summary.winnerSide === 'player' ? '¡VICTORIA!' : 'DERROTA'}
              </div>
              <p className="text-sm text-slate-300">
                {hud.summary.playerName} ({hud.summary.playerFormName}) vs {hud.summary.cpuName} ({hud.summary.cpuFormName})
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-950/80 border border-slate-800 p-4">
              <div>
                <div className="text-xs text-slate-400">Daño Infligido</div>
                <div className="font-mono-num text-xl font-bold text-white">
                  {hud.summary.damageDealt.toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Combo Máximo</div>
                <div className="font-mono-num text-xl font-bold text-amber-400">
                  {hud.summary.maxCombo} Hits
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Transformaciones</div>
                <div className="font-mono-num text-xl font-bold text-cyan-400">
                  {hud.summary.transformationsUsed}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Duración</div>
                <div className="font-mono-num text-xl font-bold text-white">
                  {hud.summary.durationSeconds}s
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                onClick={() => {
                  soundEngine.playMenuClick(760);
                  setRematchNonce((n) => n + 1);
                }}
                className="flex items-center justify-center gap-2 py-3 px-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-sm cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Revancha (Repetir)</span>
              </button>

              <button
                onClick={() => {
                  soundEngine.playMenuClick(640);
                  onExitToCharSelect();
                }}
                className="flex items-center justify-center gap-2 py-3 px-4 bg-slate-800 hover:bg-slate-700 text-white font-semibold text-sm border border-slate-600 cursor-pointer whitespace-nowrap"
              >
                <Users className="w-4 h-4" />
                <span>Selector de Personajes</span>
              </button>

              {playerProfile.isCustom && onEditCustomWarrior && (
                <button
                  onClick={() => {
                    soundEngine.playMenuClick(680);
                    onEditCustomWarrior(playerProfile);
                  }}
                  className="flex items-center justify-center gap-2 py-3 px-4 bg-cyan-600/25 hover:bg-cyan-600/40 text-cyan-200 font-semibold text-sm border border-cyan-500/50 cursor-pointer whitespace-nowrap"
                >
                  <UserCog className="w-4 h-4" />
                  <span>Editar en Z Warriors</span>
                </button>
              )}

              <button
                onClick={() => {
                  soundEngine.playMenuClick(520);
                  onExitToMenu();
                }}
                className={`flex items-center justify-center gap-2 py-3 px-4 bg-slate-950 hover:bg-slate-800 text-slate-200 font-semibold text-sm border border-slate-700 cursor-pointer whitespace-nowrap ${
                  playerProfile.isCustom && onEditCustomWarrior ? '' : 'sm:col-span-2'
                }`}
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Volver al Menú Principal</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
