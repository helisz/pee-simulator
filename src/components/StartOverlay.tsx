import { Play, Shuffle, Trophy, Thermometer, Wind, Sparkles, Coins } from 'lucide-react';
import type { EnvSnapshot } from '../types/game';
import { PLANETS, TRAIT_META } from '../game/constants';
import { PaperPins } from './PaperPins';

interface StartOverlayProps {
  levelId: number;
  seed: string;
  env: EnvSnapshot;
  bestScore: number;
  walletPoints: number;
  onStart: () => void;
  onRandomize: () => void;
  onOpenLeaderboard: () => void;
}

export function StartOverlay({
  levelId,
  seed,
  env,
  bestScore,
  walletPoints,
  onStart,
  onRandomize,
  onOpenLeaderboard,
}: StartOverlayProps) {
  const planet = PLANETS[env.planet];
  const isOldLegend = env.age >= 75 && env.traits.includes('MORNING_WOOD');

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#E4F1EC]/55 p-3 backdrop-blur-[2px] sm:p-4">
      <div className="paper-sheet modal-sheet-fit modal-landscape-grid flex w-full max-w-md flex-col items-center gap-4 p-5 text-center sm:gap-5 sm:p-7">
        <PaperPins size="md" color="#FFD43B" />

        {/* Left column on mobile landscape: title */}
        <div className="flex flex-col items-center gap-1.5">
          <div className="inline-flex items-center gap-1.5 border-2 border-[#2B3A42] bg-[#FFD43B] px-2.5 py-0.5 text-[11px] font-black tracking-wide">
            <Sparkles className="h-3.5 w-3.5" />
            2.5D 物理抛物线挑战
          </div>
          <h1
            className="modal-landscape-compact-hero text-4xl font-black tracking-tight text-[#2B3A42] sm:text-5xl"
            style={{ textShadow: '3px 3px 0 #FFD43B' }}
          >
            黄金抛物线
          </h1>
          <div className="mt-0.5 inline-flex items-center gap-1.5 border-2 border-[#2B3A42] bg-[#FFF9DB] px-2.5 py-0.5 text-xs font-black text-[#2B3A42] shadow-[2px_2px_0_rgba(43,58,66,0.2)]">
            <Coins className="h-3.5 w-3.5 text-[#E67700]" />
            黄金积分：<span className="tabular-nums text-[#D9480F]">{walletPoints}</span>
          </div>
        </div>

        {/* Right column on mobile landscape: env card + actions */}
        <div className="flex w-full flex-col gap-3">
          <div className="modal-landscape-tight flex w-full flex-col gap-1.5 border-2 border-[#2B3A42] bg-[#F4F1E6] p-3 text-left">
            <div className="flex items-center justify-between text-xs font-black sm:text-sm">
              <span className="flex items-center gap-2">
                <span
                  className="inline-block h-3 w-3 border border-[#2B3A42]"
                  style={{ backgroundColor: planet.skyCss }}
                />
                {planet.name} ({planet.gravityG.toFixed(2)}g)
              </span>
              <span className="border border-[#2B3A42]/40 bg-[#FFFDF7] px-1.5 py-0.5 text-[10px] font-bold text-[#435763]">
                L{levelId} · {seed}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-bold text-[#435763]">
              <span className="inline-flex items-center gap-1">
                <Thermometer className="h-3.5 w-3.5" />
                {env.temperature}°C
              </span>
              <span className="inline-flex items-center gap-1">
                <Wind className="h-3.5 w-3.5" />
                {env.windSpeed >= 0 ? '→' : '←'} {Math.abs(env.windSpeed)}m/s
              </span>
              <span>{env.age}岁</span>
            </div>

            <div className="flex flex-wrap gap-1 pt-0.5">
              {isOldLegend ? (
                <span className="border border-[#2B3A42] bg-[#FFE800] px-2 py-0.5 text-[10px] font-black">
                  隐藏: 老骥伏枥
                </span>
              ) : env.traits.length > 0 ? (
                env.traits.map((t) => (
                  <span
                    key={t}
                    className="border border-[#2B3A42]/50 bg-[#FFFDF7] px-1.5 py-0.5 text-[10px] font-bold"
                    style={{ color: TRAIT_META[t].color }}
                  >
                    {TRAIT_META[t].label}
                  </span>
                ))
              ) : (
                <span className="border border-[#2B3A42]/40 bg-[#FFFDF7] px-2 py-0.5 text-[10px] font-bold text-[#20c997]">
                  常规环境 · 轻松热身
                </span>
              )}
            </div>
          </div>

          <div className="flex w-full flex-col gap-2">
            <button
              id="btn-start-game"
              type="button"
              onClick={onStart}
              className="btn-primary flex w-full items-center justify-center gap-2 py-2.5 text-base font-black sm:py-3.5"
            >
              <Play className="h-5 w-5 fill-current" />
              开始挑战
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                id="btn-randomize-env"
                type="button"
                onClick={onRandomize}
                className="btn-secondary flex items-center justify-center gap-1 py-2 text-xs font-black sm:text-sm"
              >
                <Shuffle className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                换个星球
              </button>
              <button
                id="btn-open-records"
                type="button"
                onClick={onOpenLeaderboard}
                className="btn-secondary flex items-center justify-center gap-1 py-2 text-xs font-black sm:text-sm"
              >
                <Trophy className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                榜单 {bestScore > 0 ? `(${bestScore})` : ''}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
