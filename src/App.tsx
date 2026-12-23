import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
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
import { PauseModal } from './components/PauseModal';
import { PaperPins } from './components/PaperPins';

export function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [showGenderSelect, setShowGenderSelect] = useState(false);
  const [showBriefing, setShowBriefing] = useState(false);
  const [paused, setPaused] = useState(false);
  const [assetsReady, setAssetsReady] = useState(false);
  const [waitingToEnter, setWaitingToEnter] = useState(false);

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
      onAssetsReady: () => setAssetsReady(true),
      onPauseChange: (isPaused) => setPaused(isPaused),
    });
    engineRef.current = engine;
    void engine.init(el);

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  // Automatically enter gameplay once preloaded assets are ready
  useEffect(() => {
    if (waitingToEnter && assetsReady) {
      setWaitingToEnter(false);
      setShowBriefing(false);
    }
  }, [waitingToEnter, assetsReady]);

  const isInActiveRound = hud.phase === 'aiming' || hud.phase === 'playing';
  const isPauseVisible = paused && isInActiveRound;
  const isPrepFuseActive =
    hud.phase === 'aiming' &&
    !showBriefing &&
    !showGenderSelect &&
    !waitingToEnter &&
    !isPauseVisible &&
    !showLeaderboard &&
    !showInputModal;

  useEffect(() => {
    engineRef.current?.setPrepFuseActive(isPrepFuseActive);
  }, [isPrepFuseActive]);

  const handleConfirmBriefing = () => {
    if (assetsReady || engineRef.current?.isAssetsReady()) {
      setAssetsReady(true);
      setShowBriefing(false);
    } else {
      setWaitingToEnter(true);
    }
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#E4F1EC]">
      {/* PixiJS v8 Fullscreen Canvas */}
      <div ref={containerRef} className="absolute inset-0 h-full w-full" />

      {/* Top HUD (hidden on Home / Gender / Briefing / Loading screens) */}
      {hud.phase !== 'title' && !showBriefing && !showGenderSelect && !waitingToEnter && (
        <HUD
          hud={hud}
          onOpenPause={() => engineRef.current?.setPaused(true)}
        />
      )}

      {/* Bottom Dual Controls (hidden while briefing, gender, loading, or pause modal is open) */}
      {!showBriefing && !showGenderSelect && !waitingToEnter && !isPauseVisible && (
        <Controls
          phase={hud.phase}
          inputMode={inputMode}
          pitchDeg={hud.playerPitchDeg}
          yawDeg={hud.playerYawDeg}
          isMorningWood={hud.isMorningWood}
          fireCountdown={hud.fireCountdown}
          squeezeCooldownRatio={hud.squeezeCooldownRatio}
          squeezeActive={hud.squeezeActive}
          onBeginFiring={() => engineRef.current?.beginFiring()}
          onSqueeze={() => engineRef.current?.triggerSqueeze()}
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
          musicMuted={hud.musicMuted}
          onStart={() => setShowGenderSelect(true)}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onOpenInputModal={() => setShowInputModal(true)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onToggleMusic={() => engineRef.current?.toggleMusic()}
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
      {hud.phase === 'aiming' && showBriefing && !waitingToEnter && (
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
          onConfirm={handleConfirmBriefing}
        />
      )}

      {/* Asset Readiness Gate Loading Overlay */}
      {waitingToEnter && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B3A42]/50 p-4 backdrop-blur-[2px]">
          <div className="paper-sheet relative flex flex-col items-center gap-3 px-8 py-6">
            <PaperPins size="sm" color="#FFD43B" />
            <Loader2 className="h-8 w-8 animate-spin text-[#2B3A42]" />
            <div className="text-base font-black text-[#2B3A42]">场景素材加载中...</div>
            <div className="text-xs font-bold text-[#64748B]">即将进入黄金战场</div>
          </div>
        </div>
      )}

      {/* Centered Pause Modal (opened via top-right Pause button or desktop ESC) */}
      {isPauseVisible && (
        <PauseModal
          walletPoints={walletPoints}
          inputMode={inputMode}
          muted={hud.muted}
          musicMuted={hud.musicMuted}
          levelId={hud.levelId}
          onResume={() => engineRef.current?.setPaused(false)}
          onRestart={() => {
            engineRef.current?.setPaused(false);
            engineRef.current?.retrySameLevel();
          }}
          onOpenInputModal={() => setShowInputModal(true)}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onToggleMusic={() => engineRef.current?.toggleMusic()}
          onReturnHome={() => {
            engineRef.current?.setPaused(false);
            setShowBriefing(false);
            setShowGenderSelect(false);
            engineRef.current?.returnToTitle();
          }}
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
            engineRef.current?.setPaused(false);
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
