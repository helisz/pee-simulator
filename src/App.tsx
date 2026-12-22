import { useEffect, useRef, useState } from 'react';
import { GameEngine } from './game/GameEngine';
import { generateLevel } from './game/random';
import { useGameStore } from './store/useGameStore';
import { HUD } from './components/HUD';
import { Controls } from './components/Controls';
import { StartOverlay } from './components/StartOverlay';
import { GameOverModal } from './components/GameOverModal';
import { LeaderboardModal } from './components/LeaderboardModal';
import { InputModeModal } from './components/InputModeModal';
import { LevelBriefingModal } from './components/LevelBriefingModal';
import { GenderSelectModal } from './components/GenderSelectModal';

export function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [showGenderSelect, setShowGenderSelect] = useState(false);
  const [showBriefing, setShowBriefing] = useState(false);

  const hud = useGameStore((s) => s.hud);
  const records = useGameStore((s) => s.records);
  const walletPoints = useGameStore((s) => s.walletPoints);
  const showLeaderboard = useGameStore((s) => s.showLeaderboard);
  const inputMode = useGameStore((s) => s.inputMode);
  const showInputModal = useGameStore((s) => s.showInputModal);
  const clearAllRecords = useGameStore((s) => s.clearAllRecords);
  const setShowLeaderboard = useGameStore((s) => s.setShowLeaderboard);
  const setInputMode = useGameStore((s) => s.setInputMode);
  const setShowInputModal = useGameStore((s) => s.setShowInputModal);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const engine = new GameEngine({
      onHudUpdate: (snapshot) => useGameStore.getState().updateHud(snapshot),
      onRecordSave: (record) => useGameStore.getState().addRecord(record),
      onPointsEarned: (delta) => useGameStore.getState().addWalletPoints(delta),
    });
    engineRef.current = engine;
    void engine.init(el);

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const bestScore = records.length > 0 ? records[0].highScore : 0;
  void bestScore;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#E4F1EC]">
      {/* PixiJS v8 Fullscreen Canvas */}
      <div ref={containerRef} className="absolute inset-0 h-full w-full" />

      {/* Top HUD (hidden on Home / Gender / Briefing screens) */}
      {hud.phase !== 'title' && !showBriefing && !showGenderSelect && (
        <HUD
          hud={hud}
          walletPoints={walletPoints}
          inputMode={inputMode}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onOpenInputModal={() => setShowInputModal(true)}
        />
      )}

      {/* Bottom Dual Controls (hidden while briefing or gender modal is open) */}
      {!showBriefing && !showGenderSelect && (
        <Controls
          phase={hud.phase}
          inputMode={inputMode}
          pitchDeg={hud.playerPitchDeg}
          yawDeg={hud.playerYawDeg}
          isMorningWood={hud.isMorningWood}
          fireCountdown={hud.fireCountdown}
          onBeginFiring={() => engineRef.current?.beginFiring()}
          onMoveChange={(mx, mz) => engineRef.current?.setVirtualMove(mx, mz)}
          onAimChange={(p, y, fromTouch) =>
            engineRef.current?.setAimPitchYaw(p, y, fromTouch)
          }
          onAimRelease={() => engineRef.current?.releaseTouchAim()}
        />
      )}

      {/* Home Screen */}
      {hud.phase === 'title' && !showGenderSelect && (
        <StartOverlay
          walletPoints={walletPoints}
          inputMode={inputMode}
          muted={hud.muted}
          onStart={() => setShowGenderSelect(true)}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onOpenInputModal={() => setShowInputModal(true)}
          onToggleMute={() => engineRef.current?.toggleMute()}
        />
      )}

      {/* Gender Selection Modal (Left: Male, Right: Female Coming Soon) */}
      {showGenderSelect && (
        <GenderSelectModal
          onBack={() => setShowGenderSelect(false)}
          onSelectMale={() => {
            setShowGenderSelect(false);
            engineRef.current?.startGame();
            setShowBriefing(true);
          }}
        />
      )}

      {/* Unified Challenge / Level Briefing Page */}
      {hud.phase === 'aiming' && showBriefing && (
        <LevelBriefingModal
          levelId={hud.levelId}
          seed={hud.seed}
          env={hud.env}
          onSelectDisease={(id) => engineRef.current?.selectDisease(id)}
          onRandomize={
            hud.levelId === 1
              ? () => {
                  const next = generateLevel(1);
                  engineRef.current?.startGame(next);
                }
              : undefined
          }
          onBack={() => {
            setShowBriefing(false);
            if (hud.levelId === 1) {
              engineRef.current?.returnToTitle();
              setShowGenderSelect(true);
            } else {
              engineRef.current?.returnToTitle();
            }
          }}
          onConfirm={() => setShowBriefing(false)}
        />
      )}

      {/* Result / Game Over Modal */}
      {(hud.phase === 'gameover' || hud.phase === 'cleared') && (
        <GameOverModal
          hud={hud}
          walletPoints={walletPoints}
          onRetry={() => {
            setShowBriefing(false);
            engineRef.current?.retrySameLevel();
          }}
          onNext={() => {
            engineRef.current?.nextRandomLevel();
            setShowBriefing(true);
          }}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
        />
      )}

      {/* Local Leaderboard Modal */}
      {showLeaderboard && (
        <LeaderboardModal
          records={records}
          onClose={() => setShowLeaderboard(false)}
          onReplaySeed={(levelId, seed) => {
            setShowLeaderboard(false);
            engineRef.current?.replaySeed(levelId, seed);
            setShowBriefing(true);
          }}
          onClear={clearAllRecords}
        />
      )}

      {/* Initial Input Device Guide & Switch Modal */}
      {showInputModal && (
        <InputModeModal
          inputMode={inputMode}
          onSwitchMode={setInputMode}
          onClose={() => setShowInputModal(false)}
        />
      )}
    </div>
  );
}

export default App;
