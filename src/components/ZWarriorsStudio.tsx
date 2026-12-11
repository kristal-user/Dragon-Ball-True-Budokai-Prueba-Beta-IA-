import React, { useState } from 'react';
import {
  AuraStyle,
  BodyProportions,
  ComboStyle,
  FighterProfile,
  HairStyle,
  IntroAnimation,
  KiBlastStyle,
  OutfitStyle,
  Special1Type,
  Special2Type,
  TexturePattern,
  TransformationForm,
  UltimateType,
  VictoryAnimation,
} from '../types/game';
import { FighterPreview3D } from './FighterPreview3D';
import { FighterAnimState } from '../engine/characterRig';
import {
  createBlankCustomWarrior,
  deleteCustomWarrior,
  loadCustomWarriors,
  upsertCustomWarrior,
} from '../utils/storage';
import { soundEngine } from '../utils/sound';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  Copy,
  Flame,
  Plus,
  Save,
  Sparkles,
  Swords,
  Trash2,
  User,
} from 'lucide-react';

interface ZWarriorsStudioProps {
  initialEditId?: string | null;
  onBackToMenu: () => void;
  onFightWithWarrior: (warrior: FighterProfile) => void;
}

type StudioTab = 'body' | 'outfit' | 'forms' | 'combat';

const HAIR_OPTIONS: { id: HairStyle; label: string }[] = [
  { id: 'spiky_classic', label: 'Erizado Clásico' },
  { id: 'spiky_ascended', label: 'Erizado Ascendido' },
  { id: 'wild_mane', label: 'Melena Salvaje' },
  { id: 'short_bangs', label: 'Flequillo Futuro' },
  { id: 'warrior_ponytail', label: 'Coleta Guerrera' },
  { id: 'flowing_instinct', label: 'Instinto Flotante' },
  { id: 'mohawk', label: 'Cresta Mohawk' },
  { id: 'bio_horns', label: 'Cuernos Bio' },
  { id: 'galactic_crest', label: 'Corona Galáctica' },
  { id: 'bald_gloss', label: 'Cráneo Pulido' },
];

const AURA_OPTIONS: { id: AuraStyle; label: string }[] = [
  { id: 'spiky_flame', label: 'Llama Puntiaguda' },
  { id: 'bio_lightning', label: 'Rayos Eléctricos' },
  { id: 'divine_flare', label: 'Fulgor Divino' },
  { id: 'abyss_storm', label: 'Tormenta Abismal' },
  { id: 'astral_prism', label: 'Prisma Astral' },
];

const OUTFIT_OPTIONS: { id: OutfitStyle; label: string }[] = [
  { id: 'gi_classic', label: 'Gi Marcial Clásico' },
  { id: 'saiyan_armor', label: 'Armadura Saiyana' },
  { id: 'tactical_vest', label: 'Chaqueta Táctica' },
  { id: 'mystic_robe', label: 'Túnica Mística' },
  { id: 'bio_carapace', label: 'Caparazón Bio-Cósmico' },
];

const TEXTURE_OPTIONS: { id: TexturePattern; label: string }[] = [
  { id: 'anime_smooth', label: 'Anime Liso' },
  { id: 'manga_halftone', label: 'Trama Manga' },
  { id: 'tactical_weave', label: 'Fibra Táctica' },
  { id: 'bio_scales', label: 'Escamas Bio' },
  { id: 'energy_cracks', label: 'Grietas de Ki' },
];

