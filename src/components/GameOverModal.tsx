import {
  RotateCcw,
  ArrowRight,
  Trophy,
  AlertOctagon,
  CheckCircle2,
  Stethoscope,
  Coins,
} from 'lucide-react';
import type { HudSnapshot } from '../types/game';
import { DISEASE_CATALOG } from '../game/diseases';
import { IncidentMap } from './IncidentMap';
import { PaperPins } from './PaperPins';

interface GameOverModalProps {
  hud: HudSnapshot;
  walletPoints: number;
  onRetry: () => void;
  onNext: () => void;
  onOpenLeaderboard: () => void;
}

const FAIL_TAUNTS: Record<string, string[]> = {
  SLIP_AND_FALL: [
    '这波花式滑冰我给满分，马桶给零分。',
    '连自己的地盘都站不稳，建议坐着尿。',
  ],
  FLOOD_ALERT: [
    '这准头，人体描边大师本师了。',
    '保洁阿姨看了连夜提桶跑路。',
    '马桶就在那儿没动过，你到底在瞄哪？',
  ],
  CEILING_BREACH: [
    '天花板惹你了？这是防空演练吗？',
    '电工师傅：这辈子没见过这么离谱的短路。',
  ],
  ORBIT_ESCAPE: [
    '好家伙，物理老师看了都得沉默。',
  ],
  DEFAULT: [
    'F 级选手，建议重修小学物理和抛物线。',
    '就这？马桶都快睡着了。',
  ],
};

const CLEAR_TITLES_BY_RANK: Record<string, string> = {
  SSS: '绝世传说',
  SS: '神乎其技',
  S: '黄金射手',
  A: '弧线大师',
  B: '稳扎稳打',
  C: '勉强及格',
};

