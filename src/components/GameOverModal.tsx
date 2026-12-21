import { RotateCcw, ArrowRight, Trophy, AlertOctagon, CheckCircle2 } from 'lucide-react';
import type { HudSnapshot } from '../types/game';
import { IncidentMap } from './IncidentMap';
import { PaperPins } from './PaperPins';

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
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#2B3A42]/50 p-3 backdrop-blur-[2px] sm:p-4">
      <div className="paper-sheet flex w-full max-w-lg flex-col gap-3.5 p-5 sm:gap-4 sm:p-6">
        <PaperPins size="md" color={isCleared ? '#FFD43B' : '#FF5E3A'} />

        {/* Dramatic Poster Header Band emphasizing large top title */}
        <div
          className={`flex flex-col items-center gap-1 border-2 border-[#2B3A42] px-4 py-3 text-center sm:py-4 ${
            isCleared ? 'bg-[#FFD43B]' : 'bg-[#FF5E3A]'
          }`}
        >
          <div
            className={`inline-flex items-center gap-1.5 border border-[#2B3A42] px-2.5 py-0.5 text-[11px] font-black tracking-widest uppercase ${
              isCleared ? 'bg-[#FFFDF7] text-[#2B3A42]' : 'bg-[#2B3A42] text-[#FFE800]'
            }`}
          >
            {isCleared ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                MISSION CLEAR
              </>
            ) : (
              <>
                <AlertOctagon className="h-3.5 w-3.5" />
                GAME OVER · {info?.sfxLabel}
              </>
            )}
          </div>

          <h2
            className="animate-title-stamp text-4xl font-black tracking-tight sm:text-5xl"
            style={{
              color: isCleared ? '#2B3A42' : '#FFFDF7',
              textShadow: isCleared
                ? '3px 3px 0 rgba(255,253,247,0.85)'
                : '3px 3px 0 #2B3A42',
            }}
          >
            {isCleared ? '黄金射手' : info?.title ?? '挑战失败'}
          </h2>

          <p
            className={`max-w-sm text-xs font-bold leading-snug sm:text-[13px] ${
              isCleared ? 'text-[#2B3A42]' : 'text-[#FFFDF7]'
            }`}
          >
            {isCleared
              ? `膀胱已排空 · 最终命中率 ${hud.accuracy}% · 洁净度保留 ${hud.cleanliness}%`
              : info?.subtitle}
          </p>
        </div>

        {/* Crisp Paper Stats Strip */}
        <div className="grid grid-cols-5 gap-1.5 text-center">
          <div className="border-2 border-[#2B3A42] bg-[#FFD43B]/45 py-2">
            <div className="text-lg font-black italic leading-none text-[#2B3A42]">
              {hud.maxStyleRank === 'NONE' ? '-' : hud.maxStyleRank}
            </div>
            <div className="mt-1 text-[10px] font-bold text-[#435763]">最高评级</div>
          </div>
          <div className="border-2 border-[#2B3A42] bg-[#F4F1E6] py-2">
            <div className="text-base font-black leading-none tabular-nums">
              {hud.score}
            </div>
            <div className="mt-1 text-[10px] font-bold text-[#435763]">得分</div>
          </div>
          <div className="border-2 border-[#2B3A42] bg-[#F4F1E6] py-2">
            <div className="text-base font-black leading-none tabular-nums">
              {hud.accuracy}%
            </div>
            <div className="mt-1 text-[10px] font-bold text-[#435763]">命中率</div>
          </div>
          <div className="border-2 border-[#2B3A42] bg-[#F4F1E6] py-2">
            <div className="text-base font-black leading-none tabular-nums">
              x{hud.maxCombo}
            </div>
            <div className="mt-1 text-[10px] font-bold text-[#435763]">最高连击</div>
          </div>
          <div className="border-2 border-[#2B3A42] bg-[#F4F1E6] py-2">
            <div className="text-base font-black leading-none tabular-nums">
              {hud.cleanliness}%
            </div>
            <div className="mt-1 text-[10px] font-bold text-[#435763]">洁净度</div>
          </div>
        </div>

        {/* Procedural Top-Down Incident Map */}
        <div className="border-2 border-[#2B3A42] bg-[#F4F1E6]/70 p-2">
          <IncidentMap incident={hud.incident} />
        </div>

        {/* Actions */}
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              id="btn-retry-level"
              type="button"
              onClick={onRetry}
              className="btn-secondary flex items-center justify-center gap-1.5 py-2.5 text-sm font-black"
            >
              <RotateCcw className="h-4 w-4" />
              重挑战本关
            </button>
            <button
              id="btn-next-level"
              type="button"
              onClick={onNext}
              className="btn-primary flex items-center justify-center gap-1.5 py-2.5 text-sm font-black"
            >
              直接下一关
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="flex items-center justify-center gap-1 py-1 text-xs font-bold text-[#435763] underline-offset-2 hover:text-[#2B3A42] hover:underline"
          >
            <Trophy className="h-3.5 w-3.5" />
            查看历史快照榜单（种子：{hud.seed}）
          </button>
        </div>
      </div>
    </div>
  );
}
