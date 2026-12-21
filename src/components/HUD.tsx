import {
  Thermometer,
  Wind,
  Volume2,
  VolumeX,
  Trophy,
  Sparkles,
  AlertTriangle,
  Zap,
  Snowflake,
  Clock,
} from 'lucide-react';
import type { HudSnapshot } from '../types/game';
import { PLANETS, STYLE_RANKS, TRAIT_META } from '../game/constants';

interface HUDProps {
  hud: HudSnapshot;
  onToggleMute: () => void;
  onOpenLeaderboard: () => void;
}

export function HUD({ hud, onToggleMute, onOpenLeaderboard }: HUDProps) {
  const planet = PLANETS[hud.env.planet];
  const volumePct = Math.round(hud.volumeRatio * 100);
  const timeLeft = Math.max(0, hud.timeLimitSec - hud.elapsedSec);

  const volumeBarColor =
    hud.volumeRatio > 0.5
      ? 'bg-[#20c997]'
      : hud.volumeRatio > 0.15
      ? 'bg-[#FFD43B]'
      : 'bg-[#FF5E3A]';

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-col gap-2 p-2.5 sm:p-4">
      {/* Main Top Bar */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left: Planet / Gravity / Env */}
        <div className="hud-card pointer-events-auto flex flex-col gap-1 rounded-2xl px-3 py-2 text-xs sm:text-sm">
          <div className="flex items-center gap-2 font-black tracking-tight">
            <span
              className="inline-block h-2.5 w-2.5 rounded-full border border-[#2B3A42]"
              style={{ backgroundColor: planet.skyCss }}
            />
            <span>
              {planet.name} ({planet.gravityG.toFixed(2)}g)
            </span>
            <span className="rounded-md bg-[#E4F1EC] px-1.5 py-0.5 text-[11px] font-bold">
              L{hud.levelId} · {hud.seed}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-semibold text-[#435763] sm:text-xs">
            <span className="inline-flex items-center gap-1">
              <Thermometer className="h-3.5 w-3.5" />
              {hud.env.temperature}°C
            </span>
            <span className="inline-flex items-center gap-1">
              <Wind className="h-3.5 w-3.5" />
              {hud.env.windSpeed >= 0 ? '→' : '←'} {Math.abs(hud.env.windSpeed)}m/s
            </span>
            <span>{hud.env.age}岁</span>
            <span
              className={`inline-flex items-center gap-0.5 tabular-nums ${
                timeLeft < 8 ? 'font-black text-[#FF5E3A]' : ''
              }`}
            >
              <Clock className="h-3.5 w-3.5" />
              {Math.ceil(timeLeft)}s
            </span>
          </div>
        </div>

        {/* Top-Center: Volume Gauge (desktop inline, mobile compact) */}
        <div className="hud-card hidden min-w-[220px] flex-col items-center gap-1 rounded-2xl px-3.5 py-2 sm:flex md:min-w-[270px]">
          <div className="flex w-full items-center justify-between gap-2 text-xs font-black">
            <span className="tabular-nums">储量: {volumePct}%</span>
            <span className="tabular-nums text-[#D97706]">
              已入桶: {Math.round(hud.toiletFillRatio * 100)}%
            </span>
            <span
              className={`tabular-nums ${
                hud.cleanliness < 35 ? 'text-[#FF5E3A]' : 'text-[#2B3A42]'
              }`}
            >
              洁净: {hud.cleanliness}%
            </span>
          </div>
          <div className="h-3.5 w-full overflow-hidden rounded-full border-2 border-[#2B3A42] bg-[#E8F1EE]">
            <div
              className={`h-full transition-all duration-100 ${volumeBarColor}`}
              style={{ width: `${volumePct}%` }}
            />
          </div>
        </div>

        {/* Top-Right: Score + Combo + Utility buttons */}
        <div className="flex items-start gap-1.5 sm:gap-2">
          <div className="hud-card flex flex-col items-end rounded-2xl px-3 py-1.5 sm:py-2">
            <div className="text-xs font-black tabular-nums sm:text-sm">
              得分: {String(hud.score).padStart(5, '0')}
            </div>
            <div className="flex items-center gap-2 text-[11px] font-bold">
              {hud.combo > 0 ? (
                <span className="inline-flex items-center gap-0.5 text-[#D97706]">
                  <Sparkles className="h-3 w-3" />
                  完美 x{hud.combo}
                </span>
              ) : (
                <span className="text-[#64748B]">命中率 {hud.accuracy}%</span>
              )}
              <span className="sm:hidden">洁净 {hud.cleanliness}%</span>
            </div>
          </div>

          <button
            id="btn-leaderboard"
            type="button"
            onClick={onOpenLeaderboard}
            aria-label="查看排行榜"
            className="hud-card pointer-events-auto flex h-9 w-9 items-center justify-center rounded-xl transition hover:bg-white sm:h-10 sm:w-10"
          >
            <Trophy className="h-4 w-4 text-[#2B3A42]" />
          </button>

          <button
            id="btn-toggle-mute"
            type="button"
            onClick={onToggleMute}
            aria-label={hud.muted ? '开启音效' : '静音'}
            className="hud-card pointer-events-auto flex h-9 w-9 items-center justify-center rounded-xl transition hover:bg-white sm:h-10 sm:w-10"
          >
            {hud.muted ? (
              <VolumeX className="h-4 w-4 text-[#FF5E3A]" />
            ) : (
              <Volume2 className="h-4 w-4 text-[#2B3A42]" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Compact Volume Bar */}
      <div className="hud-card flex items-center gap-2 rounded-xl px-2.5 py-1 sm:hidden">
        <span className="shrink-0 text-[11px] font-black tabular-nums">
          储量 {volumePct}%
        </span>
        <div className="h-2.5 flex-1 overflow-hidden rounded-full border border-[#2B3A42] bg-[#E8F1EE]">
          <div
            className={`h-full transition-all duration-100 ${volumeBarColor}`}
            style={{ width: `${volumePct}%` }}
          />
        </div>
      </div>

      {/* Status Alert Badges */}
      {hud.phase === 'aiming' && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#2B3A42] bg-[#FFD43B] px-3.5 py-1 text-xs font-black text-[#2B3A42] shadow-sm">
            瞄准准备中（已暂停）· 左侧走位调距 · 右侧上下拖定角 · 空格开始
          </div>
          {hud.aimDistanceStatus === 'optimal' ? (
            <span className="rounded-full border-2 border-[#2B3A42] bg-[#D3F9D8] px-3 py-1 text-xs font-black text-[#2B3A42] shadow-sm">
              距离适中 · 虚线稳定
            </span>
          ) : hud.aimDistanceStatus === 'too_close' ? (
            <span className="animate-alert-shake rounded-full border-2 border-[#2B3A42] bg-[#FF5E3A] px-3 py-1 text-xs font-black text-white shadow-sm">
              太近了！虚线失准 · 往后退一点
            </span>
          ) : (
            <span className="animate-alert-shake rounded-full border-2 border-[#2B3A42] bg-[#FF5E3A] px-3 py-1 text-xs font-black text-white shadow-sm">
              太远了！虚线失准 · 往前走一点
            </span>
          )}
        </div>
      )}

      {hud.phase === 'playing' && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {hud.isOldLegend ? (
            <div className="animate-alert-shake inline-flex items-center gap-1 rounded-full border-2 border-[#2B3A42] bg-[#FFE800] px-3 py-0.5 text-xs font-black text-[#2B3A42] shadow-sm">
              <AlertTriangle className="h-3.5 w-3.5 text-[#FF5E3A]" />
              [老骥伏枥: 强仰角 + 分叉水流]
            </div>
          ) : hud.isMorningWood ? (
            <div className="animate-alert-shake inline-flex items-center gap-1 rounded-full border-2 border-[#2B3A42] bg-[#FF5E3A] px-3 py-0.5 text-xs font-black text-white shadow-sm">
              <AlertTriangle className="h-3.5 w-3.5" />
              [晨勃强制高压: 压力 +180% | 俯仰锁定]
            </div>
          ) : null}

          {hud.env.traits
            .filter((t) => t !== 'MORNING_WOOD' && !(hud.isOldLegend && t === 'BIFURCATION'))
            .map((trait) => (
              <span
                key={trait}
                className="rounded-full border-2 border-[#2B3A42] bg-white/90 px-2.5 py-0.5 text-[11px] font-bold"
                style={{ color: TRAIT_META[trait].color }}
              >
                {TRAIT_META[trait].short}
              </span>
            ))}

          {hud.isFreezingEnv && (
            <span className="inline-flex items-center gap-1 rounded-full border-2 border-[#2B3A42] bg-[#D0EBFF] px-2.5 py-0.5 text-[11px] font-black text-[#1864AB]">
              <Snowflake className="h-3 w-3" />
              极寒结冰预警 (3.5s)
            </span>
          )}

          {hud.isShivering && (
            <span className="animate-alert-shake inline-flex items-center gap-1 rounded-full border-2 border-[#2B3A42] bg-[#74C0FC] px-2.5 py-0.5 text-[11px] font-black text-[#2B3A42]">
              打颤抖动中!
            </span>
          )}

          {hud.ceilingWarnRatio > 0.25 && (
            <span className="animate-alert-shake inline-flex items-center gap-1 rounded-full border-2 border-[#2B3A42] bg-[#FFE800] px-2.5 py-0.5 text-[11px] font-black text-[#2B3A42]">
              <Zap className="h-3 w-3 text-[#FF5E3A]" />
              吊灯短路 {Math.round(hud.ceilingWarnRatio * 100)}%
            </span>
          )}

          {hud.orbitHeight > 0.15 && (
            <span className="rounded-full border-2 border-[#2B3A42] bg-[#2B3A42] px-2.5 py-0.5 text-[11px] font-black text-[#FFE800]">
              失重上升 +{hud.orbitHeight}m
            </span>
          )}
        </div>
      )}

      {/* Devil May Cry-style Rank Gauge (C / B / A / S / SS / SSS) */}
      {hud.phase === 'playing' && hud.styleRank !== 'NONE' && (() => {
        const meta = STYLE_RANKS.find((r) => r.rank === hud.styleRank) ?? STYLE_RANKS[0];
        const tierPct = Math.min(100, Math.max(0, hud.styleMeter % 100 === 0 && hud.styleMeter >= 500 ? 100 : (hud.styleMeter - meta.min + 1) % 100));
        const fillPct = hud.styleRank === 'SSS' ? Math.min(100, hud.styleMeter - 500) : tierPct;
        return (
          <div className="fixed right-3 top-24 z-20 flex flex-col items-end sm:right-5 sm:top-24">
            <div
              key={hud.styleRank}
              className="animate-dmc-pop flex flex-col items-center rounded-2xl border-[2.5px] border-[#2B3A42] px-3.5 py-2 shadow-[0_4px_0_#2B3A42]"
              style={{ backgroundColor: meta.bg, transform: 'rotate(-4deg)' }}
            >
              <div
                className="text-3xl font-black italic leading-none tracking-tighter sm:text-4xl"
                style={{
                  color: meta.color,
                  WebkitTextStroke: '1.5px #2B3A42',
                  textShadow: '2px 2px 0 #2B3A42',
                }}
              >
                {meta.rank}
              </div>
              <div
                className={`mt-0.5 text-[10px] font-black uppercase tracking-wider ${
                  hud.styleRank === 'SSS' ? 'text-[#FFE800]' : 'text-[#2B3A42]'
                }`}
              >
                {meta.title}
              </div>
              <div className="mt-1 h-2 w-20 overflow-hidden rounded-full border border-[#2B3A42] bg-white/80">
                <div
                  className="h-full transition-all duration-75"
                  style={{ width: `${Math.max(4, fillPct)}%`, backgroundColor: meta.color }}
                />
              </div>
              <div
                className={`mt-0.5 text-[10px] font-bold ${
                  hud.styleRank === 'SSS' ? 'text-white' : 'text-[#435763]'
                }`}
              >
                {meta.subtitle}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
