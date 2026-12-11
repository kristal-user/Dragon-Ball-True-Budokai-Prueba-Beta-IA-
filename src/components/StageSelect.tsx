import React, { useState } from 'react';
import { STAGES } from '../data/stages';
import { FighterProfile, StageDefinition } from '../types/game';
import { soundEngine } from '../utils/sound';
import { ArrowLeft, MapPin, Swords } from 'lucide-react';

interface StageSelectProps {
  p1: FighterProfile;
  cpu: FighterProfile;
  initialStage: StageDefinition;
  onBack: () => void;
  onStartBattle: (stage: StageDefinition) => void;
}

export const StageSelect: React.FC<StageSelectProps> = ({
  p1,
  cpu,
  initialStage,
  onBack,
  onStartBattle,
}) => {
  const [selected, setSelected] = useState<StageDefinition>(initialStage);

  return (
    <div className="w-screen h-screen bg-[#070b14] text-slate-100 flex flex-col overflow-hidden">
      <header className="h-14 px-6 border-b border-slate-800 bg-slate-950/95 flex items-center justify-between shrink-0">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-sm font-semibold text-slate-300 hover:text-amber-400 cursor-pointer whitespace-nowrap"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Cambiar Luchadores</span>
        </button>

        <h1 className="font-display text-2xl md:text-3xl font-extrabold italic tracking-wider text-white">
          SELECTOR DE ESCENARIO 3D
        </h1>

        <div className="text-xs font-semibold text-slate-300 whitespace-nowrap">
          <span className="text-amber-400">{p1.name}</span> vs{' '}
          <span className="text-cyan-400">{cpu.name}</span>
        </div>
      </header>

      <main className="flex-1 p-6 md:p-10 flex flex-col justify-between gap-6 overflow-y-auto max-w-6xl w-full mx-auto">
        {/* Highlighted Stage Hero Preview */}
        <div
          className="relative border border-slate-700 p-8 md:p-10 flex flex-col justify-end min-h-[270px] overflow-hidden"
          style={{
            background: `linear-gradient(180deg, ${selected.skyTop} 0%, ${selected.skyBottom} 58%, ${selected.groundColor} 100%)`,
          }}
        >
          {/* Stylized Cel-Shaded Arena Silhouette SVG */}
          <svg
            className="pointer-events-none absolute inset-0 w-full h-full opacity-40"
            viewBox="0 0 800 300"
            preserveAspectRatio="none"
          >
            <polygon points="0,240 120,145 250,220 420,120 580,210 710,135 800,240 800,300 0,300" fill="#090d16" />
            <circle cx="660" cy="65" r="28" fill="#fef08a" opacity="0.7" />
          </svg>
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />

          <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="space-y-1.5 max-w-xl">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-400">
                <MapPin className="w-4 h-4" />
                <span>{selected.subtitle}</span>
                <span aria-hidden="true">·</span>
                <span>Radio {selected.arenaRadius}m</span>
              </div>
              <h2 className="font-display text-4xl md:text-5xl font-extrabold italic text-white leading-none">
                {selected.name}
              </h2>
              <p className="text-sm text-slate-200 leading-relaxed">
                {selected.description}
              </p>
            </div>

            <button
              onClick={() => {
                soundEngine.playTransform();
                onStartBattle(selected);
              }}
              className="px-8 py-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-lg flex items-center justify-center gap-2.5 clip-slant-both cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Swords className="w-5 h-5" />
              <span>¡INICIAR COMBATE!</span>
            </button>
          </div>
        </div>

        {/* 4 Stage Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {STAGES.map((st) => {
            const active = st.id === selected.id;
            return (
              <button
                key={st.id}
                onClick={() => {
                  soundEngine.playMenuClick(700);
                  setSelected(st);
                }}
                className={`text-left border transition-colors cursor-pointer overflow-hidden flex flex-col ${
                  active
                    ? 'border-amber-400 bg-slate-900'
                    : 'border-slate-800 bg-slate-900/60 hover:border-slate-600'
                }`}
              >
                <div
                  className="h-24 w-full relative"
                  style={{
                    background: `linear-gradient(180deg, ${st.skyTop} 0%, ${st.skyBottom} 65%, ${st.groundColor} 100%)`,
                  }}
                >
                  <div
                    className="absolute bottom-2 right-2 w-4 h-4 border border-white/50"
                    style={{ backgroundColor: st.accentColor }}
                  />
                </div>
                <div className="p-3.5 space-y-1">
                  <div className="font-display text-xl font-bold text-white">{st.name}</div>
                  <div className="text-xs text-slate-400">{st.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>
      </main>
    </div>
  );
};
