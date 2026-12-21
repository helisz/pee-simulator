import { RotateCcw, ArrowRight, Trophy, AlertOctagon, CheckCircle2 } from 'lucide-react';
import type { HudSnapshot } from '../types/game';
import { IncidentMap } from './IncidentMap';

interface GameOverModalProps {
  hud: HudSnapshot;
  onRetry: () => void;
  onNext: () => void;
  onOpenLeaderboard: () => void;
}

export function GameOverModal({
  hud,
  onRetry,
  onNext,
  onOpenLeaderboard,
}: GameOverModalProps) {
  const isCleared = hud.phase === 'cleared';
  const info = hud.gameOver;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#2B3A42]/45 p-4 backdrop-blur-[3px]">
      <div className="hud-card flex w-full max-w-md flex-col gap-4 rounded-3xl p-5 sm:p-6">
        {/* Header */}
        <div className="flex flex-col items-center gap-1 text-center">
          <div
            className={`inline-flex items-center gap-1.5 rounded-full border-2 border-[#2B3A42] px-3 py-0.5 text-xs font-black ${
              isCleared ? 'bg-[#FFD43B] text-[#2B3A42]' : 'bg-[#FF5E3A] text-white'
            }`}
          >
            {isCleared ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                顺利清空 · 完美收工
              </>
            ) : (
              <>
                <AlertOctagon className="h-3.5 w-3.5" />
                GAME OVER · {info?.sfxLabel}
              </>
            )}
          </div>
          <h2 className="text-2xl font-black text-[#2B3A42] sm:text-3xl">
            {isCleared ? '黄金射手' : info?.title ?? '挑战失败'}
          </h2>
          <p className="text-xs font-semibold text-[#435763]">
            {isCleared
              ? `膀胱已排空，最终命中率 ${hud.accuracy}%，卫生间洁净度保留 ${hud.cleanliness}%。`
              : info?.subtitle}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-5 gap-1.5 text-center">
          <div className="rounded-xl border-2 border-[#2B3A42] bg-[#FFD43B]/35 py-2">
            <div className="text-base font-black italic text-[#2B3A42]">
              {hud.maxStyleRank === 'NONE' ? '-' : hud.maxStyleRank}
            </div>
            <div className="text-[10px] font-bold text-[#435763]">最高评级</div>
          </div>
          <div className="rounded-xl border-2 border-[#2B3A42] bg-[#F4FAF7] py-2">
            <div className="text-base font-black tabular-nums">{hud.score}</div>
            <div className="text-[10px] font-bold text-[#435763]">得分</div>
          </div>
          <div className="rounded-xl border-2 border-[#2B3A42] bg-[#F4FAF7] py-2">
            <div className="text-base font-black tabular-nums">{hud.accuracy}%</div>
            <div className="text-[10px] font-bold text-[#435763]">命中率</div>
          </div>
          <div className="rounded-xl border-2 border-[#2B3A42] bg-[#F4FAF7] py-2">
            <div className="text-base font-black tabular-nums">x{hud.maxCombo}</div>
            <div className="text-[10px] font-bold text-[#435763]">最高连击</div>
          </div>
          <div className="rounded-xl border-2 border-[#2B3A42] bg-[#F4FAF7] py-2">
            <div className="text-base font-black tabular-nums">{hud.cleanliness}%</div>
            <div className="text-[10px] font-bold text-[#435763]">洁净度</div>
          </div>
        </div>

        {/* Procedural Top-Down Incident Map */}
        <IncidentMap incident={hud.incident} />

        {/* Buttons (GDD L263: Retry Same Seed + Next Random Level) */}
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              id="btn-retry-level"
              type="button"
              onClick={onRetry}
              className="btn-secondary flex items-center justify-center gap-1.5 rounded-2xl py-3 text-sm font-black"
            >
              <RotateCcw className="h-4 w-4" />
              重挑战本关
            </button>
            <button
              id="btn-next-level"
              type="button"
              onClick={onNext}
              className="btn-primary flex items-center justify-center gap-1.5 rounded-2xl py-3 text-sm font-black"
            >
              直接下一关
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="flex items-center justify-center gap-1 rounded-xl py-1.5 text-xs font-bold text-[#435763] hover:text-[#2B3A42]"
          >
            <Trophy className="h-3.5 w-3.5" />
            查看历史快照榜单 (种子: {hud.seed})
          </button>
        </div>
      </div>
    </div>
  );
}
