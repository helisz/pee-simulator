import { useEffect, useRef, useState } from 'react';
import {
  Thermometer,
  Wind,
  Sparkles,
  AlertTriangle,
  Zap,
  Snowflake,
  Pause,
  Maximize2,
  Minimize2,
  Stethoscope,
  Heart,
  Ghost,
} from 'lucide-react';
import type { HudSnapshot } from '../types/game';
import { PLANETS, STYLE_RANKS, TRAIT_META } from '../game/constants';
import { DISEASE_CATALOG } from '../game/diseases';
import { PaperPins } from './PaperPins';

interface HUDProps {
  hud: HudSnapshot;
  onOpenPause: () => void;
}

function estimateComicTextWidth(text: string, fontSize: number, letterSpacing: number): number {
  let w = 0;
  for (const ch of text) {
    // Full-width / CJK characters are wider than ASCII
    w += ch.charCodeAt(0) > 127 ? fontSize * 1.08 : fontSize * 0.68;
  }
  return w + Math.max(0, text.length - 1) * letterSpacing;
}

export function ComicStampText({
  text,
  fill,
  stroke = '#2B3A42',
  fontSize = 96,
  strokeWidth = 14,
  shadowX = 6,
  shadowY = 6,
  letterSpacing = 0,
  italic = true,
  className = '',
}: {
  text: string;
  fill: string;
  stroke?: string;
  fontSize?: number;
  strokeWidth?: number;
  shadowX?: number;
  shadowY?: number;
  letterSpacing?: number;
  italic?: boolean;
  className?: string;
}) {
  const padX = strokeWidth + Math.abs(shadowX) + (italic ? fontSize * 0.16 : 6);
  const padY = strokeWidth + Math.abs(shadowY) + 8;
  const textW = estimateComicTextWidth(text, fontSize, letterSpacing);
  const vbW = Math.ceil(textW + padX * 2);
  const vbH = Math.ceil(fontSize * 1.2 + padY * 2);
  const cx = vbW / 2;
  const cy = vbH / 2;
  const fontFamily =
    'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';

  return (
    <svg
      viewBox={`0 0 ${vbW} ${vbH}`}
      className={`overflow-visible select-none ${className}`}
      role="img"
      aria-label={text}
    >
      {/* Hard comic drop shadow layer */}
      {(shadowX !== 0 || shadowY !== 0) && (
        <text
          x={cx + shadowX}
          y={cy + shadowY}
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={fontSize}
          fontWeight={900}
          fontStyle={italic ? 'italic' : 'normal'}
          fontFamily={fontFamily}
          letterSpacing={letterSpacing}
          fill={stroke}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeLinejoin="round"
          strokeLinecap="round"
          style={{ paintOrder: 'stroke fill' }}
        >
          {text}
        </text>
      )}
      {/* Foreground text: rounded stroke strictly behind fill */}
      <text
        x={cx}
        y={cy}
        textAnchor="middle"
        dominantBaseline="central"
        fontSize={fontSize}
        fontWeight={900}
        fontStyle={italic ? 'italic' : 'normal'}
        fontFamily={fontFamily}
        letterSpacing={letterSpacing}
        fill={fill}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
        strokeLinecap="round"
        style={{ paintOrder: 'stroke fill' }}
      >
        {text}
      </text>
    </svg>
  );
}

