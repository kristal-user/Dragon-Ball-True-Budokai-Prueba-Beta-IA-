import React, { useState } from 'react';
import { DifficultyLevel, FighterProfile } from '../types/game';
import { FighterPreview3D } from './FighterPreview3D';
import { soundEngine } from '../utils/sound';
import { ArrowLeft, ArrowRight, Sparkles, UserCog } from 'lucide-react';

interface CharacterSelectProps {
  fighters: FighterProfile[];
  initialP1: FighterProfile;
  initialCpu: FighterProfile;
  difficulty: DifficultyLevel;
  onChangeDifficulty: (d: DifficultyLevel) => void;
  onBack: () => void;
  onConfirm: (p1: FighterProfile, cpu: FighterProfile) => void;
  onEditWarrior: (w: FighterProfile) => void;
}

export const CharacterSelect: React.FC<CharacterSelectProps> = ({
  fighters,
  initialP1,
  initialCpu,
  difficulty,
  onChangeDifficulty,
  onBack,
  onConfirm,
  onEditWarrior,
}) => {
  const [p1, setP1] = useState<FighterProfile>(initialP1);
  const [cpu, setCpu] = useState<FighterProfile>(initialCpu);
  const [p1FormIdx, setP1FormIdx] = useState(0);
  const [cpuFormIdx, setCpuFormIdx] = useState(0);
  const [selectingSlot, setSelectingSlot] = useState<'p1' | 'cpu'>('p1');
  const [filter, setFilter] = useState<'all' | 'official' | 'custom'>('all');

  const visibleFighters = fighters.filter((f) => {
    if (filter === 'official') return !f.isCustom;
    if (filter === 'custom') return f.isCustom;
    return true;
  });

  const handlePickFighter = (f: FighterProfile) => {
    soundEngine.playMenuClick(selectingSlot === 'p1' ? 760 : 640);
    if (selectingSlot === 'p1') {
      setP1(f);
      setP1FormIdx(0);
    } else {
      setCpu(f);
      setCpuFormIdx(0);
    }
  };

  return (
    <div className="w-screen h-screen bg-[#070b14] text-slate-100 flex flex-col overflow-hidden">
      {/* Header */}
      <header className="h-14 px-6 border-b border-slate-800 bg-slate-950/95 flex items-center justify-between gap-6 shrink-0">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-sm font-semibold text-slate-300 hover:text-amber-400 cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Menú</span>
        </button>

        <h1 className="font-display text-2xl md:text-3xl font-extrabold italic tracking-wider text-white">
          SELECTOR DE LUCHADORES
        </h1>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400 hidden sm:inline">Dificultad CPU:</span>
          <div className="flex bg-slate-900 border border-slate-800 p-0.5">
            {(['principiante', 'guerrero', 'leyenda'] as DifficultyLevel[]).map((d) => (
              <button
                key={d}
                onClick={() => {
                  soundEngine.playMenuClick(660);
                  onChangeDifficulty(d);
                }}
                className={`px-2.5 py-1 text-xs font-semibold capitalize cursor-pointer whitespace-nowrap ${
                  difficulty === d
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Top Split: P1 3D Preview vs CPU 3D Preview */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 min-h-0 relative">
        {/* Player 1 Viewport */}
        <div
          onClick={() => setSelectingSlot('p1')}
          className={`relative border-b md:border-b-0 md:border-r border-slate-800 overflow-hidden cursor-pointer ${
            selectingSlot === 'p1' ? 'ring-2 ring-inset ring-amber-400/70' : ''
          }`}
        >
          <FighterPreview3D
            profile={p1}
            formIndex={Math.min(p1FormIdx, p1.transformations.length - 1)}
            animState="idle"
            showAura={true}
            accentColor="#f59e0b"
          />
          <div className="pointer-events-none absolute top-4 left-4 bg-slate-950/85 border border-amber-500/50 px-4 py-2">
            <div className="text-[11px] font-bold tracking-wider uppercase text-amber-400">
              Jugador 1 {selectingSlot === 'p1' ? '· Seleccionando' : ''}
            </div>
            <div className="font-display text-3xl font-extrabold text-white leading-none mt-0.5">
              {p1.name}
            </div>
            <div className="text-xs text-slate-300 mt-1">
              {p1.title} · {p1.transformations.length} Formas
            </div>
          </div>

          <div className="absolute bottom-3 left-4 flex items-center gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setP1FormIdx((i) => (i + 1) % p1.transformations.length);
              }}
              className="px-3 py-1 bg-slate-950/90 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-amber-300 flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Forma: {p1.transformations[Math.min(p1FormIdx, p1.transformations.length - 1)]?.name}</span>
            </button>
            {p1.isCustom && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEditWarrior(p1);
                }}
                className="px-2.5 py-1 bg-slate-950/90 hover:bg-slate-800 border border-cyan-500/50 text-xs font-semibold text-cyan-300 flex items-center gap-1 cursor-pointer"
              >
                <UserCog className="w-3.5 h-3.5" />
                <span>Editar</span>
              </button>
            )}
          </div>
        </div>

        {/* Center VS Badge */}
        <div className="hidden md:flex pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-10 w-16 h-16 bg-slate-950 border-2 border-amber-400 items-center justify-center clip-hexagon">
          <span className="font-display text-2xl font-extrabold italic text-amber-400">
            VS
          </span>
        </div>

        {/* CPU Viewport */}
        <div
          onClick={() => setSelectingSlot('cpu')}
          className={`relative overflow-hidden cursor-pointer ${
            selectingSlot === 'cpu' ? 'ring-2 ring-inset ring-cyan-400/70' : ''
          }`}
        >
          <FighterPreview3D
            profile={cpu}
            formIndex={Math.min(cpuFormIdx, cpu.transformations.length - 1)}
            animState="idle"
            showAura={true}
            accentColor="#06b6d4"
          />
          <div className="pointer-events-none absolute top-4 right-4 text-right bg-slate-950/85 border border-cyan-500/50 px-4 py-2">
            <div className="text-[11px] font-bold tracking-wider uppercase text-cyan-400">
              Rival CPU {selectingSlot === 'cpu' ? '· Seleccionando' : ''}
            </div>
            <div className="font-display text-3xl font-extrabold text-white leading-none mt-0.5">
              {cpu.name}
            </div>
            <div className="text-xs text-slate-300 mt-1">
              {cpu.title} · {cpu.transformations.length} Formas
            </div>
          </div>

          <div className="absolute bottom-3 right-4 flex items-center gap-2">
            <button
              onClick={(e) => {
                e.stopPropagation();
                setCpuFormIdx((i) => (i + 1) % cpu.transformations.length);
              }}
              className="px-3 py-1 bg-slate-950/90 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-cyan-300 flex items-center gap-1 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Forma: {cpu.transformations[Math.min(cpuFormIdx, cpu.transformations.length - 1)]?.name}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Roster Grid & Slot Controls */}
      <section className="h-56 border-t border-slate-800 bg-slate-950 px-6 py-3 flex flex-col gap-2.5 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <div className="flex bg-slate-900 border border-slate-800 p-0.5">
              <button
                onClick={() => setSelectingSlot('p1')}
                className={`px-3 py-1 text-xs font-bold cursor-pointer ${
                  selectingSlot === 'p1' ? 'bg-amber-500 text-slate-950' : 'text-slate-300'
                }`}
              >
                Elegir Jugador 1
              </button>
              <button
                onClick={() => setSelectingSlot('cpu')}
                className={`px-3 py-1 text-xs font-bold cursor-pointer ${
                  selectingSlot === 'cpu' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300'
                }`}
              >
                Elegir Rival CPU
              </button>
            </div>

            <div className="flex bg-slate-900 border border-slate-800 p-0.5">
              {(
                [
                  ['all', 'Todos'],
                  ['official', 'Oficiales'],
                  ['custom', 'Z Warriors'],
                ] as const
              ).map(([id, lbl]) => (
                <button
                  key={id}
                  onClick={() => setFilter(id)}
                  className={`px-3 py-1 text-xs font-semibold cursor-pointer ${
                    filter === id ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {lbl}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => {
              soundEngine.playMenuClick(820);
              onConfirm(p1, cpu);
            }}
            className="px-6 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm flex items-center gap-2 clip-slant-both cursor-pointer whitespace-nowrap"
          >
            <span>Elegir Escenario</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex-1 overflow-x-auto flex items-stretch gap-2.5 pb-1">
          {visibleFighters.map((f) => {
            const isP1 = p1.id === f.id;
            const isCpu = cpu.id === f.id;
            return (
              <button
                key={f.id}
                onClick={() => handlePickFighter(f)}
                className={`min-w-[164px] max-w-[164px] p-3 border text-left flex flex-col justify-between transition-colors cursor-pointer shrink-0 ${
                  isP1 && isCpu
                    ? 'bg-slate-800 border-emerald-400'
                    : isP1
                    ? 'bg-slate-800/95 border-amber-400'
                    : isCpu
                    ? 'bg-slate-800/95 border-cyan-400'
                    : 'bg-slate-900/75 border-slate-800 hover:border-slate-600'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="w-3 h-3 shrink-0"
                      style={{ backgroundColor: f.colors.primaryOutfit }}
                    />
                    <span className="text-[11px] font-mono-num text-slate-400">
                      {f.isCustom ? 'Z-WARRIOR' : `DP ${f.dpCost}`}
                    </span>
                  </div>
                  <div className="font-display text-xl font-bold text-white truncate mt-1.5">
                    {f.name}
                  </div>
                  <div className="text-[11px] text-slate-400 truncate">{f.archetype}</div>
                </div>

                <div className="flex items-center justify-between text-[11px] font-mono-num pt-2 border-t border-slate-800">
                  <span className="text-slate-300">{f.transformations.length} Formas</span>
                  <span className="font-bold">
                    {isP1 && <span className="text-amber-400">P1 </span>}
                    {isCpu && <span className="text-cyan-400">CPU</span>}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
