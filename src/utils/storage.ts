import { FighterProfile } from '../types/game';
import { DEFAULT_ROSTER, SAMPLE_CUSTOM_WARRIORS } from '../data/roster';

const STORAGE_KEY = 'sparking_nova_z_warriors_v1';

export function loadCustomWarriors(): FighterProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SAMPLE_CUSTOM_WARRIORS));
      return SAMPLE_CUSTOM_WARRIORS;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return SAMPLE_CUSTOM_WARRIORS;
    return parsed;
  } catch {
    return SAMPLE_CUSTOM_WARRIORS;
  }
}

export function saveCustomWarriors(warriors: FighterProfile[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(warriors));
  } catch {
    // Ignore quota errors cleanly
  }
}

export function upsertCustomWarrior(warrior: FighterProfile): FighterProfile[] {
  const existing = loadCustomWarriors();
  const idx = existing.findIndex((w) => w.id === warrior.id);
  const next =
    idx >= 0
      ? existing.map((w, i) => (i === idx ? warrior : w))
      : [warrior, ...existing];
  saveCustomWarriors(next);
  return next;
}

export function deleteCustomWarrior(id: string): FighterProfile[] {
  const next = loadCustomWarriors().filter((w) => w.id !== id);
  saveCustomWarriors(next);
  return next;
}

export function getAllAvailableFighters(): FighterProfile[] {
  return [...DEFAULT_ROSTER, ...loadCustomWarriors()];
}

export function createBlankCustomWarrior(): FighterProfile {
  const uid = `zw_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
  return {
    id: uid,
    name: 'Nuevo Guerrero Z',
    title: 'Guerrero Original',
    archetype: 'Personalizado',
    isCustom: true,
    dpCost: 6,
    baseStats: { hp: 38000, attack: 95, defense: 90, speed: 95, kiPower: 95 },
    outfit: 'gi_classic',
    texturePattern: 'anime_smooth',
    body: {
      height: 1.0,
      headScale: 1.0,
      neckThickness: 1.02,
      shoulderWidth: 1.06,
      shoulderBulk: 1.04,
      chestWidth: 1.06,
      chestDepth: 1.04,
      armThickness: 1.04,
      forearmBulk: 1.02,
      waistWidth: 0.9,
      legThickness: 1.03,
      calfBulk: 1.02,
    },
    colors: {
      skin: '#f3c6a5',
      eye: '#0ea5e9',
      primaryOutfit: '#f97316',
      secondaryOutfit: '#1e3a8a',
      accentTrim: '#facc15',
      bootsGloves: '#1e293b',
    },
    accessories: {
      cape: false,
      capeColor: '#dc2626',
      tail: false,
      tailWrapped: false,
      scouter: false,
      scouterColor: '#22c55e',
      backSword: false,
      halo: false,
      scar: false,
    },
    transformations: [
      {
        id: `${uid}_base`,
        name: 'Forma Base',
        hairStyle: 'spiky_classic',
        hairColor: '#111827',
        eyeColor: '#0ea5e9',
        auraStyle: 'spiky_flame',
        auraColor: '#38bdf8',
        auraSecondaryColor: '#e0f2fe',
        auraIntensity: 0.85,
        muscleScale: 1.0,
        powerMultiplier: 1.0,
        speedMultiplier: 1.0,
        kiMultiplier: 1.0,
      },
      {
        id: `${uid}_t1`,
        name: 'Despertar Dorado',
        hairStyle: 'spiky_ascended',
        hairColor: '#facc15',
        eyeColor: '#22d3ee',
        auraStyle: 'spiky_flame',
        auraColor: '#fbbf24',
        auraSecondaryColor: '#fef08a',
        auraIntensity: 1.45,
        muscleScale: 1.1,
        powerMultiplier: 1.4,
        speedMultiplier: 1.25,
        kiMultiplier: 1.35,
      },
    ],
    combat: {
      comboStyle: 'rush_brawler',
      kiBlastStyle: 'rapid_spheres',
      kiColor: '#38bdf8',
      special1Type: 'kame_beam',
      special1: { name: 'Onda Estelar', color: '#38bdf8', damageScale: 1.1, kiCost: 30 },
      special2Type: 'meteor_rush',
      special2: { name: 'Combo Relámpago', color: '#fbbf24', damageScale: 1.15, kiCost: 35 },
      ultimateType: 'supernova_sphere',
      ultimate: { name: 'Supernova Final', color: '#f59e0b', damageScale: 1.7, kiCost: 100 },
    },
    presentation: {
      introAnim: 'power_flare',
      victoryAnim: 'heroic_fist',
      introLine: '¡Prepárate! Te mostraré el fruto de mi entrenamiento.',
      victoryLine: '¡Esta victoria es solo el comienzo de mi leyenda!',
      defeatLine: 'No puede ser... Volveré más fuerte que nunca.',
    },
  };
}