function ProgressSplashTip({
  pct,
  draining,
  boosted,
  compact = false,
}: {
  pct: number;
  draining: boolean;
  boosted: boolean;
  compact?: boolean;
}) {
  if (pct <= 1) return null;
  const scaleClass = !draining
    ? 'scale-75 opacity-80'
    : boosted
    ? compact
      ? 'scale-110'
      : 'scale-125'
    : compact
    ? 'scale-90'
    : 'scale-105';

  return (
    <div
      aria-hidden
      className={`pointer-events-none absolute top-1/2 z-20 h-0 w-0 transition-[left] duration-75 ${scaleClass}`}
      style={{ left: `${pct}%` }}
    >
      {/* Subtle leading bubble core */}
      <span
        className={`absolute -left-2 -top-2 h-4 w-4 rounded-full border-2 border-[#2B3A42] bg-[#FFE800] shadow-[0_0_8px_rgba(255,212,59,0.85)] ${
          draining ? 'animate-pulse' : 'opacity-80'
        }`}
      />

      {/* Flying Splash Bubbles originating from (0, 0) */}
      {draining && (
        <div className="absolute left-0 top-0">
          <span className="splash-drop-1 absolute -left-1.5 -top-1.5 h-3 w-3 rounded-full border-2 border-[#2B3A42] bg-[#FFE800]" />
          <span className="splash-drop-2 absolute -left-1 -top-1 h-2.5 w-2.5 rounded-full border-[1.5px] border-[#2B3A42] bg-[#FFF3BF]" />
          <span className="splash-drop-3 absolute -left-1 -top-1.5 h-3.5 w-3.5 rounded-full border-2 border-[#2B3A42] bg-[#FFD43B]" />
          <span className="splash-drop-4 absolute -left-1 -top-1 h-2.5 w-2.5 rounded-full border-[1.5px] border-[#2B3A42] bg-[#FFE800]" />
          <span className="splash-drop-5 absolute -left-1.5 -top-1 h-2.5 w-2.5 rounded-full border-[1.5px] border-[#2B3A42] bg-[#FFF9DB]" />
          <span className="splash-drop-6 absolute -left-1.5 -top-1.5 h-2 w-2 rounded-full border-[1.5px] border-[#2B3A42] bg-[#FFE800]" />
        </div>
      )}
    </div>
  );
}

