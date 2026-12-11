import { useState } from 'react';
import { DEFAULT_ROSTER } from './data/roster';
import { STAGES } from './data/stages';
import { DifficultyLevel, FighterProfile, ScreenMode, StageDefinition } from './types/game';
import { getAllAvailableFighters, loadCustomWarriors } from './utils/storage';
import { MainMenu } from './components/MainMenu';
import { CharacterSelect } from './components/CharacterSelect';
import { StageSelect } from './components/StageSelect';
import { ZWarriorsStudio } from './components/ZWarriorsStudio';
import { BattleArena } from './components/BattleArena';
import { ControlsGuide } from './components/ControlsGuide';

export default function App() {
  const [screen, setScreen] = useState<ScreenMode>('main_menu');
  const [fighters, setFighters] = useState<FighterProfile[]>(() => getAllAvailableFighters());
  const [customCount, setCustomCount] = useState<number>(() => loadCustomWarriors().length);

  const [p1, setP1] = useState<FighterProfile>(() => DEFAULT_ROSTER[0]);
  const [cpu, setCpu] = useState<FighterProfile>(() => DEFAULT_ROSTER[1]);
  const [stage, setStage] = useState<StageDefinition>(() => STAGES[0]);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('guerrero');
  const [editWarriorId, setEditWarriorId] = useState<string | null>(null);

  const refreshRoster = () => {
    const all = getAllAvailableFighters();
    setFighters(all);
    setCustomCount(loadCustomWarriors().length);
    return all;
  };

  if (screen === 'main_menu') {
    return (
      <MainMenu
        showcaseFighter={DEFAULT_ROSTER[0]}
        customCount={customCount}
        onStartVersus={() => {
          refreshRoster();
          setScreen('char_select');
        }}
        onQuickFight={() => {
          const all = refreshRoster();
          setP1(all[0]);
          setCpu(all[1]);
          setStage(STAGES[Math.floor(Math.random() * STAGES.length)]);
          setScreen('battle');
        }}
        onOpenZWarriors={() => {
          setEditWarriorId(null);
          setScreen('z_warriors');
        }}
        onOpenControls={() => setScreen('controls_guide')}
      />
    );
  }

  if (screen === 'char_select') {
    return (
      <CharacterSelect
        fighters={fighters}
        initialP1={p1}
        initialCpu={cpu}
        difficulty={difficulty}
        onChangeDifficulty={setDifficulty}
        onBack={() => {
          refreshRoster();
          setScreen('main_menu');
        }}
        onConfirm={(chosenP1, chosenCpu) => {
          setP1(chosenP1);
          setCpu(chosenCpu);
          setScreen('stage_select');
        }}
        onEditWarrior={(w) => {
          setEditWarriorId(w.id);
          setScreen('z_warriors');
        }}
      />
    );
  }

  if (screen === 'stage_select') {
    return (
      <StageSelect
        p1={p1}
        cpu={cpu}
        initialStage={stage}
        onBack={() => setScreen('char_select')}
        onStartBattle={(chosenStage) => {
          setStage(chosenStage);
          setScreen('battle');
        }}
      />
    );
  }

  if (screen === 'z_warriors') {
    return (
      <ZWarriorsStudio
        initialEditId={editWarriorId}
        onBackToMenu={() => {
          refreshRoster();
          setScreen('main_menu');
        }}
        onFightWithWarrior={(warrior) => {
          const all = refreshRoster();
          setP1(warrior);
          setCpu(all.find((f) => f.id !== warrior.id) ?? DEFAULT_ROSTER[1]);
          setScreen('char_select');
        }}
      />
    );
  }

  if (screen === 'controls_guide') {
    return <ControlsGuide onBack={() => setScreen('main_menu')} />;
  }

  return (
    <BattleArena
      playerProfile={p1}
      cpuProfile={cpu}
      stage={stage}
      difficulty={difficulty}
      onExitToMenu={() => {
        refreshRoster();
        setScreen('main_menu');
      }}
      onExitToCharSelect={() => {
        refreshRoster();
        setScreen('char_select');
      }}
      onEditCustomWarrior={(customWarrior) => {
        setEditWarriorId(customWarrior.id);
        setScreen('z_warriors');
      }}
    />
  );
}
