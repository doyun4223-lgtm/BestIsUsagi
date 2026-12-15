/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import { CharacterGalleryModal } from './components/CharacterGalleryModal';
import { DialogueBox } from './components/DialogueBox';
import { EndScreen } from './components/EndScreen';
import { GameHUD } from './components/GameHUD';
import { TitleScreen } from './components/TitleScreen';
import { GameEngine } from './engine/GameEngine';
import { CHESTS } from './engine/terrain';
import { DialogueChoice, DialogueState, FloatingCry, HudState } from './types/game';

const INITIAL_HUD: HudState = {
  phase: 'title',
  hp: 100,
  maxHp: 100,
  hunger: 100,
  maxHunger: 100,
  stamina: 100,
  dayCount: 1,
  timeOfDay: 0.18,
  isNight: false,
  clockLabel: '낮 10:20',
  weapon: 'stick',
  stickLevel: 1,
  materials: 0,
  hasSword: false,
  inSafeHut: false,
  questStage: 'tutorial_hachiware',
  rescuedChiikawa: false,
  rescuedShisa: false,
  metRakko: false,
  preparedSupplies: false,
  chestsOpened: 0,
  totalChests: CHESTS.length,
  monstersDefeated: 0,
  bossHp: 750,
  bossMaxHp: 750,
  bossActive: false,
  bossPhase: 1,
  bossInvulnerable: false,
  bossTailTelegraph: false,
  pointerLocked: false,
  muted: false,
  interactPrompt: null,
  compassMarkers: [],
  objectiveTitle: '모험 준비',
  objectiveDetail: '하치와레와 대화하세요.',
  damageFlash: 0,
  healFlash: 0,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [hud, setHud] = useState<HudState>(INITIAL_HUD);
  const [dialogue, setDialogue] = useState<DialogueState | null>(null);
  const [cries, setCries] = useState<FloatingCry[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [engineError, setEngineError] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let engine: GameEngine | null = null;
    try {
      engine = new GameEngine(container, {
        onHudUpdate: (nextHud) => setHud(nextHud),
        onDialogueChange: (nextDlg) => setDialogue(nextDlg),
        onFloatingCry: (cry) => {
          setCries((prev) => [...prev.slice(-6), cry]);
          window.setTimeout(() => {
            setCries((prev) => prev.filter((item) => item.id !== cry.id));
          }, 950);
        },
        onToast: (message) => {
          setToast(message);
          if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
          toastTimerRef.current = window.setTimeout(() => setToast(null), 3600);
        },
      });
      engineRef.current = engine;
    } catch (err) {
      console.error('GameEngine init failed:', err);
      setEngineError('3D 그래픽(WebGL)을 초기화하지 못했습니다. 브라우저의 하드웨어 가속을 확인해 주세요.');
    }

    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      engine?.dispose();
      engineRef.current = null;
    };
  }, []);

  const handleStart = () => {
    setGalleryOpen(false);
    engineRef.current?.startNewGame();
  };

  const handleDialogueChoice = (choice: DialogueChoice) => {
    engineRef.current?.handleDialogueChoice(choice);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#121611]">
      {/* Isolated WebGL Viewport Container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* Title Screen */}
      {hud.phase === 'title' && (
        <TitleScreen onStart={handleStart} onOpenGallery={() => setGalleryOpen(true)} />
      )}

      {engineError && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 rounded-xl bg-[#2b1518] border border-[#ff6b82]/50 px-4 py-2.5 text-xs sm:text-sm text-[#ffd6de] shadow-xl">
          {engineError}
        </div>
      )}

      {/* Active Gameplay HUD */}
      {(hud.phase === 'playing' || hud.phase === 'paused') && (
        <GameHUD
          hud={hud}
          cries={cries}
          toast={toast}
          hasDialogue={Boolean(dialogue)}
          onSelectWeapon={(w) => engineRef.current?.selectWeapon(w)}
          onUpgradeStick={() => engineRef.current?.upgradeStick()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onResume={() => engineRef.current?.resumeGame()}
          onRestart={handleStart}
          onLockPointer={() => engineRef.current?.requestLock()}
          onOpenGallery={() => setGalleryOpen(true)}
        />
      )}

      {/* Story & Tutorial Dialogue Box */}
      {dialogue && hud.phase === 'playing' && (
        <DialogueBox dialogue={dialogue} onChoice={handleDialogueChoice} />
      )}

      {/* Victory / Defeat Overlay */}
      {(hud.phase === 'victory' || hud.phase === 'gameover') && (
        <EndScreen hud={hud} onRestart={handleStart} />
      )}

      {/* Character & Expression Sheet Gallery Modal */}
      {galleryOpen && <CharacterGalleryModal onClose={() => setGalleryOpen(false)} />}
    </div>
  );
}