export const ZWarriorsStudio: React.FC<ZWarriorsStudioProps> = ({
  initialEditId,
  onBackToMenu,
  onFightWithWarrior,
}) => {
  const [savedList, setSavedList] = useState<FighterProfile[]>(() => loadCustomWarriors());
  const [draft, setDraft] = useState<FighterProfile>(() => {
    const list = loadCustomWarriors();
    if (initialEditId) {
      const found = list.find((w) => w.id === initialEditId);
      if (found) return JSON.parse(JSON.stringify(found));
    }
    return list[0] ? JSON.parse(JSON.stringify(list[0])) : createBlankCustomWarrior();
  });

  const [activeTab, setActiveTab] = useState<StudioTab>('body');
  const [previewFormIdx, setPreviewFormIdx] = useState(0);
  const [previewAnim, setPreviewAnim] = useState<FighterAnimState>('idle');
  const [showAura, setShowAura] = useState(true);
  const [saveNotice, setSaveNotice] = useState(false);

  const safeFormIdx = Math.min(previewFormIdx, draft.transformations.length - 1);
  const currentForm = draft.transformations[safeFormIdx];

  const handleSave = () => {
    soundEngine.playMenuClick(780);
    const updated = upsertCustomWarrior(draft);
    setSavedList(updated);
    setSaveNotice(true);
    window.setTimeout(() => setSaveNotice(false), 1800);
  };

  const handleCreateNew = () => {
    soundEngine.playMenuClick(680);
    const fresh = createBlankCustomWarrior();
    setDraft(fresh);
    setPreviewFormIdx(0);
  };

  const handleSelectWarrior = (w: FighterProfile) => {
    soundEngine.playMenuClick(640);
    setDraft(JSON.parse(JSON.stringify(w)));
    setPreviewFormIdx(0);
  };

  const handleDuplicate = (w: FighterProfile) => {
    soundEngine.playMenuClick(700);
    const clone: FighterProfile = JSON.parse(JSON.stringify(w));
    clone.id = `zw_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    clone.name = `${w.name} II`;
    const updated = upsertCustomWarrior(clone);
    setSavedList(updated);
    setDraft(clone);
    setPreviewFormIdx(0);
  };

  const handleDelete = (id: string) => {
    soundEngine.playMenuClick(480);
    const updated = deleteCustomWarrior(id);
    setSavedList(updated);
    if (draft.id === id) {
      setDraft(updated[0] ? JSON.parse(JSON.stringify(updated[0])) : createBlankCustomWarrior());
      setPreviewFormIdx(0);
    }
  };

  const updateBody = (key: keyof BodyProportions, value: number) => {
    setDraft((prev) => ({
      ...prev,
      body: { ...prev.body, [key]: value },
    }));
  };

  const updateForm = (index: number, patch: Partial<TransformationForm>) => {
    setDraft((prev) => ({
      ...prev,
      transformations: prev.transformations.map((f, i) => (i === index ? { ...f, ...patch } : f)),
    }));
  };

  const addTransformation = () => {
    soundEngine.playTransform();
    const n = draft.transformations.length;
    const palette = [
      { hair: '#facc15', eye: '#06b6d4', aura: '#fbbf24', sec: '#fef08a', style: 'spiky_ascended' as HairStyle },
      { hair: '#ef4444', eye: '#f87171', aura: '#ef4444', sec: '#fb923c', style: 'wild_mane' as HairStyle },
      { hair: '#38bdf8', eye: '#22d3ee', aura: '#06b6d4', sec: '#e0f2fe', style: 'spiky_ascended' as HairStyle },
      { hair: '#e2e8f0', eye: '#cbd5e1', aura: '#a855f7', sec: '#f8fafc', style: 'flowing_instinct' as HairStyle },
    ];
    const preset = palette[(n - 1) % palette.length];
    const newForm: TransformationForm = {
      id: `form_${Date.now()}_${n}`,
      name: `Transformación ${n}`,
      hairStyle: preset.style,
      hairColor: preset.hair,
      eyeColor: preset.eye,
      auraStyle: n % 2 === 0 ? 'divine_flare' : 'spiky_flame',
      auraColor: preset.aura,
      auraSecondaryColor: preset.sec,
      auraIntensity: Math.min(2.0, 1.15 + n * 0.18),
      muscleScale: Math.min(1.3, 1.04 + n * 0.04),
      powerMultiplier: Number((1 + n * 0.28).toFixed(2)),
      speedMultiplier: Number((1 + n * 0.14).toFixed(2)),
      kiMultiplier: Number((1 + n * 0.22).toFixed(2)),
    };
    setDraft((prev) => ({
      ...prev,
      transformations: [...prev.transformations, newForm],
    }));
    setPreviewFormIdx(n);
  };

  const removeTransformation = (index: number) => {
    if (index === 0 || draft.transformations.length <= 1) return;
    setDraft((prev) => ({
      ...prev,
      transformations: prev.transformations.filter((_, i) => i !== index),
    }));
    setPreviewFormIdx((prev) => Math.max(0, Math.min(prev, draft.transformations.length - 2)));
  };

  const moveTransformation = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (index === 0 || target < 1 || target >= draft.transformations.length) return;
    const arr = [...draft.transformations];
    const [item] = arr.splice(index, 1);
    arr.splice(target, 0, item);
    setDraft((prev) => ({ ...prev, transformations: arr }));
    setPreviewFormIdx(target);
  };

  const bodySliders: { key: keyof BodyProportions; label: string; min: number; max: number }[] = [
    { key: 'height', label: 'Estatura General', min: 0.85, max: 1.24 },
    { key: 'headScale', label: 'Tamaño de Cabeza', min: 0.85, max: 1.18 },
    { key: 'neckThickness', label: 'Grosor de Cuello', min: 0.8, max: 1.35 },
    { key: 'shoulderWidth', label: 'Ancho de Hombros', min: 0.85, max: 1.35 },
    { key: 'shoulderBulk', label: 'Volumen Deltoides', min: 0.8, max: 1.45 },
    { key: 'chestWidth', label: 'Ancho de Pecho', min: 0.85, max: 1.35 },
    { key: 'chestDepth', label: 'Profundidad Torso', min: 0.85, max: 1.35 },
    { key: 'armThickness', label: 'Bíceps y Brazos', min: 0.75, max: 1.4 },
    { key: 'forearmBulk', label: 'Antebrazos y Puños', min: 0.75, max: 1.4 },
    { key: 'waistWidth', label: 'Cintura y Cadera', min: 0.75, max: 1.28 },
    { key: 'legThickness', label: 'Muslos y Piernas', min: 0.8, max: 1.35 },
    { key: 'calfBulk', label: 'Pantorrillas y Botas', min: 0.8, max: 1.35 },
  ];

  return (
    <div className="w-screen h-screen bg-[#070b14] text-slate-100 flex flex-col overflow-hidden">
      {/* Clean Studio Header (3-Zone Contract) */}
      <header className="h-14 px-5 border-b border-slate-800 bg-slate-950/90 flex items-center justify-between gap-6 shrink-0">
        <div className="flex items-center gap-4">
          <button
            onClick={onBackToMenu}
            className="flex items-center gap-1.5 text-sm font-semibold text-slate-300 hover:text-amber-400 cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Menú</span>
          </button>
          <span className="font-display text-2xl font-extrabold tracking-wider text-amber-400 whitespace-nowrap">
            Z WARRIORS STUDIO
          </span>
        </div>

        <nav className="flex items-center gap-1 bg-slate-900 p-1 border border-slate-800">
          {(
            [
              ['body', 'Cuerpo y Rasgos'],
              ['outfit', 'Traje y Texturas'],
              ['forms', `Transformaciones (${draft.transformations.length})`],
              ['combat', 'Habilidades y Diálogos'],
            ] as [StudioTab, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => {
                soundEngine.playMenuClick(660);
                setActiveTab(id);
              }}
              className={`px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeTab === id
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            onClick={handleSave}
            className="px-4 py-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            {saveNotice ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
            <span>{saveNotice ? '¡Guardado!' : 'Guardar Guerrero'}</span>
          </button>
          <button
            onClick={() => {
              const saved = upsertCustomWarrior(draft);
              setSavedList(saved);
              soundEngine.playMenuClick(840);
              onFightWithWarrior(draft);
            }}
            className="px-4 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Swords className="w-4 h-4" />
            <span>Combatir Ahora</span>
          </button>
        </div>
      </header>

      {/* Main 3-Column Studio Workspace */}
      <div className="flex-1 flex min-h-0">
        {/* Left Sidebar: Saved Custom Z Warriors */}
        <aside className="w-64 border-r border-slate-800 bg-slate-950/70 flex flex-col shrink-0">
          <div className="p-3 border-b border-slate-800 flex items-center justify-between">
            <span className="text-xs font-bold tracking-wider text-slate-300 uppercase">
              Guerreros Guardados
            </span>
            <button
              onClick={handleCreateNew}
              className="px-2.5 py-1 bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/50 text-amber-300 text-xs font-semibold flex items-center gap-1 cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Nuevo</span>
            </button>
          </div>
          <div className="flex-1 overflow-y-auto p-2.5 space-y-2">
            {savedList.map((w) => {
              const selected = w.id === draft.id;
              return (
                <div
                  key={w.id}
                  onClick={() => handleSelectWarrior(w)}
                  className={`p-2.5 border transition-colors cursor-pointer ${
                    selected
                      ? 'bg-slate-800/90 border-amber-400'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 shrink-0"
                        style={{ backgroundColor: w.colors.primaryOutfit }}
                      />
                      <span className="font-display text-lg font-bold text-white truncate">
                        {w.name}
                      </span>
                    </div>
                    <span className="text-[11px] font-mono-num text-cyan-400 shrink-0">
                      {w.transformations.length}F
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">{w.title}</div>
                  <div className="mt-2 flex items-center justify-end gap-1.5">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDuplicate(w);
                      }}
                      className="p-1 text-slate-400 hover:text-white cursor-pointer"
                      title="Duplicar"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    {savedList.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(w.id);
                        }}
                        className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                        title="Eliminar"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>

        {/* Center: Unobstructed 3D Cel-Shaded Character Viewport */}
        <main className="flex-1 relative min-w-0 bg-[#090f1d]">
          <FighterPreview3D
            profile={draft}
            formIndex={safeFormIdx}
            animState={previewAnim}
            showAura={showAura}
            accentColor={currentForm?.auraColor}
          />

          {/* Top-Left Live Character Readout */}
          <div className="pointer-events-none absolute top-4 left-4 bg-slate-950/85 border border-slate-800 px-4 py-2.5">
            <div className="font-display text-3xl font-extrabold text-white leading-none">
              {draft.name || 'Sin Nombre'}
            </div>
            <div className="text-xs text-slate-400 mt-1 flex items-center gap-2">
              <span>{draft.title}</span>
              <span aria-hidden="true">·</span>
              <span className="text-amber-400 font-semibold">{currentForm?.name}</span>
            </div>
          </div>

          {/* Bottom Dock: Form Switcher & Pose Preview */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 w-[min(680px,92%)] bg-slate-950/90 border border-slate-700 p-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 flex-wrap">
              {draft.transformations.map((tf, idx) => (
                <button
                  key={tf.id}
                  onClick={() => setPreviewFormIdx(idx)}
                  className={`px-2.5 py-1 text-xs font-semibold border cursor-pointer whitespace-nowrap ${
                    safeFormIdx === idx
                      ? 'bg-amber-500 text-slate-950 border-amber-300'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  {idx === 0 ? 'Base' : `T${idx}: ${tf.name}`}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              {(
                [
                  ['idle', 'Pose'],
                  ['charge', 'Cargar'],
                  ['punch_1', 'Golpe'],
                  ['special_beam', 'Onda'],
                  ['victory_fist', 'Victoria'],
                ] as [FighterAnimState, string][]
              ).map(([st, lbl]) => (
                <button
                  key={st}
                  onClick={() => setPreviewAnim(st)}
                  className={`px-2 py-1 text-[11px] font-semibold cursor-pointer whitespace-nowrap ${
                    previewAnim === st
                      ? 'bg-cyan-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:text-white'
                  }`}
                >
                  {lbl}
                </button>
              ))}
              <button
                onClick={() => setShowAura((a) => !a)}
                className={`px-2.5 py-1 text-[11px] font-semibold border flex items-center gap-1 cursor-pointer whitespace-nowrap ${
                  showAura
                    ? 'bg-amber-500/20 text-amber-300 border-amber-400/60'
                    : 'bg-slate-900 text-slate-400 border-slate-700'
                }`}
              >
                <Flame className="w-3 h-3" />
                <span>Aura</span>
              </button>
            </div>
          </div>
        </main>

        {/* Right Panel: Deep Customization Controls */}
        <section className="w-[410px] border-l border-slate-800 bg-slate-950/85 overflow-y-auto p-4 space-y-5 shrink-0">
          {activeTab === 'body' && (
            <div className="space-y-4">
              <div className="space-y-3 border-b border-slate-800 pb-4">
                <h3 className="font-display text-xl font-bold text-amber-400 flex items-center gap-2">
                  <User className="w-4 h-4" />
                  <span>Identidad y Poder Base</span>
                </h3>
                <div className="grid grid-cols-2 gap-2.5">
                  <label className="text-xs space-y-1">
                    <span className="text-slate-400">Nombre</span>
                    <input
                      type="text"
                      value={draft.name}
                      onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-sm text-white focus:border-amber-400 outline-none"
                    />
                  </label>
                  <label className="text-xs space-y-1">
                    <span className="text-slate-400">Título</span>
                    <input
                      type="text"
                      value={draft.title}
                      onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-sm text-white focus:border-amber-400 outline-none"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-2.5 pt-1">
                  {(
                    [
                      ['attack', 'Ataque', 70, 115],
                      ['defense', 'Defensa', 70, 115],
                      ['speed', 'Velocidad', 70, 115],
                      ['kiPower', 'Poder Ki', 70, 115],
                    ] as const
                  ).map(([stat, lbl, min, max]) => (
                    <label key={stat} className="text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-400">{lbl}</span>
                        <span className="font-mono-num text-amber-300 font-bold">
                          {draft.baseStats[stat]}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={min}
                        max={max}
                        value={draft.baseStats[stat]}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            baseStats: { ...draft.baseStats, [stat]: Number(e.target.value) },
                          })
                        }
                        className="w-full accent-amber-500"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h3 className="font-display text-xl font-bold text-amber-400">
                  Escultura de Partes del Cuerpo
                </h3>
                <div className="grid grid-cols-2 gap-x-3 gap-y-2.5">
                  {bodySliders.map((s) => (
                    <label key={s.key} className="text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-300">{s.label}</span>
                        <span className="font-mono-num text-cyan-300">
                          {Math.round(draft.body[s.key] * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={s.min}
                        max={s.max}
                        step={0.02}
                        value={draft.body[s.key]}
                        onChange={(e) => updateBody(s.key, Number(e.target.value))}
                        className="w-full accent-cyan-400"
                      />
                    </label>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'outfit' && (
            <div className="space-y-5">
              <div className="space-y-2.5">
                <h3 className="font-display text-xl font-bold text-amber-400">
                  Estilo de Traje / Armadura
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {OUTFIT_OPTIONS.map((o) => (
                    <button
                      key={o.id}
                      onClick={() => setDraft({ ...draft, outfit: o.id })}
                      className={`px-3 py-2 text-xs font-semibold border text-left cursor-pointer ${
                        draft.outfit === o.id
                          ? 'bg-amber-500 text-slate-950 border-amber-300'
                          : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <h3 className="font-display text-xl font-bold text-amber-400">
                  Textura de Superficie Cel-Shaded
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  {TEXTURE_OPTIONS.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setDraft({ ...draft, texturePattern: t.id })}
                      className={`px-3 py-2 text-xs font-semibold border text-left cursor-pointer ${
                        draft.texturePattern === t.id
                          ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                          : 'bg-slate-900 text-slate-200 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <h3 className="font-display text-xl font-bold text-amber-400">
                  Paleta de Colores
                </h3>
                <div className="grid grid-cols-3 gap-2.5">
                  {(
                    [
                      ['skin', 'Piel'],
                      ['primaryOutfit', 'Traje 1'],
                      ['secondaryOutfit', 'Traje 2'],
                      ['accentTrim', 'Cinturón'],
                      ['bootsGloves', 'Botas/Puños'],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key} className="text-xs flex flex-col gap-1 bg-slate-900 p-2 border border-slate-800">
                      <span className="text-slate-300">{label}</span>
                      <input
                        type="color"
                        value={draft.colors[key]}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            colors: { ...draft.colors, [key]: e.target.value },
                          })
                        }
                        className="w-full h-7 cursor-pointer bg-transparent border-0"
                      />
                    </label>
                  ))}
                </div>
              </div>

              <div className="space-y-2.5">
                <h3 className="font-display text-xl font-bold text-amber-400">
                  Accesorios de Guerrero
                </h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {(
                    [
                      ['cape', 'Capa Ondeante'],
                      ['tail', 'Cola Saiyana/Bio'],
                      ['tailWrapped', 'Cola Enrollada'],
                      ['scouter', 'Rastreador Scouter'],
                      ['backSword', 'Espada en Espalda'],
                      ['halo', 'Halo Celestial'],
                      ['scar', 'Cicatriz Facial'],
                    ] as const
                  ).map(([key, lbl]) => (
                    <label
                      key={key}
                      className="flex items-center justify-between bg-slate-900 border border-slate-800 px-3 py-2 cursor-pointer"
                    >
                      <span className="text-slate-200">{lbl}</span>
                      <input
                        type="checkbox"
                        checked={draft.accessories[key]}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            accessories: { ...draft.accessories, [key]: e.target.checked },
                          })
                        }
                        className="accent-amber-500 w-4 h-4"
                      />
                    </label>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  {draft.accessories.cape && (
                    <label className="text-xs bg-slate-900 p-2 border border-slate-800 flex items-center justify-between">
                      <span>Color Capa</span>
                      <input
                        type="color"
                        value={draft.accessories.capeColor}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            accessories: { ...draft.accessories, capeColor: e.target.value },
                          })
                        }
                      />
                    </label>
                  )}
                  {draft.accessories.scouter && (
                    <label className="text-xs bg-slate-900 p-2 border border-slate-800 flex items-center justify-between">
                      <span>Color Scouter</span>
                      <input
                        type="color"
                        value={draft.accessories.scouterColor}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            accessories: { ...draft.accessories, scouterColor: e.target.value },
                          })
                        }
                      />
                    </label>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'forms' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold text-amber-400 flex items-center gap-2">
                  <Sparkles className="w-4 h-4" />
                  <span>Transformaciones Ilimitadas</span>
                </h3>
                <button
                  onClick={addTransformation}
                  className="px-3 py-1.5 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Añadir Forma</span>
                </button>
              </div>

              {/* Form Selector List */}
              <div className="space-y-1.5">
                {draft.transformations.map((tf, idx) => (
                  <div
                    key={tf.id}
                    onClick={() => setPreviewFormIdx(idx)}
                    className={`flex items-center justify-between px-3 py-2 border cursor-pointer ${
                      safeFormIdx === idx
                        ? 'bg-slate-800 border-amber-400'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-3 h-3 shrink-0"
                        style={{ backgroundColor: tf.hairColor }}
                      />
                      <span className="text-xs font-bold text-white truncate">
                        {idx === 0 ? `Base · ${tf.name}` : `T${idx} · ${tf.name}`}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {idx > 0 && (
                        <>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              moveTransformation(idx, -1);
                            }}
                            className="p-1 text-slate-400 hover:text-white cursor-pointer"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              moveTransformation(idx, 1);
                            }}
                            className="p-1 text-slate-400 hover:text-white cursor-pointer"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              removeTransformation(idx);
                            }}
                            className="p-1 text-slate-400 hover:text-rose-400 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Edit Active Transformation */}
              {currentForm && (
                <div className="border-t border-slate-800 pt-4 space-y-3">
                  <label className="text-xs block space-y-1">
                    <span className="text-slate-400">Nombre de Transformación</span>
                    <input
                      type="text"
                      value={currentForm.name}
                      onChange={(e) => updateForm(safeFormIdx, { name: e.target.value })}
                      className="w-full bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-sm text-white"
                    />
                  </label>

                  <div className="space-y-1.5">
                    <span className="text-xs text-slate-400 block">Estilo de Cabello / Cabeza</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {HAIR_OPTIONS.map((h) => (
                        <button
                          key={h.id}
                          onClick={() => updateForm(safeFormIdx, { hairStyle: h.id })}
                          className={`px-2 py-1.5 text-[11px] font-semibold border text-left cursor-pointer ${
                            currentForm.hairStyle === h.id
                              ? 'bg-amber-500 text-slate-950 border-amber-300'
                              : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
                          }`}
                        >
                          {h.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <span className="text-xs text-slate-400 block">Estilo de Aura Puntiaguda</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {AURA_OPTIONS.map((a) => (
                        <button
                          key={a.id}
                          onClick={() => updateForm(safeFormIdx, { auraStyle: a.id })}
                          className={`px-2 py-1.5 text-[11px] font-semibold border text-left cursor-pointer ${
                            currentForm.auraStyle === a.id
                              ? 'bg-cyan-500 text-slate-950 border-cyan-300'
                              : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-600'
                          }`}
                        >
                          {a.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-2">
                    {(
                      [
                        ['hairColor', 'Pelo'],
                        ['eyeColor', 'Ojos'],
                        ['auraColor', 'Aura 1'],
                        ['auraSecondaryColor', 'Aura 2'],
                      ] as const
                    ).map(([key, lbl]) => (
                      <label key={key} className="text-[11px] bg-slate-900 p-1.5 border border-slate-800 flex flex-col gap-1">
                        <span className="text-slate-400">{lbl}</span>
                        <input
                          type="color"
                          value={currentForm[key]}
                          onChange={(e) => updateForm(safeFormIdx, { [key]: e.target.value })}
                          className="w-full h-6 cursor-pointer"
                        />
                      </label>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <label className="text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Masa Muscular</span>
                        <span className="font-mono-num text-amber-300">
                          {currentForm.muscleScale.toFixed(2)}x
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.9}
                        max={1.35}
                        step={0.02}
                        value={currentForm.muscleScale}
                        onChange={(e) =>
                          updateForm(safeFormIdx, { muscleScale: Number(e.target.value) })
                        }
                        className="w-full accent-amber-500"
                      />
                    </label>
                    <label className="text-xs space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-400">Multiplicador Poder</span>
                        <span className="font-mono-num text-cyan-300">
                          {currentForm.powerMultiplier.toFixed(2)}x
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1.0}
                        max={2.2}
                        step={0.05}
                        value={currentForm.powerMultiplier}
                        onChange={(e) =>
                          updateForm(safeFormIdx, { powerMultiplier: Number(e.target.value) })
                        }
                        className="w-full accent-cyan-400"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'combat' && (
            <div className="space-y-4">
              <div className="space-y-2.5">
                <h3 className="font-display text-xl font-bold text-amber-400">
                  Estilo de Combos y Ráfagas Ki
                </h3>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <label className="space-y-1">
                    <span className="text-slate-400">Arte Marcial (Combos)</span>
                    <select
                      value={draft.combat.comboStyle}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          combat: { ...draft.combat, comboStyle: e.target.value as ComboStyle },
                        })
                      }
                      className="w-full bg-slate-900 border border-slate-700 px-2 py-1.5 text-white"
                    >
                      <option value="rush_brawler">Puño Veloz Rush</option>
                      <option value="heavy_impact">Golpes Pesados</option>
                      <option value="acrobat_aerial">Acrobático Aéreo</option>
                      <option value="blade_arts">Hoja de Energía (Espada)</option>
                      <option value="feral_blitz">Ráfaga Salvaje</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-400">Ráfaga de Ki</span>
                    <select
                      value={draft.combat.kiBlastStyle}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          combat: { ...draft.combat, kiBlastStyle: e.target.value as KiBlastStyle },
                        })
                      }
                      className="w-full bg-slate-900 border border-slate-700 px-2 py-1.5 text-white"
                    >
                      <option value="rapid_spheres">Esferas Rápidas</option>
                      <option value="cutting_discs">Discos Cortantes</option>
                      <option value="precision_lasers">Rayos Láser</option>
                      <option value="dark_orbs">Orbes Oscuros</option>
                    </select>
                  </label>
                </div>
                <label className="text-xs flex items-center justify-between bg-slate-900 border border-slate-800 px-3 py-2">
                  <span className="text-slate-300">Color de Ráfagas Ki</span>
                  <input
                    type="color"
                    value={draft.combat.kiColor}
                    onChange={(e) =>
                      setDraft({ ...draft, combat: { ...draft.combat, kiColor: e.target.value } })
                    }
                  />
                </label>
              </div>

              {/* Special 1, Special 2, Ultimate */}
              <div className="space-y-3 border-t border-slate-800 pt-3">
                <h3 className="font-display text-xl font-bold text-amber-400">
                  Habilidades Especiales y Definitivo
                </h3>

                {/* Special 1 */}
                <div className="bg-slate-900/70 border border-slate-800 p-2.5 space-y-2 text-xs">
                  <div className="font-bold text-cyan-300">Habilidad Especial 1 [Tecla 1]</div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={draft.combat.special1.name}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          combat: {
                            ...draft.combat,
                            special1: { ...draft.combat.special1, name: e.target.value },
                          },
                        })
                      }
                      className="bg-slate-950 border border-slate-700 px-2 py-1 text-white"
                      placeholder="Nombre del ataque"
                    />
                    <select
                      value={draft.combat.special1Type}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          combat: {
                            ...draft.combat,
                            special1Type: e.target.value as Special1Type,
                          },
                        })
                      }
                      className="bg-slate-950 border border-slate-700 px-2 py-1 text-white"
                    >
                      <option value="kame_beam">Rayo de Energía</option>
                      <option value="destructor_disc">Disco Cortante</option>
                      <option value="gravity_bomb">Bomba de Ki</option>
                      <option value="ki_barrage">Lluvia de Esferas</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Color de Técnica</span>
                    <input
                      type="color"
                      value={draft.combat.special1.color}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          combat: {
                            ...draft.combat,
                            special1: { ...draft.combat.special1, color: e.target.value },
                          },
                        })
                      }
                    />
                  </div>
                </div>

                {/* Special 2 */}
                <div className="bg-slate-900/70 border border-slate-800 p-2.5 space-y-2 text-xs">
                  <div className="font-bold text-orange-300">Habilidad Especial 2 [Tecla 2]</div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={draft.combat.special2.name}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          combat: {
                            ...draft.combat,
                            special2: { ...draft.combat.special2, name: e.target.value },
                          },
                        })
                      }
                      className="bg-slate-950 border border-slate-700 px-2 py-1 text-white"
                    />
                    <select
                      value={draft.combat.special2Type}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          combat: {
                            ...draft.combat,
                            special2Type: e.target.value as Special2Type,
                          },
                        })
                      }
                      className="bg-slate-950 border border-slate-700 px-2 py-1 text-white"
                    >
                      <option value="meteor_rush">Meteoro Rush</option>
                      <option value="flash_strike">Impacto Relámpago</option>
                      <option value="vanish_combo">Combo Teletransporte</option>
                      <option value="sonic_claw">Garra Sónica</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Color de Técnica</span>
                    <input
                      type="color"
                      value={draft.combat.special2.color}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          combat: {
                            ...draft.combat,
                            special2: { ...draft.combat.special2, color: e.target.value },
                          },
                        })
                      }
                    />
                  </div>
                </div>

                {/* Ultimate */}
                <div className="bg-slate-900/70 border border-amber-500/40 p-2.5 space-y-2 text-xs">
                  <div className="font-bold text-amber-300">Ataque Definitivo [Tecla 3]</div>
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={draft.combat.ultimate.name}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          combat: {
                            ...draft.combat,
                            ultimate: { ...draft.combat.ultimate, name: e.target.value },
                          },
                        })
                      }
                      className="bg-slate-950 border border-slate-700 px-2 py-1 text-white"
                    />
                    <select
                      value={draft.combat.ultimateType}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          combat: {
                            ...draft.combat,
                            ultimateType: e.target.value as UltimateType,
                          },
                        })
                      }
                      className="bg-slate-950 border border-slate-700 px-2 py-1 text-white"
                    >
                      <option value="supernova_sphere">Supernova Gigante</option>
                      <option value="final_celestial_beam">Cañón Celestial</option>
                      <option value="dimensional_judgment">Juicio Dimensional</option>
                      <option value="dragon_burst">Estallido Dragón</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">Color Definitivo</span>
                    <input
                      type="color"
                      value={draft.combat.ultimate.color}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          combat: {
                            ...draft.combat,
                            ultimate: { ...draft.combat.ultimate, color: e.target.value },
                          },
                        })
                      }
                    />
                  </div>
                </div>
              </div>

              {/* Entrance, Victory, Defeat Animations & Dialogues */}
              <div className="space-y-2.5 border-t border-slate-800 pt-3 text-xs">
                <h3 className="font-display text-xl font-bold text-amber-400">
                  Entrada, Salida y Diálogos
                </h3>
                <div className="grid grid-cols-2 gap-2">
                  <label className="space-y-1">
                    <span className="text-slate-400">Animación Entrada</span>
                    <select
                      value={draft.presentation.introAnim}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          presentation: {
                            ...draft.presentation,
                            introAnim: e.target.value as IntroAnimation,
                          },
                        })
                      }
                      className="w-full bg-slate-900 border border-slate-700 px-2 py-1.5 text-white"
                    >
                      <option value="power_flare">Explosión de Aura</option>
                      <option value="sky_landing">Aterrizaje del Cielo</option>
                      <option value="blade_draw">Desenvaine / Guardia</option>
                      <option value="arms_crossed_levitate">Levitación Cruzada</option>
                    </select>
                  </label>
                  <label className="space-y-1">
                    <span className="text-slate-400">Animación Victoria</span>
                    <select
                      value={draft.presentation.victoryAnim}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          presentation: {
                            ...draft.presentation,
                            victoryAnim: e.target.value as VictoryAnimation,
                          },
                        })
                      }
                      className="w-full bg-slate-900 border border-slate-700 px-2 py-1.5 text-white"
                    >
                      <option value="heroic_fist">Puño al Cielo</option>
                      <option value="arms_crossed_smirk">Brazos Cruzados</option>
                      <option value="blade_sheathe">Postura de Espada</option>
                      <option value="aura_ascension">Ascensión de Aura</option>
                    </select>
                  </label>
                </div>

                <label className="block space-y-1">
                  <span className="text-slate-400">Diálogo de Entrada</span>
                  <input
                    type="text"
                    value={draft.presentation.introLine}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        presentation: { ...draft.presentation, introLine: e.target.value },
                      })
                    }
                    className="w-full bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-slate-400">Diálogo de Victoria</span>
                  <input
                    type="text"
                    value={draft.presentation.victoryLine}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        presentation: { ...draft.presentation, victoryLine: e.target.value },
                      })
                    }
                    className="w-full bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-white"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-slate-400">Diálogo de Derrota</span>
                  <input
                    type="text"
                    value={draft.presentation.defeatLine}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        presentation: { ...draft.presentation, defeatLine: e.target.value },
                      })
                    }
                    className="w-full bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-white"
                  />
                </label>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