export function GameOverModal({
  hud,
  walletPoints,
  onRetry,
  onNext,
  onOpenLeaderboard,
}: GameOverModalProps) {
  const isCleared = hud.phase === 'cleared';
  const info = hud.gameOver;
  const displayRank = isCleared
    ? hud.maxStyleRank === 'NONE'
      ? '-'
      : hud.maxStyleRank
    : 'F';
  const clearHeroTitle = CLEAR_TITLES_BY_RANK[displayRank] ?? '黄金射手';
  const tauntPool =
    FAIL_TAUNTS[info?.reason ?? 'DEFAULT'] ?? FAIL_TAUNTS.DEFAULT;
  const taunt = tauntPool[(hud.score + hud.hitsMiss) % tauntPool.length];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#2B3A42]/50 p-2.5 backdrop-blur-[2px] sm:p-4">
      <div className="paper-sheet modal-sheet-fit modal-landscape-grid flex w-full max-w-lg flex-col gap-3 p-4 sm:gap-4 sm:p-6">
        <PaperPins size="md" color={isCleared ? '#FFD43B' : '#FF5E3A'} />

        {/* Left column on mobile landscape: Poster header + stats + actions */}
        <div className="flex flex-col gap-2.5 sm:gap-3.5">
          <div
            className={`modal-landscape-tight flex flex-col items-center gap-1 border-2 border-[#2B3A42] px-3 py-2.5 text-center sm:px-4 sm:py-4 ${
              isCleared ? 'bg-[#FFD43B]' : 'bg-[#FF5E3A]'
            }`}
          >
            <div
              className={`inline-flex items-center gap-1 border border-[#2B3A42] px-2 py-0.5 text-[10px] font-black tracking-widest uppercase ${
                isCleared ? 'bg-[#FFFDF7] text-[#2B3A42]' : 'bg-[#2B3A42] text-[#FFE800]'
              }`}
            >
              {isCleared ? (
                <>
                  <CheckCircle2 className="h-3 w-3" />
                  MISSION CLEAR
                </>
              ) : (
                <>
                  <AlertOctagon className="h-3 w-3" />
                  GAME OVER · {info?.sfxLabel}
                </>
              )}
            </div>

            <h2
              className="animate-title-stamp modal-landscape-compact-hero text-4xl font-black tracking-tight sm:text-5xl"
              style={{
                color: isCleared ? '#2B3A42' : '#FFFDF7',
                textShadow: isCleared
                  ? '3px 3px 0 rgba(255,253,247,0.85)'
                  : '3px 3px 0 #2B3A42',
              }}
            >
              {isCleared ? clearHeroTitle : info?.title ?? '挑战失败'}
            </h2>

            <p
              className={`modal-landscape-hide-sub max-w-sm text-[11px] font-bold leading-snug sm:text-[13px] ${
                isCleared ? 'text-[#2B3A42]' : 'text-[#FFFDF7]'
              }`}
            >
              {isCleared
                ? `膀胱已排空 · 最终命中率 ${hud.accuracy}% · 洁净度保留 ${hud.cleanliness}%`
                : info?.subtitle}
            </p>
            {!isCleared && (
              <div className="mt-1 border border-[#2B3A42] bg-[#2B3A42] px-2.5 py-0.5 text-[10px] font-black text-[#FFE800] sm:text-[11px]">
                评语：{taunt}
              </div>
            )}
          </div>

          <div className="grid grid-cols-5 gap-1 text-center sm:gap-1.5">
            <div
              className={`border-2 border-[#2B3A42] py-1.5 sm:py-2 ${
                isCleared ? 'bg-[#FFD43B]/45' : 'bg-[#FF5E3A]/20'
              }`}
            >
              <div
                className={`text-base font-black italic leading-none sm:text-lg ${
                  isCleared ? 'text-[#2B3A42]' : 'text-[#C92A2A]'
                }`}
              >
                {displayRank}
              </div>
              <div className="mt-0.5 text-[9px] font-bold text-[#435763] sm:text-[10px]">
                评级
              </div>
            </div>
            <div className="border-2 border-[#2B3A42] bg-[#F4F1E6] py-1.5 sm:py-2">
              <div className="text-sm font-black leading-none tabular-nums sm:text-base">
                {hud.score}
              </div>
              <div className="mt-0.5 text-[9px] font-bold text-[#435763] sm:text-[10px]">
                得分
              </div>
            </div>
            <div className="border-2 border-[#2B3A42] bg-[#F4F1E6] py-1.5 sm:py-2">
              <div className="text-sm font-black leading-none tabular-nums sm:text-base">
                {hud.accuracy}%
              </div>
              <div className="mt-0.5 text-[9px] font-bold text-[#435763] sm:text-[10px]">
                命中
              </div>
            </div>
            <div className="border-2 border-[#2B3A42] bg-[#F4F1E6] py-1.5 sm:py-2">
              <div className="text-sm font-black leading-none tabular-nums sm:text-base">
                x{hud.maxCombo}
              </div>
              <div className="mt-0.5 text-[9px] font-bold text-[#435763] sm:text-[10px]">
                连击
              </div>
            </div>
            <div className="border-2 border-[#2B3A42] bg-[#F4F1E6] py-1.5 sm:py-2">
              <div className="text-sm font-black leading-none tabular-nums sm:text-base">
                {hud.cleanliness}%
              </div>
              <div className="mt-0.5 text-[9px] font-bold text-[#435763] sm:text-[10px]">
                洁净
              </div>
            </div>
          </div>

          {/* Golden Points (黄金积分) reward summary */}
          <div className="flex items-center justify-between gap-2 border-2 border-[#2B3A42] bg-[#FFF9DB] px-2.5 py-1.5 text-xs font-black text-[#2B3A42]">
            <span className="inline-flex items-center gap-1.5">
              <Coins className="h-4 w-4 text-[#E67700]" />
              本局获得{' '}
              <span className="tabular-nums text-[#D9480F]">
                +{hud.earnedPoints}
              </span>{' '}
              黄金积分
            </span>
            <span className="border border-[#2B3A42]/40 bg-[#FFFDF7] px-1.5 py-0.5 text-[11px] tabular-nums text-[#435763]">
              累计 {walletPoints}
            </span>
          </div>

          {/* Leaderboard link inside left column on mobile landscape */}
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="hidden items-center justify-center gap-1 py-0.5 text-[11px] font-bold text-[#435763] underline-offset-2 hover:text-[#2B3A42] hover:underline [@media(orientation:landscape)_and_(max-height:540px)]:flex"
          >
            <Trophy className="h-3 w-3" />
            历史快照榜单（{hud.seed}）
          </button>
        </div>

        {/* Right column on mobile landscape: Action buttons ABOVE Incident Map + Health Education */}
        <div className="flex flex-col gap-2">
          <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
            <button
              id="btn-retry-level"
              type="button"
              onClick={onRetry}
              className="btn-secondary flex items-center justify-center gap-1.5 py-2 text-xs font-black sm:py-2.5 sm:text-sm"
            >
              <RotateCcw className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              重挑战本关
            </button>
            <button
              id="btn-next-level"
              type="button"
              onClick={onNext}
              className="btn-primary flex items-center justify-center gap-1.5 py-2 text-xs font-black sm:py-2.5 sm:text-sm"
            >
              直接下一关
              <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </button>
          </div>

          <div className="border-2 border-[#2B3A42] bg-[#F4F1E6]/70 p-2">
            <IncidentMap incident={hud.incident} />
          </div>

          {hud.env.diseases.length > 0 && (
            <div className="border-2 border-[#2B3A42] bg-[#FFFDF7] p-2.5 text-left">
              <div className="mb-1.5 flex items-center justify-between gap-1 border-b border-[#2B3A42]/25 pb-1">
                <span className="inline-flex items-center gap-1 text-[11px] font-black text-[#2B3A42]">
                  <Stethoscope className="h-3.5 w-3.5 text-[#087F5B]" />
                  本关健康科普（{hud.env.diseases.length} 项）
                </span>
                <span className="text-[9px] font-bold text-[#64748B]">
                  仅供参考 · 不适请就医
                </span>
              </div>
              <div className="flex max-h-36 flex-col gap-2 overflow-y-auto pr-0.5 sm:max-h-44">
                {hud.env.diseases.map((dId) => {
                  const meta = DISEASE_CATALOG[dId];
                  return (
                    <div
                      key={dId}
                      className="border border-[#2B3A42]/40 bg-[#F8F9FA] p-2 text-[11px]"
                    >
                      <div
                        className="font-black leading-tight"
                        style={{ color: meta.color }}
                      >
                        {meta.name}
                      </div>
                      <div className="mt-1 leading-snug text-[#2B3A42]">
                        <span className="font-black text-[#C92A2A]">典型特征：</span>
                        {meta.symptoms}
                      </div>
                      <div className="mt-0.5 leading-snug text-[#2B3A42]">
                        <span className="font-black text-[#087F5B]">建议治疗：</span>
                        {meta.treatment}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="flex items-center justify-center gap-1 py-0.5 text-xs font-bold text-[#435763] underline-offset-2 hover:text-[#2B3A42] hover:underline [@media(orientation:landscape)_and_(max-height:540px)]:hidden"
          >
            <Trophy className="h-3.5 w-3.5" />
            查看历史快照榜单（种子：{hud.seed}）
          </button>
        </div>
      </div>
    </div>
  );
}
