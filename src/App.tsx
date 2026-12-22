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

export function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [showBriefing, setShowBriefing] = useState(false);

  const hud = useGameStore((s) => s.hud);
  const records = useGameStore((s) => s.records);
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
    });
    engineRef.current = engine;
    void engine.init(el);

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const bestScore = records.length > 0 ? records[0].highScore : 0;

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#E4F1EC]">
      {/* PixiJS v8 Fullscreen Canvas */}
      <div ref={containerRef} className="absolute inset-0 h-full w-full" />

      {/* Top HUD */}
      <HUD
        hud={hud}
        inputMode={inputMode}
        onToggleMute={() => engineRef.current?.toggleMute()}
        onOpenLeaderboard={() => setShowLeaderboard(true)}
        onOpenInputModal={() => setShowInputModal(true)}
      />

      {/* Bottom Dual Controls (hidden while briefing modal is open) */}
      {!showBriefing && (
        <Controls
          phase={hud.phase}
          inputMode={inputMode}
          pitchDeg={hud.playerPitchDeg}
          yawDeg={hud.playerYawDeg}
          isMorningWood={hud.isMorningWood}
          onBeginFiring={() => engineRef.current?.beginFiring()}
          onMoveChange={(mx, mz) => engineRef.current?.setVirtualMove(mx, mz)}
          onAimChange={(p, y, fromTouch) =>
            engineRef.current?.setAimPitchYaw(p, y, fromTouch)
          }
          onAimRelease={() => engineRef.current?.releaseTouchAim()}
        />
      )}

      {/* Title Screen */}
      {hud.phase === 'title' && (
        <StartOverlay
          levelId={hud.levelId}
          seed={hud.seed}
          env={hud.env}
          bestScore={bestScore}
          onStart={() => {
            engineRef.current?.startGame();
            setShowBriefing(true);
          }}
          onRandomize={() => {
            const next = generateLevel(hud.levelId);
            engineRef.current?.setLevelPreview(next);
          }}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
        />
      )}

      {/* Pre-level Negative Effects & Disease 3-Pick-1 Briefing Modal */}
      {hud.phase === 'aiming' && showBriefing && (
        <LevelBriefingModal
          levelId={hud.levelId}
          seed={hud.seed}
          env={hud.env}
          onSelectDisease={(id) => engineRef.current?.selectDisease(id)}
          onConfirm={() => setShowBriefing(false)}
        />
      )}

      {/* Result / Game Over Modal */}
      {(hud.phase === 'gameover' || hud.phase === 'cleared') && (
        <GameOverModal
          hud={hud}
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