export function HUD({ hud, onOpenPause }: HUDProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const prevScoreRef = useRef(hud.score);
  const [scoreBump, setScoreBump] = useState(0);
  const prevCleanRef = useRef(hud.cleanliness);
  const [cleanTrend, setCleanTrend] = useState<'up' | 'down' | 'idle'>('idle');

  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  useEffect(() => {
    if (hud.score > prevScoreRef.current) {
      setScoreBump((n) => n + 1);
    }
    prevScoreRef.current = hud.score;
  }, [hud.score]);

  useEffect(() => {
    const diff = hud.cleanliness - prevCleanRef.current;
    prevCleanRef.current = hud.cleanliness;
    if (diff > 0) {
      setCleanTrend('up');
    } else if (diff < 0) {
      setCleanTrend('down');
    } else {
      return;
    }
    const timer = window.setTimeout(() => setCleanTrend('idle'), 260);
    return () => window.clearTimeout(timer);
  }, [hud.cleanliness]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      void document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      void document.exitFullscreen?.().catch(() => {});
    }
  };

  const planet = PLANETS[hud.env.planet];
  const volumePct = Math.max(0, Math.min(100, hud.volumeRatio * 100));
  const cleanPct = Math.max(0, Math.min(100, hud.cleanliness));
  const isLowClean = cleanPct < 25;
  const isDraining = hud.phase === 'playing' && hud.volumeRatio > 0;

  const cleanBarGradient =
    cleanPct > 50
      ? 'linear-gradient(90deg, #20C997 0%, #51CF66 100%)'
      : cleanPct >= 25
      ? 'linear-gradient(90deg, #F59F00 0%, #FCC419 100%)'
      : 'linear-gradient(90deg, #E03131 0%, #FF5E3A 100%)';

  const isVolumeLast3s = isDraining && hud.volumeRatio <= 0.15;
  const volumeLowUrgency = isVolumeLast3s
    ? Math.max(0, Math.min(1, (0.15 - hud.volumeRatio) / 0.15))
    : 0;
  const volumePulseSec = (0.65 - volumeLowUrgency * 0.47).toFixed(2);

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
        <div className="hud-card pointer-events-auto flex flex-col gap-1 px-3 py-1.5 text-xs sm:px-3.5 sm:py-2 sm:text-sm">
          <PaperPins size="sm" color="#cbd5e1" />
          <div className="flex items-center gap-1.5 font-black tracking-tight sm:gap-2">
            <span
              className="inline-block h-2.5 w-2.5 border border-[#2B3A42]"
              style={{ backgroundColor: planet.skyCss }}
            />
            <span>
              {planet.name} ({planet.gravityG.toFixed(2)}g)
            </span>
            <span className="hidden border border-[#2B3A42]/35 bg-[#F4F1E6] px-1.5 py-0.5 text-xs font-bold sm:inline">
              L{hud.levelId} · {hud.seed}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-[#435763] sm:gap-x-2.5 sm:text-xs">
            <span className="inline-flex items-center gap-0.5">
              <Thermometer className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              {hud.env.temperature}°C
            </span>
            <span className="inline-flex items-center gap-0.5">
              <Wind className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              {hud.env.windSpeed >= 0 ? '→' : '←'} {Math.abs(hud.env.windSpeed)}m/s
            </span>
            <span>{hud.env.age}岁</span>
          </div>
        </div>

        {/* Top-Center: Rounded Shaking Liquid Volume Bar (desktop) + bottom-left xxxx pts */}
        <div className="mt-3 hidden flex-col items-center gap-1 sm:flex">
          <div className={`relative ${isDraining ? 'animate-drain-shake' : ''}`}>
            {isVolumeLast3s && (
              <div
                className="pointer-events-none absolute -inset-2 rounded-full animate-pulse"
                style={{
                  animationDuration: `${volumePulseSec}s`,
                  background: `radial-gradient(ellipse at center, rgba(224,49,49,${0.5 + volumeLowUrgency * 0.4}) 0%, rgba(255,94,58,${0.25 + volumeLowUrgency * 0.25}) 60%, rgba(224,49,49,0) 100%)`,
                  boxShadow: `0 0 ${16 + volumeLowUrgency * 20}px rgba(224,49,49,${0.55 + volumeLowUrgency * 0.35})`,
                }}
              />
            )}
            <div className="relative h-7 w-56 rounded-full border-[3px] border-[#2B3A42] bg-[#FFFDF7] shadow-[3px_3px_0_rgba(43,58,66,0.22)] md:h-8 md:w-80">
              <div className="absolute inset-0 overflow-hidden rounded-full">
                <div
                  className="relative h-full rounded-full transition-[width] duration-75"
                  style={{ width: `${volumePct}%`, background: liquidGradient }}
                >
                  <div className="pointer-events-none absolute inset-x-1 top-1 h-1.5 rounded-full bg-white/45" />
                </div>
              </div>
              <ProgressSplashTip
                pct={volumePct}
                draining={isDraining}
                boosted={hud.squeezeActive}
              />
            </div>
          </div>

          <div className="flex w-56 items-center justify-between gap-2 pl-3 md:w-80 md:pl-5">
            <div
              key={scoreBump}
              className={`inline-flex items-baseline gap-1.5 tabular-nums ${
                scoreBump > 0 ? 'animate-score-bump' : ''
              }`}
              style={{
                textShadow: '1.5px 1.5px 0 rgba(255, 253, 247, 0.95)',
              }}
            >
              <span className="text-sm font-black tracking-tight text-[#2B3A42] md:text-base">
                {hud.score}pts
              </span>
              {hud.combo > 0 && (
                <span className="inline-flex items-center gap-0.5 text-xs font-black text-[#D97706]">
                  <Sparkles className="h-3 w-3" />
                  x{hud.combo}
                </span>
              )}
            </div>

            <div
              className={`flex items-center gap-1.5 ${
                isLowClean || cleanTrend === 'down' ? 'animate-alert-shake' : ''
              }`}
              title="稳定度"
            >
              <Heart
                className={`h-4 w-4 shrink-0 stroke-[2.5] transition-transform ${
                  isLowClean
                    ? 'fill-[#FF5E3A] text-[#2B3A42] scale-110'
                    : cleanTrend === 'up'
                    ? 'fill-[#51CF66] text-[#2B3A42] scale-115'
                    : 'fill-[#20C997] text-[#2B3A42]'
                }`}
              />
              <div
                className="relative h-3.5 w-32 overflow-hidden rounded-full border-2 border-[#2B3A42] bg-[#FFFDF7] shadow-[2px_2px_0_rgba(43,58,66,0.2)] md:w-44"
                style={{
                  boxShadow:
                    cleanTrend === 'up'
                      ? '0 0 10px rgba(81, 207, 102, 0.75)'
                      : cleanTrend === 'down'
                      ? '0 0 10px rgba(255, 94, 58, 0.75)'
                      : undefined,
                }}
              >
                <div
                  className="relative h-full rounded-full transition-[width] duration-100"
                  style={{ width: `${cleanPct}%`, background: cleanBarGradient }}
                >
                  <div className="pointer-events-none absolute inset-x-1 top-0.5 h-1 rounded-full bg-white/45" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Top-Right: Fullscreen + Pause Button (opens centered PauseModal) */}
        <div className="relative flex items-start gap-1.5">
          <button
            id="btn-fullscreen"
            type="button"
            onClick={toggleFullscreen}
            aria-label={isFullscreen ? '退出全屏' : '全屏'}
            title={isFullscreen ? '退出全屏' : '全屏'}
            className="hud-card pointer-events-auto flex h-9 w-9 items-center justify-center transition hover:bg-[#F4F1E6] sm:h-10 sm:w-10"
          >
            {isFullscreen ? (
              <Minimize2 className="h-4 w-4 text-[#2B3A42]" />
            ) : (
              <Maximize2 className="h-4 w-4 text-[#2B3A42]" />
            )}
          </button>

          <button
            id="btn-pause-toggle"
            type="button"
            onClick={onOpenPause}
            aria-label="暂停"
            title="暂停 (ESC)"
            className="hud-card pointer-events-auto flex h-9 w-9 items-center justify-center transition hover:bg-[#FFD43B] sm:h-10 sm:w-10"
          >
            <Pause className="h-4 w-4 text-[#2B3A42]" />
          </button>
        </div>
      </div>

      {/* Mobile Rounded Liquid Progress Bar + bottom-left xxxx pts */}
      <div className="mt-2.5 flex flex-col gap-1 sm:hidden">
        <div className={`relative ${isDraining ? 'animate-drain-shake' : ''}`}>
          {isVolumeLast3s && (
            <div
              className="pointer-events-none absolute -inset-1.5 rounded-full animate-pulse"
              style={{
                animationDuration: `${volumePulseSec}s`,
                background: `radial-gradient(ellipse at center, rgba(224,49,49,${0.5 + volumeLowUrgency * 0.4}) 0%, rgba(255,94,58,${0.25 + volumeLowUrgency * 0.25}) 60%, rgba(224,49,49,0) 100%)`,
                boxShadow: `0 0 ${14 + volumeLowUrgency * 18}px rgba(224,49,49,${0.55 + volumeLowUrgency * 0.35})`,
              }}
            />
          )}
          <div className="relative h-5 w-full rounded-full border-2 border-[#2B3A42] bg-[#FFFDF7]">
            <div className="absolute inset-0 overflow-hidden rounded-full">
              <div
                className="relative h-full rounded-full transition-[width] duration-75"
                style={{ width: `${volumePct}%`, background: liquidGradient }}
              >
                <div className="pointer-events-none absolute inset-x-1 top-0.5 h-1 rounded-full bg-white/45" />
              </div>
            </div>
            <ProgressSplashTip
              pct={volumePct}
              draining={isDraining}
              boosted={hud.squeezeActive}
              compact
            />
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 pl-4 pr-1">
          <div
            key={`m-${scoreBump}`}
            className={`inline-flex items-baseline gap-1.5 tabular-nums ${
              scoreBump > 0 ? 'animate-score-bump' : ''
            }`}
            style={{
              textShadow: '1.5px 1.5px 0 rgba(255, 253, 247, 0.95)',
            }}
          >
            <span className="text-xs font-black tracking-tight text-[#2B3A42]">
              {hud.score}pts
            </span>
            {hud.combo > 0 && (
              <span className="inline-flex items-center gap-0.5 text-xs font-black text-[#D97706]">
                <Sparkles className="h-3 w-3" />
                x{hud.combo}
              </span>
            )}
          </div>

          <div
            className={`flex items-center gap-1 ${
              isLowClean || cleanTrend === 'down' ? 'animate-alert-shake' : ''
            }`}
          >
            <Heart
              className={`h-3.5 w-3.5 shrink-0 stroke-[2.5] transition-transform ${
                isLowClean
                  ? 'fill-[#FF5E3A] text-[#2B3A42] scale-110'
                  : cleanTrend === 'up'
                  ? 'fill-[#51CF66] text-[#2B3A42] scale-115'
                  : 'fill-[#20C997] text-[#2B3A42]'
              }`}
            />
            <div
              className="relative h-3 w-32 overflow-hidden rounded-full border-2 border-[#2B3A42] bg-[#FFFDF7] shadow-[2px_2px_0_rgba(43,58,66,0.2)]"
              style={{
                boxShadow:
                  cleanTrend === 'up'
                    ? '0 0 8px rgba(81, 207, 102, 0.75)'
                    : cleanTrend === 'down'
                    ? '0 0 8px rgba(255, 94, 58, 0.75)'
                    : undefined,
              }}
            >
              <div
                className="relative h-full rounded-full transition-[width] duration-100"
                style={{ width: `${cleanPct}%`, background: cleanBarGradient }}
              >
                <div className="pointer-events-none absolute inset-x-1 top-0.5 h-0.5 rounded-full bg-white/45" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Prep Phase Header + 8s Burning Fuse Countdown (shown until firing starts) */}
      {hud.phase === 'aiming' && hud.fireCountdown <= 0 && (
        <div className="flex flex-col items-center gap-1.5">
          <div
            className={`hud-card flex w-60 flex-col gap-1 px-3 py-1.5 sm:w-72 ${
              hud.prepTimeLeft <= 2.5 ? 'animate-alert-shake border-[#FF5E3A]' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs font-black text-[#2B3A42]">
              <span className="inline-flex items-center gap-1 tracking-wider">
                <span className="inline-block h-2 w-2 rounded-full bg-[#FF5E3A]" />
                准备阶段
              </span>
              <span
                className={`tabular-nums ${
                  hud.prepTimeLeft <= 2.5 ? 'text-[#E03131]' : 'text-[#435763]'
                }`}
              >
                {hud.prepTimeLeft.toFixed(1)}s
              </span>
            </div>

            {/* 8s Burning Fuse Track */}
            <div className="relative h-2.5 w-full overflow-visible rounded-full border-2 border-[#2B3A42] bg-[#E9ECEF]">
              {/* Last-3s tick mark at 37.5% (3.0s / 8.0s) */}
              <div
                className="pointer-events-none absolute -top-1 bottom-[-4px] z-10 w-0.5 bg-[#FFE800] shadow-[0_0_0_1px_#2B3A42]"
                style={{ left: '37.5%' }}
                title="最后3秒警戒线"
              />
              <div
                className="relative h-full rounded-full transition-[width] duration-75"
                style={{
                  width: `${Math.max(
                    0,
                    Math.min(100, (hud.prepTimeLeft / Math.max(0.1, hud.prepDuration)) * 100)
                  )}%`,
                  background:
                    hud.prepTimeLeft <= 2.5
                      ? 'repeating-linear-gradient(45deg, #E03131 0 6px, #FF922B 6px 12px)'
                      : 'repeating-linear-gradient(45deg, #D97706 0 6px, #FFD43B 6px 12px)',
                }}
              >
                {hud.prepTimeLeft > 0.05 && (
                  <div
                    className="animate-liquid-tip pointer-events-none absolute -right-2 top-1/2 h-4 w-4 -translate-y-1/2 rounded-full"
                    style={{
                      background:
                        'radial-gradient(circle, #FFFFFF 0%, #FFE800 40%, #FF5E3A 75%, rgba(255,94,58,0) 100%)',
                      boxShadow: '0 0 10px 2px rgba(255, 94, 58, 0.85)',
                    }}
                  />
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-1.5">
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

            {hud.prepStatusLabel && (
              <span className="animate-alert-shake border-2 border-[#2B3A42] bg-[#FFF4E6] px-2.5 py-0.5 text-xs font-black text-[#D9480F] shadow-[2px_2px_0_#2B3A42]">
                {hud.prepStatusLabel}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Status Alert Tags during aiming AND playing */}
      {(hud.phase === 'aiming' || hud.phase === 'playing') && (
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          {hud.isOldLegend ? (
            <div className="animate-alert-shake inline-flex items-center gap-1 border-2 border-[#2B3A42] bg-[#FFE800] px-2.5 py-0.5 text-xs font-black text-[#2B3A42] shadow-[2px_2px_0_#2B3A42]">
              <AlertTriangle className="h-3.5 w-3.5 text-[#FF5E3A]" />
              老骥伏枥
            </div>
          ) : hud.isMorningWood ? (
            <div className="animate-alert-shake inline-flex items-center gap-1 border-2 border-[#2B3A42] bg-[#FF5E3A] px-2.5 py-0.5 text-xs font-black text-white shadow-[2px_2px_0_#2B3A42]">
              <AlertTriangle className="h-3.5 w-3.5" />
              陈伯高压
            </div>
          ) : null}

          {hud.env.traits
            .filter((t) => t !== 'MORNING_WOOD' && !(hud.isOldLegend && t === 'BIFURCATION'))
            .map((trait) => (
              <span
                key={trait}
                className="border-2 border-[#2B3A42] bg-[#FFFDF7] px-2 py-0.5 text-xs font-bold shadow-[2px_2px_0_rgba(43,58,66,0.18)]"
                style={{ color: TRAIT_META[trait].color }}
              >
                {TRAIT_META[trait].short}
              </span>
            ))}

          {hud.env.diseases.map((dId) => {
            const dMeta = DISEASE_CATALOG[dId];
            return (
              <span
                key={dId}
                className="inline-flex items-center gap-1 border-2 border-[#2B3A42] bg-[#FFF5F5] px-2 py-0.5 text-xs font-black shadow-[2px_2px_0_rgba(43,58,66,0.18)]"
                style={{ color: dMeta.color }}
              >
                <Stethoscope className="h-3 w-3 shrink-0" />
                {dMeta.short}
              </span>
            );
          })}

          {hud.isFreezingEnv && (
            <span className="inline-flex items-center gap-1 border-2 border-[#2B3A42] bg-[#D0EBFF] px-2 py-0.5 text-xs font-black text-[#1864AB]">
              <Snowflake className="h-3 w-3" />
              极寒结冰
            </span>
          )}

          {hud.isShivering && (
            <span className="animate-alert-shake inline-flex items-center gap-1 border-2 border-[#2B3A42] bg-[#74C0FC] px-2 py-0.5 text-xs font-black text-[#2B3A42]">
              打颤中!
            </span>
          )}

          {hud.isGhostScare && (
            <span className="animate-alert-shake inline-flex items-center gap-1 border-2 border-[#2B3A42] bg-[#2B3A42] px-2.5 py-0.5 text-xs font-black text-[#FFE800]">
              <Ghost className="h-3.5 w-3.5" />
              窗外有鬼!
            </span>
          )}

          {hud.ceilingWarnRatio > 0.25 && (
            <span className="animate-alert-shake inline-flex items-center gap-1 border-2 border-[#2B3A42] bg-[#FFE800] px-2 py-0.5 text-xs font-black text-[#2B3A42]">
              <Zap className="h-3 w-3 text-[#FF5E3A]" />
              漏电预警
            </span>
          )}

          {hud.phase === 'playing' &&
            hud.openingPenaltyRatio > 0.05 &&
            hud.prepStatusLabel && (
              <span className="animate-alert-shake inline-flex items-center gap-1 border-2 border-[#2B3A42] bg-[#FFF4E6] px-2.5 py-0.5 text-xs font-black text-[#D9480F]">
                {hud.prepStatusLabel}
              </span>
            )}

          {hud.needStepForward && (
            <span className="animate-alert-shake inline-flex items-center gap-1 border-2 border-[#2B3A42] bg-[#FFD43B] px-2.5 py-0.5 text-xs font-black text-[#2B3A42] shadow-[2px_2px_0_#2B3A42]">
              压力见底 · 往前凑!
            </span>
          )}

          {hud.squeezeActive && (
            <span className="inline-flex items-center gap-1 border-2 border-[#2B3A42] bg-[#FFE800] px-2 py-0.5 text-xs font-black text-[#2B3A42]">
              加压冲刺!
            </span>
          )}

          {hud.isSilentZone && (
            <span className="inline-flex items-center gap-1 border-2 border-[#2B3A42] bg-[#E6FCF5] px-2 py-0.5 text-xs font-black text-[#099268]">
              静音消音
            </span>
          )}

          {hud.bullseyeStreak >= 15 && (
            <span className="inline-flex items-center gap-1 border-2 border-[#2B3A42] bg-[#FFF9DB] px-2 py-0.5 text-xs font-black text-[#D97706]">
              靶心 x{Math.min(2.5, 1 + Math.floor(hud.bullseyeStreak / 15) * 0.25).toFixed(2)}
            </span>
          )}

          {hud.orbitHeight > 0.15 && (
            <span className="border-2 border-[#2B3A42] bg-[#2B3A42] px-2 py-0.5 text-xs font-black text-[#FFE800]">
              失重 +{hud.orbitHeight}m
            </span>
          )}
        </div>
      )}

      {/* Frameless Exaggerated Devil May Cry-style Rank Typography (C / B / A / S / SS / SSS) */}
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
            <div className="pointer-events-none fixed right-4 top-24 z-20 flex flex-col items-end sm:right-7 sm:top-24 portrait:top-36">
              <div
                key={hud.styleRank}
                className="animate-dmc-pop flex flex-col items-center"
                style={{ transform: 'rotate(-8deg)' }}
              >
                <ComicStampText
                  text={meta.rank}
                  fill={meta.color}
                  fontSize={86}
                  strokeWidth={14}
                  shadowX={6}
                  shadowY={6}
                  letterSpacing={-2}
                  className="h-20 w-auto sm:h-24 md:h-28"
                />
                <ComicStampText
                  text={meta.title}
                  fill="#FFFFFF"
                  fontSize={22}
                  strokeWidth={6}
                  shadowX={2.5}
                  shadowY={2.5}
                  letterSpacing={1.5}
                  className="-mt-2 h-6 w-auto sm:h-7"
                />
                <div className="mt-1 h-2 w-24 overflow-hidden rounded-full border-2 border-[#2B3A42] bg-white/80">
                  <div
                    className="h-full transition-all duration-75"
                    style={{
                      width: `${Math.max(4, fillPct)}%`,
                      backgroundColor: meta.color,
                    }}
                  />
                </div>
                <ComicStampText
                  text={meta.subtitle}
                  fill={meta.color}
                  fontSize={20}
                  strokeWidth={5.5}
                  shadowX={2}
                  shadowY={2}
                  italic={false}
                  className="mt-0.5 h-6 w-auto"
                />
              </div>
            </div>
          );
        })()}

      {/* Prep Phase Intro ("准备阶段") -> Rapid 1s 3-2-1 Countdown Stamp */}
      {hud.phase === 'aiming' &&
        hud.fireCountdown > 0 &&
        (() => {
          const isPrepTitle = hud.fireCountdown > 1.0;
          const num = Math.max(1, Math.min(3, Math.ceil(hud.fireCountdown * 3)));
          return (
            <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center px-4">
              {isPrepTitle ? (
                <div key="prep-title" className="animate-dmc-pop">
                  <ComicStampText
                    text="准备阶段"
                    fill="#FFE800"
                    fontSize={92}
                    strokeWidth={18}
                    shadowX={8}
                    shadowY={8}
                    letterSpacing={6}
                    className="h-24 w-auto max-w-[92vw] sm:h-36"
                  />
                </div>
              ) : (
                <div key={num} className="animate-dmc-pop">
                  <ComicStampText
                    text={String(num)}
                    fill={num === 1 ? '#FF5E3A' : '#FFE800'}
                    fontSize={132}
                    strokeWidth={22}
                    shadowX={9}
                    shadowY={9}
                    className="h-36 w-auto sm:h-48"
                  />
                </div>
              )}
            </div>
          );
        })()}

      {/* Launch ("发射") Big Comic Stamp right after firing starts */}
      {hud.launchBannerActive && (
        <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center px-4">
          <div key="launch-stamp" className="animate-dmc-pop">
            <ComicStampText
              text="发射"
              fill="#FF5E3A"
              fontSize={118}
              strokeWidth={22}
              shadowX={9}
              shadowY={9}
              letterSpacing={12}
              className="h-32 w-auto max-w-[90vw] sm:h-44"
            />
          </div>
        </div>
      )}
    </div>
  );
}
