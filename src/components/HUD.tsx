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
  Keyboard,
  Smartphone,
  Github,
} from 'lucide-react';
import type { HudSnapshot, InputMode } from '../types/game';
import { PLANETS, STYLE_RANKS, TRAIT_META } from '../game/constants';
import { PaperPins } from './PaperPins';

interface HUDProps {
  hud: HudSnapshot;
  inputMode: InputMode;
  onToggleMute: () => void;
  onOpenLeaderboard: () => void;
  onOpenInputModal: () => void;
}

export function HUD({
  hud,
  inputMode,
  onToggleMute,
  onOpenLeaderboard,
  onOpenInputModal,
}: HUDProps) {
  const planet = PLANETS[hud.env.planet];
  const volumePct = Math.max(0, Math.min(100, hud.volumeRatio * 100));
  const timeLeft = Math.max(0, hud.timeLimitSec - hud.elapsedSec);
  const isDraining = hud.phase === 'playing' && hud.volumeRatio > 0;

  const liquidGradient =
    hud.volumeRatio > 0.5
      ? 'linear-gradient(90deg, #20c997 0%, #74e0b8 65%, #ffe800 100%)'
      : hud.volumeRatio > 0.15
      ? 'linear-gradient(90deg, #f59f00 0%, #ffd43b 70%, #fff3bf 100%)'
      : 'linear-gradient(90deg, #ff5e3a 0%, #ff922b 75%, #ffe800 100%)';

  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-20 flex flex-col gap-2 p-2.5 sm:p-4">
      {/* Main Top Bar */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left: Paper pinned Planet / Env Card */}
        <div className="hud-card pointer-events-auto flex flex-col gap-1 px-3.5 py-2 text-xs sm:text-sm">
          <PaperPins size="sm" color="#cbd5e1" />
          <div className="flex items-center gap-2 font-black tracking-tight">
            <span
              className="inline-block h-2.5 w-2.5 border border-[#2B3A42]"
              style={{ backgroundColor: planet.skyCss }}
            />
            <span>
              {planet.name} ({planet.gravityG.toFixed(2)}g)
            </span>
            <span className="border border-[#2B3A42]/35 bg-[#F4F1E6] px-1.5 py-0.5 text-[10px] font-bold">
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

        {/* Top-Center: Large Sharp Shaking Liquid Bar (no percentages, no clutter) */}
        <div
          className={`hidden flex-col items-center gap-1.5 sm:flex ${
            isDraining ? 'animate-drain-shake' : ''
          }`}
        >
          <div className="relative h-7 w-56 overflow-hidden border-[3px] border-[#2B3A42] bg-[#FFFDF7] shadow-[3px_3px_0_rgba(43,58,66,0.22)] md:h-8 md:w-80">
            <div
              className="relative h-full transition-[width] duration-75"
              style={{
                width: `${volumePct}%`,
                background: liquidGradient,
              }}
            >
              <div className="pointer-events-none absolute inset-x-0 top-1 h-1.5 bg-white/45" />
              {volumePct > 1 && (
                <div
                  className={`pointer-events-none absolute right-0 top-0 h-full w-4 ${
                    isDraining ? 'animate-liquid-tip' : ''
                  }`}
                  style={{
                    background:
                      'radial-gradient(circle at center, #FFFFFF 0%, #FFE800 50%, rgba(255,232,0,0) 100%)',
                    boxShadow: '0 0 14px 4px rgba(255, 232, 0, 0.85)',
                  }}
                />
              )}
            </div>
          </div>

          <div className="h-2 w-36 overflow-hidden border-2 border-[#2B3A42] bg-[#FFFDF7] md:w-44">
            <div
              className={`h-full transition-all duration-150 ${
                hud.cleanliness < 35 ? 'bg-[#FF5E3A]' : 'bg-[#74C0FC]'
              }`}
              style={{ width: `${hud.cleanliness}%` }}
            />
          </div>
        </div>

        {/* Top-Right: Score + InputMode + Leaderboard + Mute + GitHub */}
        <div className="flex items-start gap-1.5">
          <div className="hud-card flex flex-col items-end px-3 py-1.5 sm:py-2">
            <PaperPins size="sm" color="#cbd5e1" />
            <div className="text-xs font-black tabular-nums sm:text-sm">
              {String(hud.score).padStart(5, '0')}
            </div>
            {hud.combo > 0 ? (
              <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#D97706]">
                <Sparkles className="h-3 w-3" />
                x{hud.combo}
              </span>
            ) : (
              <span className="text-[10px] font-bold text-[#64748B]">PTS</span>
            )}
          </div>

          <button
            id="btn-input-mode"
            type="button"
            onClick={onOpenInputModal}
            aria-label="切换操作模式"
            className="hud-card pointer-events-auto flex h-9 w-9 items-center justify-center transition hover:bg-[#F4F1E6] sm:h-10 sm:w-10"
          >
            {inputMode === 'touch' ? (
              <Smartphone className="h-4 w-4 text-[#2B3A42]" />
            ) : (
              <Keyboard className="h-4 w-4 text-[#2B3A42]" />
            )}
          </button>

          <button
            id="btn-leaderboard"
            type="button"
            onClick={onOpenLeaderboard}
            aria-label="查看排行榜"
            className="hud-card pointer-events-auto flex h-9 w-9 items-center justify-center transition hover:bg-[#F4F1E6] sm:h-10 sm:w-10"
          >
            <Trophy className="h-4 w-4 text-[#2B3A42]" />
          </button>

          <button
            id="btn-toggle-mute"
            type="button"
            onClick={onToggleMute}
            aria-label={hud.muted ? '开启音效' : '静音'}
            className="hud-card pointer-events-auto flex h-9 w-9 items-center justify-center transition hover:bg-[#F4F1E6] sm:h-10 sm:w-10"
          >
            {hud.muted ? (
              <VolumeX className="h-4 w-4 text-[#FF5E3A]" />
            ) : (
              <Volume2 className="h-4 w-4 text-[#2B3A42]" />
            )}
          </button>

          <a
            id="link-github"
            href="https://github.com/helisz/pee-simulator"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="GitHub 仓库"
            title="GitHub: helisz/pee-simulator"
            className="hud-card pointer-events-auto flex h-9 w-9 items-center justify-center transition hover:bg-[#FFD43B] sm:h-10 sm:w-10"
          >
            <Github className="h-4 w-4 text-[#2B3A42]" />
          </a>
        </div>
      </div>

      {/* Mobile Large Liquid Progress Bar */}
      <div className={`sm:hidden ${isDraining ? 'animate-drain-shake' : ''}`}>
        <div className="relative h-5 w-full overflow-hidden border-2 border-[#2B3A42] bg-[#FFFDF7]">
          <div
            className="relative h-full transition-[width] duration-75"
            style={{ width: `${volumePct}%`, background: liquidGradient }}
          >
            <div className="pointer-events-none absolute inset-x-0 top-0.5 h-1 bg-white/45" />
            {volumePct > 1 && (
              <div
                className={`pointer-events-none absolute right-0 top-0 h-full w-3 ${
                  isDraining ? 'animate-liquid-tip' : ''
                }`}
                style={{
                  background:
                    'radial-gradient(circle at center, #FFFFFF 0%, #FFE800 55%, rgba(255,232,0,0) 100%)',
                  boxShadow: '0 0 10px 3px rgba(255, 232, 0, 0.85)',
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Minimal Distance Tag during aiming */}
      {hud.phase === 'aiming' && (
        <div className="flex items-center justify-center">
          {hud.aimDistanceStatus === 'optimal' ? (
            <span className="border-2 border-[#2B3A42] bg-[#D3F9D8] px-3 py-0.5 text-xs font-black text-[#2B3A42] shadow-[2px_2px_0_rgba(43,58,66,0.2)]">
              距离适中
            </span>
          ) : hud.aimDistanceStatus === 'too_close' ? (
            <span className="animate-alert-shake border-2 border-[#2B3A42] bg-[#FF5E3A] px-3 py-0.5 text-xs font-black text-white shadow-[2px_2px_0_#2B3A42]">
              太近了
            </span>
          ) : (
            <span className="animate-alert-shake border-2 border-[#2B3A42] bg-[#FF5E3A] px-3 py-0.5 text-xs font-black text-white shadow-[2px_2px_0_#2B3A42]">
              太远了
            </span>
          )}
        </div>
      )}

      {/* Status Alert Tags during playing */}
      {hud.phase === 'playing' && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {hud.isOldLegend ? (
            <div className="animate-alert-shake inline-flex items-center gap-1 border-2 border-[#2B3A42] bg-[#FFE800] px-2.5 py-0.5 text-xs font-black text-[#2B3A42] shadow-[2px_2px_0_#2B3A42]">
              <AlertTriangle className="h-3.5 w-3.5 text-[#FF5E3A]" />
              老骥伏枥
            </div>
          ) : hud.isMorningWood ? (
            <div className="animate-alert-shake inline-flex items-center gap-1 border-2 border-[#2B3A42] bg-[#FF5E3A] px-2.5 py-0.5 text-xs font-black text-white shadow-[2px_2px_0_#2B3A42]">
              <AlertTriangle className="h-3.5 w-3.5" />
              晨勃高压
            </div>
          ) : null}

          {hud.env.traits
            .filter((t) => t !== 'MORNING_WOOD' && !(hud.isOldLegend && t === 'BIFURCATION'))
            .map((trait) => (
              <span
                key={trait}
                className="border-2 border-[#2B3A42] bg-[#FFFDF7] px-2 py-0.5 text-[11px] font-bold shadow-[2px_2px_0_rgba(43,58,66,0.18)]"
                style={{ color: TRAIT_META[trait].color }}
              >
                {TRAIT_META[trait].short}
              </span>
            ))}

          {hud.isFreezingEnv && (
            <span className="inline-flex items-center gap-1 border-2 border-[#2B3A42] bg-[#D0EBFF] px-2 py-0.5 text-[11px] font-black text-[#1864AB]">
              <Snowflake className="h-3 w-3" />
              极寒结冰
            </span>
          )}

          {hud.isShivering && (
            <span className="animate-alert-shake inline-flex items-center gap-1 border-2 border-[#2B3A42] bg-[#74C0FC] px-2 py-0.5 text-[11px] font-black text-[#2B3A42]">
              打颤中!
            </span>
          )}

          {hud.ceilingWarnRatio > 0.25 && (
            <span className="animate-alert-shake inline-flex items-center gap-1 border-2 border-[#2B3A42] bg-[#FFE800] px-2 py-0.5 text-[11px] font-black text-[#2B3A42]">
              <Zap className="h-3 w-3 text-[#FF5E3A]" />
              漏电预警
            </span>
          )}

          {hud.orbitHeight > 0.15 && (
            <span className="border-2 border-[#2B3A42] bg-[#2B3A42] px-2 py-0.5 text-[11px] font-black text-[#FFE800]">
              失重 +{hud.orbitHeight}m
            </span>
          )}
        </div>
      )}

      {/* Devil May Cry-style Paper-Stamp Rank Gauge (C / B / A / S / SS / SSS) */}
      {hud.phase === 'playing' &&
        hud.styleRank !== 'NONE' &&
        (() => {
          const meta =
            STYLE_RANKS.find((r) => r.rank === hud.styleRank) ?? STYLE_RANKS[0];
          const tierPct = Math.min(
            100,
            Math.max(
              0,
              hud.styleMeter % 100 === 0 && hud.styleMeter >= 500
                ? 100
                : (hud.styleMeter - meta.min + 1) % 100
            )
          );
          const fillPct =
            hud.styleRank === 'SSS' ? Math.min(100, hud.styleMeter - 500) : tierPct;
          return (
            <div className="fixed right-3 top-24 z-20 flex flex-col items-end sm:right-5 sm:top-24">
              <div
                key={hud.styleRank}
                className="animate-dmc-pop relative flex flex-col items-center border-[2.5px] border-[#2B3A42] px-4 py-2 shadow-[4px_4px_0_#2B3A42]"
                style={{ backgroundColor: meta.bg, transform: 'rotate(-3deg)' }}
              >
                <PaperPins size="sm" color="#cbd5e1" />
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
                <div className="mt-1 h-2 w-20 overflow-hidden border border-[#2B3A42] bg-white/85">
                  <div
                    className="h-full transition-all duration-75"
                    style={{
                      width: `${Math.max(4, fillPct)}%`,
                      backgroundColor: meta.color,
                    }}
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
