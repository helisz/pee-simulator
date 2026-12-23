import { useEffect, useRef, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { GameEngine } from './game/GameEngine';
import { preloadUiImages, UI_ASSET_URLS } from './game/assets';
import { generateLevel } from './game/random';
import { useGameStore } from './store/useGameStore';
import { ComicStampText, HUD } from './components/HUD';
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
  const [uiAssetsReady, setUiAssetsReady] = useState(false);
  const [gameProgress, setGameProgress] = useState({ loaded: 0, total: 23 });
  const [uiProgress, setUiProgress] = useState<{ loaded: number; total: number }>({
    loaded: 0,
    total: UI_ASSET_URLS.length,
  });
  const [bootTimedOut, setBootTimedOut] = useState(false);
  const [showBootLoader, setShowBootLoader] = useState(true);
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
    let active = true;
    void preloadUiImages((loaded, total) => {
      if (active) setUiProgress({ loaded, total });
    }).then(() => {
      if (active) setUiAssetsReady(true);
    });
    const fallbackTimer = window.setTimeout(() => {
      if (active) setBootTimedOut(true);
    }, 8000);
    return () => {
      active = false;
      window.clearTimeout(fallbackTimer);
    };
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const engine = new GameEngine({
      onHudUpdate: (snapshot) => useGameStore.getState().updateHud(snapshot),
      onRecordSave: (record) => useGameStore.getState().addRecord(record),
      onPointsEarned: (delta) => useGameStore.getState().addWalletPoints(delta),
      onAssetsProgress: (loaded, total) => setGameProgress({ loaded, total }),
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

  const allImagesReady = (assetsReady && uiAssetsReady) || bootTimedOut;
  const totalAssets = Math.max(1, gameProgress.total + uiProgress.total);
  const loadedAssets = Math.min(totalAssets, gameProgress.loaded + uiProgress.loaded);
  const bootPct = allImagesReady
    ? 100
    : Math.max(2, Math.min(99, Math.round((loadedAssets / totalAssets) * 100)));

  useEffect(() => {
    if (!allImagesReady || !showBootLoader) return;
    const t = window.setTimeout(() => setShowBootLoader(false), 260);
    return () => window.clearTimeout(t);
  }, [allImagesReady, showBootLoader]);

  // Automatically enter gameplay once preloaded assets are ready
  useEffect(() => {
    if (waitingToEnter && assetsReady) {
      setWaitingToEnter(false);
      setShowBriefing(false);
    }
  }, [waitingToEnter, assetsReady]);

  const isInActiveRound = hud.phase === 'aiming' || hud.phase === 'playing';
  const isPauseVisible = paused && isInActiveRound;

  // Lightweight 0.3s transition + click lockout on screen jumps to avoid accidental taps
  const viewKey = showGenderSelect
    ? 'gender'
    : hud.phase === 'title'
    ? 'title'
    : hud.phase === 'aiming' && showBriefing
    ? 'briefing'
    : hud.phase === 'gameover' || hud.phase === 'cleared'
    ? 'result'
    : 'gameplay';
  const [transitionLocked, setTransitionLocked] = useState(false);
  const [showResultModal, setShowResultModal] = useState(false);
  const prevViewKeyRef = useRef(viewKey);

  useEffect(() => {
    if (prevViewKeyRef.current !== viewKey) {
      prevViewKeyRef.current = viewKey;
      setTransitionLocked(true);
      const timer = window.setTimeout(() => setTransitionLocked(false), 300);
      return () => window.clearTimeout(timer);
    }
  }, [viewKey]);

  const isRoundEnded = hud.phase === 'gameover' || hud.phase === 'cleared';
  const [endStampText, setEndStampText] = useState('');
  useEffect(() => {
    if (!isRoundEnded) {
      setShowResultModal(false);
      return;
    }
    const clearPool = ['水到渠成', '一泻千里', '甘霖归位', '碧落归池', '行云流水'];
    const failPool = ['泽被苍生', '功亏一篑', '覆水难收', '满地烟波', '差之毫厘'];
    const pool = hud.phase === 'cleared' ? clearPool : failPool;
    setEndStampText(pool[Math.floor(Math.random() * pool.length)]);
    setShowResultModal(false);
    const timer = window.setTimeout(() => setShowResultModal(true), 900);
    return () => window.clearTimeout(timer);
  }, [isRoundEnded, hud.phase]);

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
      {transitionLocked && (
        <div
          key={viewKey}
          aria-hidden
          className="fixed inset-0 z-[70] bg-[#E4F1EC]/35 backdrop-blur-[1px]"
          style={{ animation: 'screenFadeIn 0.3s ease-out reverse both' }}
        />
      )}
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
          vibrationEnabled={hud.vibrationEnabled}
          onStart={() => setShowGenderSelect(true)}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
          onOpenInputModal={() => setShowInputModal(true)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onToggleMusic={() => engineRef.current?.toggleMusic()}
          onToggleVibration={() => engineRef.current?.toggleVibration()}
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
          vibrationEnabled={hud.vibrationEnabled}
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
          onToggleVibration={() => engineRef.current?.toggleVibration()}
          onReturnHome={() => {
            engineRef.current?.setPaused(false);
            setShowBriefing(false);
            setShowGenderSelect(false);
            engineRef.current?.returnToTitle();
          }}
        />
      )}

      {/* 0.9s Curtain Transition + Big Comic Stamp before Result / Game Over Modal */}
      {isRoundEnded && !showResultModal && (
        <div
          aria-hidden
          className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center bg-[#2B3A42]/50 px-4 backdrop-blur-[2px]"
          style={{ animation: 'screenFadeIn 0.9s ease-out both' }}
        >
          {endStampText && (
            <div key={endStampText} className="animate-dmc-pop">
              <ComicStampText
                text={endStampText}
                fill={hud.phase === 'cleared' ? '#FFE800' : '#FF5E3A'}
                fontSize={104}
                strokeWidth={20}
                shadowX={8}
                shadowY={8}
                letterSpacing={8}
                className="h-28 w-auto max-w-[92vw] sm:h-40"
              />
            </div>
          )}
        </div>
      )}

      {/* Result / Game Over Modal */}
      {isRoundEnded && showResultModal && (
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

      {/* Initial Fullscreen Preload Screen (fades out once all images load) */}
      {showBootLoader && (
        <div
          className={`fixed inset-0 z-[80] flex flex-col items-center justify-center bg-[#E4F1EC] p-6 transition-opacity duration-300 ${
            allImagesReady ? 'pointer-events-none opacity-0' : 'opacity-100'
          }`}
          style={{
            backgroundImage:
              'radial-gradient(rgba(43,58,66,0.08) 1px, transparent 1px)',
            backgroundSize: '20px 20px',
          }}
        >
          <div className="paper-sheet relative flex w-full max-w-xs flex-col items-center gap-4 px-7 py-8 text-center sm:max-w-sm">
            <PaperPins size="sm" color="#FFD43B" />
            <div className="flex flex-col items-center gap-1">
              <div className="text-3xl font-black tracking-tight text-[#2B3A42] sm:text-4xl">
                黄金抛物线
              </div>
              <div className="text-xs font-bold tracking-[0.22em] text-[#64748B] uppercase">
                Golden Arc
              </div>
            </div>

            <div className="flex w-full flex-col gap-1.5">
              <div className="relative h-5 w-full overflow-hidden rounded-full border-[2.5px] border-[#2B3A42] bg-[#FFFDF7] shadow-[2px_2px_0_rgba(43,58,66,0.2)]">
                <div
                  className="relative h-full rounded-full transition-[width] duration-150 ease-out"
                  style={{
                    width: `${bootPct}%`,
                    background:
                      'linear-gradient(90deg, #F59F00 0%, #FFD43B 65%, #FFE800 100%)',
                  }}
                >
                  <div className="pointer-events-none absolute inset-x-1 top-0.5 h-1.5 rounded-full bg-white/45" />
                </div>
              </div>
              <div className="flex items-center justify-between text-xs font-black text-[#435763] tabular-nums">
                <span className="inline-flex items-center gap-1.5">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#D97706]" />
                  载入中
                </span>
                <span>{bootPct}%</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
