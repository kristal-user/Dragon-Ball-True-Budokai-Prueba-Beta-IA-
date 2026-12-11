export type OutfitStyle =
  | 'gi_classic'
  | 'saiyan_armor'
  | 'tactical_vest'
  | 'mystic_robe'
  | 'bio_carapace';

export type TexturePattern =
  | 'anime_smooth'
  | 'manga_halftone'
  | 'bio_scales'
  | 'tactical_weave'
  | 'energy_cracks';

export type HairStyle =
  | 'spiky_classic'
  | 'spiky_ascended'
  | 'wild_mane'
  | 'short_bangs'
  | 'mohawk'
  | 'bald_gloss'
  | 'warrior_ponytail'
  | 'bio_horns'
  | 'flowing_instinct'
  | 'galactic_crest';

export type AuraStyle =
  | 'spiky_flame'
  | 'bio_lightning'
  | 'divine_flare'
  | 'abyss_storm'
  | 'astral_prism';

export type ComboStyle =
  | 'rush_brawler'
  | 'heavy_impact'
  | 'acrobat_aerial'
  | 'blade_arts'
  | 'feral_blitz';

export type KiBlastStyle =
  | 'rapid_spheres'
  | 'cutting_discs'
  | 'precision_lasers'
  | 'dark_orbs';

export type Special1Type =
  | 'kame_beam'
  | 'destructor_disc'
  | 'gravity_bomb'
  | 'ki_barrage';

export type Special2Type =
  | 'meteor_rush'
  | 'flash_strike'
  | 'vanish_combo'
  | 'sonic_claw';

export type UltimateType =
  | 'supernova_sphere'
  | 'final_celestial_beam'
  | 'dimensional_judgment'
  | 'dragon_burst';

export type IntroAnimation =
  | 'sky_landing'
  | 'power_flare'
  | 'blade_draw'
  | 'arms_crossed_levitate';

export type VictoryAnimation =
  | 'heroic_fist'
  | 'arms_crossed_smirk'
  | 'blade_sheathe'
  | 'aura_ascension';

export interface BodyProportions {
  height: number; // 0.85 - 1.25
  headScale: number; // 0.85 - 1.2
  neckThickness: number; // 0.8 - 1.35
  shoulderWidth: number; // 0.85 - 1.35
  shoulderBulk: number; // 0.8 - 1.45
  chestWidth: number; // 0.85 - 1.35
  chestDepth: number; // 0.85 - 1.35
  armThickness: number; // 0.75 - 1.4
  forearmBulk: number; // 0.75 - 1.4
  waistWidth: number; // 0.75 - 1.3
  legThickness: number; // 0.8 - 1.35
  calfBulk: number; // 0.8 - 1.35
}

export interface CharacterColors {
  skin: string;
  eye: string;
  primaryOutfit: string;
  secondaryOutfit: string;
  accentTrim: string;
  bootsGloves: string;
}

export interface CharacterAccessories {
  cape: boolean;
  capeColor: string;
  tail: boolean;
  tailWrapped: boolean;
  scouter: boolean;
  scouterColor: string;
  backSword: boolean;
  halo: boolean;
  scar: boolean;
}

export interface TransformationForm {
  id: string;
  name: string;
  hairStyle: HairStyle;
  hairColor: string;
  eyeColor: string;
  auraStyle: AuraStyle;
  auraColor: string;
  auraSecondaryColor: string;
  auraIntensity: number; // 0.5 - 2.0
  muscleScale: number; // 0.9 - 1.35
  powerMultiplier: number; // 1.0 - 2.2
  speedMultiplier: number; // 1.0 - 1.6
  kiMultiplier: number; // 1.0 - 1.8
}

export interface SpecialMoveConfig {
  name: string;
  color: string;
  damageScale: number;
  kiCost: number;
}

export interface FighterProfile {
  id: string;
  name: string;
  title: string;
  archetype: string;
  isCustom: boolean;
  dpCost: number; // 1 - 10 Destruction Points like Sparking Zero
  baseStats: {
    hp: number; // e.g., 30000 - 45000
    attack: number; // 70 - 115
    defense: number; // 70 - 115
    speed: number; // 70 - 115
    kiPower: number; // 70 - 115
  };
  outfit: OutfitStyle;
  texturePattern: TexturePattern;
  body: BodyProportions;
  colors: CharacterColors;
  accessories: CharacterAccessories;
  transformations: TransformationForm[]; // Index 0 is Base Form; 1..N are transformations
  combat: {
    comboStyle: ComboStyle;
    kiBlastStyle: KiBlastStyle;
    kiColor: string;
    special1Type: Special1Type;
    special1: SpecialMoveConfig;
    special2Type: Special2Type;
    special2: SpecialMoveConfig;
    ultimateType: UltimateType;
    ultimate: SpecialMoveConfig;
  };
  presentation: {
    introAnim: IntroAnimation;
    victoryAnim: VictoryAnimation;
    introLine: string;
    rivalIntroLine?: string;
    victoryLine: string;
    defeatLine: string;
  };
}

export type StageId = 'namek_emerald' | 'world_tournament' | 'rocky_canyon' | 'cosmic_void';

export interface StageDefinition {
  id: StageId;
  name: string;
  subtitle: string;
  description: string;
  skyTop: string;
  skyBottom: string;
  fogColor: string;
  groundColor: string;
  accentColor: string;
  arenaRadius: number;
  hasRingOut?: boolean;
}

export type DifficultyLevel = 'principiante' | 'guerrero' | 'leyenda';

export type ScreenMode =
  | 'main_menu'
  | 'char_select'
  | 'stage_select'
  | 'z_warriors'
  | 'battle'
  | 'controls_guide';

export interface MatchSummary {
  winnerSide: 'player' | 'cpu';
  playerName: string;
  cpuName: string;
  playerFormName: string;
  cpuFormName: string;
  durationSeconds: number;
  damageDealt: number;
  maxCombo: number;
  transformationsUsed: number;
  specialsLanded: number;
  playerRemainingHpPct: number;
}
