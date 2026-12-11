import React from 'react';
import { ArrowLeft, Flame, Shield, Sparkles, Swords, Zap } from 'lucide-react';

interface ControlsGuideProps {
  onBack: () => void;
}

export const ControlsGuide: React.FC<ControlsGuideProps> = ({ onBack }) => {
  const sections = [
    {
      title: 'Movimiento y Vuelo 3D',
      icon: Zap,
      items: [
        ['W / A / S / D o Flechas', 'Desplazarse hacia, desde o rodear al rival fijado'],
        ['Espacio / E', 'Elevarse en el aire y volar'],
        ['Q / Shift', 'Descender hacia el suelo de la arena'],
        ['F', 'Dragon Dash: impulso supersónico hacia el oponente'],
      ],
    },
    {
      title: 'Combate Cuerpo a Cuerpo y Ki',
      icon: Swords,
      items: [
        ['J', 'Combo Rush: cadena de golpes, patadas y remate final'],
        ['K', 'Ráfaga de Ki: proyectiles rápidos con seguimiento'],
        ['C (Mantener)', 'Cargar Ki y desplegar aura puntiaguda'],
        ['R o C al 100%', 'Activar MODO SPARKING! (consume 1 Punto de Habilidad)'],
      ],
    },
    {
      title: 'Defensa, Contraataque y Vanish',
      icon: Shield,
      items: [
        ['L (Mantener)', 'Guardia firme que reduce el daño recibido'],
        ['L (Justo al impacto)', 'Sonic Sway: esquiva en cámara lenta y recupera Ki'],
        ['V', 'Z-Counter / Vanish: teletransporte detrás del rival y patada'],
      ],
    },
    {
      title: 'Transformaciones y Técnicas',
      icon: Sparkles,
      items: [
        ['T', 'Transformación: cambia pelo, aura y multiplica poder (1 Stock)'],
        ['1', 'Habilidad Especial 1 (Onda de Ki / Disco / Bombas)'],
        ['2', 'Habilidad Especial 2 (Ataque Rush de alta velocidad)'],
        ['3 (Modo Sparking!)', 'Ataque Definitivo (Ultimate) de daño masivo'],
      ],
    },
  ];

  return (
    <div className="w-screen h-screen bg-[#070b14] text-slate-100 flex flex-col overflow-hidden">
      <header className="h-14 px-6 border-b border-slate-800 bg-slate-950 flex items-center justify-between shrink-0">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-sm font-semibold text-slate-300 hover:text-amber-400 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Volver al Menú</span>
        </button>
        <h1 className="font-display text-2xl font-extrabold italic tracking-wider text-amber-400">
          SISTEMA DE COMBATE SPARKING
        </h1>
        <div className="w-20" />
      </header>

      <main className="flex-1 overflow-y-auto p-6 md:p-10 max-w-5xl w-full mx-auto space-y-6">
        <div className="bg-slate-900/80 border border-slate-800 p-5 flex items-start gap-4">
          <Flame className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-sm text-slate-300 leading-relaxed">
            Todos los combates incluyen botones táctiles en pantalla además del teclado. En la sección <strong className="text-cyan-300">Z Warriors</strong> puedes crear personajes con transformaciones ilimitadas, esculpir cada parte de su cuerpo y usarlos contra luchadores oficiales o personalizados.
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {sections.map((sec) => {
            const Icon = sec.icon;
            return (
              <div key={sec.title} className="bg-slate-900/70 border border-slate-800 p-5 space-y-3">
                <div className="flex items-center gap-2 font-display text-2xl font-bold text-white">
                  <Icon className="w-5 h-5 text-amber-400" />
                  <span>{sec.title}</span>
                </div>
                <div className="space-y-2.5 text-xs">
                  {sec.items.map(([key, desc]) => (
                    <div key={key} className="flex flex-col gap-0.5 border-t border-slate-800/80 pt-2">
                      <span className="font-mono-num font-bold text-cyan-300">{key}</span>
                      <span className="text-slate-300">{desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};
