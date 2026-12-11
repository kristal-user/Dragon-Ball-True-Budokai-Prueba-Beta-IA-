import React, { useState } from 'react';
import { FighterProfile } from '../types/game';
import { FighterPreview3D } from './FighterPreview3D';
import { soundEngine } from '../utils/sound';
import {
  BookOpen,
  Flame,
  Play,
  Sparkles,
  Swords,
  UserPlus,
  Volume2,
  VolumeX,
} from 'lucide-react';

interface MainMenuProps {
  showcaseFighter: FighterProfile;
  customCount: number;
  onStartVersus: () => void;
  onQuickFight: () => void;
  onOpenZWarriors: () => void;
  onOpenControls: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  showcaseFighter,
  customCount,
  onStartVersus,
  onQuickFight,
  onOpenZWarriors,
  onOpenControls,
}) => {
  const [muted, setMuted] = useState(soundEngine.isMuted());
  const [previewForm, setPreviewForm] = useState(
    Math.min(1, showcaseFighter.transformations.length - 1)
  );

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    soundEngine.setMuted(next);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#070b14] text-slate-100">
      {/* Live 3D Cel-Shaded Fighter Showcase on Right Half */}
      <div className="absolute inset-0 md:left-[28%] pointer-events-auto">
        <FighterPreview3D
          profile={showcaseFighter}
          formIndex={previewForm}
          animState="charge"
          showAura={true}
          autoRotate={true}
        />
      </div>

      {/* Contrast Scrim for Crisp Typography */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#070b14] via-[#070b14]/88 to-transparent" />

      {/* Top Bar */}
      <header className="relative z-10 h-16 px-6 md:px-12 flex items-center justify-between border-b border-slate-800/70">
        <div className="flex items-center gap-3">
          <span className="font-display text-2xl font-extrabold tracking-wider text-amber-400">
           TRUE BUDOKAI
          </span>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              soundEngine.playMenuClick(660);
              setPreviewForm((p) => (p + 1) % showcaseFighter.transformations.length);
            }}
            className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-amber-300 flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              Vista: {showcaseFighter.transformations[previewForm]?.name}
            </span>
          </button>
          <button
            onClick={toggleMute}
            className="p-2 bg-slate-900 hover:bg-slate-800 border border-slate-700 text-slate-200 cursor-pointer"
            title={muted ? 'Activar Audio' : 'Silenciar Audio'}
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
        </div>
      </header>

      {/* Main Navigation & Hero Focal Block */}
      <main className="relative z-10 h-[calc(100vh-4rem)] px-6 md:px-14 flex flex-col justify-center max-w-2xl">
        <div className="space-y-3 mb-8">
          <p className="text-xs font-semibold tracking-widest uppercase text-cyan-400">
            Combate Arena 3D Cel-Shaded · Transformaciones y Auras
          </p>
          <h1 className="font-display text-6xl md:text-7xl font-extrabold italic tracking-tight text-white leading-[0.95]">
            SPARKING! <span className="text-amber-400">NOVA</span>
          </h1>
          <p className="text-sm md:text-base text-slate-300 max-w-lg leading-relaxed">
            Desata ráfagas de Ki, cadenas Rush, teletransportaciones Vanish y transformaciones explosivas en arenas 3D estilo anime, o diseña tus propios guerreros ilimitados en Z Warriors.
          </p>
        </div>

        {/* Menu Buttons */}
        <div className="space-y-3 max-w-md">
          <button
            onClick={() => {
              soundEngine.playMenuClick(780);
              onStartVersus();
            }}
            className="w-full group flex items-center justify-between px-6 py-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold transition-transform active:scale-[0.99] clip-slant-right cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <Swords className="w-5 h-5" />
              <div className="text-left">
                <div className="font-display text-2xl tracking-wide leading-none">
                  COMBATE VERSUS 3D
                </div>
                <div className="text-xs font-semibold text-slate-900/80 mt-0.5">
                  Elige luchadores, escenario y dificultad
                </div>
              </div>
            </div>
            <Play className="w-5 h-5 fill-current" />
          </button>

          <button
            onClick={() => {
              soundEngine.playMenuClick(720);
              onOpenZWarriors();
            }}
            className="w-full flex items-center justify-between px-6 py-4 bg-slate-900/95 hover:bg-slate-800 border border-cyan-500/60 text-white transition-colors clip-slant-right cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <UserPlus className="w-5 h-5 text-cyan-400" />
              <div className="text-left">
                <div className="font-display text-2xl font-bold tracking-wide leading-none text-cyan-300">
                  Z WARRIORS
                </div>
                <div className="text-xs text-slate-300 mt-0.5">
                  Creador 3D y transformaciones ilimitadas · {customCount} guardados
                </div>
              </div>
            </div>
            <Sparkles className="w-4 h-4 text-cyan-400" />
          </button>

          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              onClick={() => {
                soundEngine.playMenuClick(740);
                onQuickFight();
              }}
              className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-sm font-semibold text-amber-300 cursor-pointer whitespace-nowrap"
            >
              <Flame className="w-4 h-4" />
              <span>Combate Rápido</span>
            </button>

            <button
              onClick={() => {
                soundEngine.playMenuClick(640);
                onOpenControls();
              }}
              className="flex items-center justify-center gap-2 px-4 py-3 bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-sm font-semibold text-slate-200 cursor-pointer whitespace-nowrap"
            >
              <BookOpen className="w-4 h-4 text-slate-400" />
              <span>Guía de Combate</span>
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
