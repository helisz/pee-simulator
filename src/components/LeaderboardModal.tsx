import { X, Trash2, Play } from 'lucide-react';
import type { LevelRecord } from '../types/game';
import { GAME_OVER_META, PLANETS } from '../game/constants';
import { PaperPins } from './PaperPins';

interface LeaderboardModalProps {
  records: LevelRecord[];
  onClose: () => void;
  onReplaySeed: (levelId: number, seed: string) => void;
  onClear: () => void;
}

export function LeaderboardModal({
  records,
  onClose,
  onReplaySeed,
  onClear,
}: LeaderboardModalProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#2B3A42]/50 p-4 backdrop-blur-[2px]">
      <div className="paper-sheet flex max-h-[82vh] w-full max-w-lg flex-col gap-3 p-5">
        <PaperPins size="md" color="#94a3b8" />

        <div className="flex items-center justify-between border-b-2 border-[#2B3A42] pb-2.5">
          <h2 className="text-lg font-black text-[#2B3A42]">本地历史快照榜单</h2>
          <div className="flex items-center gap-2">
            {records.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                className="inline-flex items-center gap-1 border-2 border-[#2B3A42] bg-[#FFFDF7] px-2 py-1 text-xs font-bold text-[#FF5E3A] hover:bg-[#FFF5F5]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                清空
              </button>
            )}
            <button
              id="btn-close-leaderboard"
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center border-2 border-[#2B3A42] bg-[#FFFDF7] hover:bg-[#F4F1E6]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto pr-1">
          {records.length === 0 ? (
            <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-sm font-bold text-[#64748B]">
              <span>还没有挑战记录</span>
              <span className="text-xs font-semibold">完成一局后会自动保存环境快照与种子</span>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {records.map((rec, idx) => {
                const planet = PLANETS[rec.envSnapshot.planet];
                const outcomeLabel =
                  rec.outcome === 'cleared'
                    ? '清空通关'
                    : GAME_OVER_META[rec.outcome]?.title ?? rec.outcome;
                return (
                  <div
                    key={`${rec.seed}-${rec.achievedAt}-${idx}`}
                    className="flex items-center justify-between gap-2 border-2 border-[#2B3A42] bg-[#F4F1E6] px-3 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center border-2 border-[#2B3A42] bg-[#FFD43B] text-xs font-black">
                        {idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-sm font-black">
                          <span className="tabular-nums">{rec.highScore} 分</span>
                          <span className="border border-[#2B3A42]/30 bg-[#FFFDF7] px-1.5 py-0.5 text-[10px] font-bold text-[#435763]">
                            {outcomeLabel}
                          </span>
                        </div>
                        <div className="truncate text-[11px] font-semibold text-[#435763]">
                          {planet.name} · {rec.envSnapshot.temperature}°C · {rec.envSnapshot.age}岁 · 命中 {rec.accuracy}% · 种子 {rec.seed}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onReplaySeed(rec.levelId, rec.seed)}
                      className="btn-secondary inline-flex shrink-0 items-center gap-1 px-2.5 py-1.5 text-xs font-black"
                    >
                      <Play className="h-3 w-3 fill-current" />
                      复刻
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
