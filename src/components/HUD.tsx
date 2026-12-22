import { useEffect, useRef, useState } from 'react';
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
  Keyboard,
  Smartphone,
  Github,
  Menu,
  X,
  Maximize2,
  Minimize2,
  Stethoscope,
  Heart,
  Coins,
  ShoppingBag,
  Ghost,
} from 'lucide-react';
import type { HudSnapshot, InputMode } from '../types/game';
import { PLANETS, STYLE_RANKS, TRAIT_META } from '../game/constants';
import { DISEASE_CATALOG } from '../game/diseases';
import { PaperPins } from './PaperPins';

interface HUDProps {
  hud: HudSnapshot;
  walletPoints: number;
  inputMode: InputMode;
  onToggleMute: () => void;
  onOpenLeaderboard: () => void;
  onOpenInputModal: () => void;
}

export function HUD({
  hud,
  walletPoints,
  inputMode,
  onToggleMute,
  onOpenLeaderboard,
  onOpenInputModal,
}: HUDProps) {
  const [menuOpen, setMenuOpen] = useState(false);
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
            <span className="hidden border border-[#2B3A42]/35 bg-[#F4F1E6] px-1.5 py-0.5 text-[10px] font-bold sm:inline">
              L{hud.levelId} · {hud.seed}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-semibold text-[#435763] sm:gap-x-2.5 sm:text-xs">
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
        <div className="hidden flex-col items-center gap-1 sm:flex">
          <div className={isDraining ? 'animate-drain-shake' : ''}>
            <div className="relative h-7 w-56 overflow-hidden rounded-full border-[3px] border-[#2B3A42] bg-[#FFFDF7] shadow-[3px_3px_0_rgba(43,58,66,0.22)] md:h-8 md:w-80">
              <div
                className="relative h-full rounded-full transition-[width] duration-75"
                style={{ width: `${volumePct}%`, background: liquidGradient }}
              >
                <div className="pointer-events-none absolute inset-x-1 top-1 h-1.5 rounded-full bg-white/45" />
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
                <span className="inline-flex items-center gap-0.5 text-[11px] font-black text-[#D97706]">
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

        {/* Top-Right: ONLY Fullscreen + Menu Dropdown */}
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
            id="btn-menu-toggle"
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="菜单"
            className="hud-card pointer-events-auto flex h-9 w-9 items-center justify-center transition hover:bg-[#FFD43B] sm:h-10 sm:w-10"
          >
            {menuOpen ? (
              <X className="h-4 w-4 text-[#2B3A42]" />
            ) : (
              <Menu className="h-4 w-4 text-[#2B3A42]" />
            )}
          </button>

          {/* Compact Paper Dropdown Menu */}
          {menuOpen && (
            <div className="paper-sheet pointer-events-auto absolute right-0 top-12 z-40 flex w-48 flex-col p-1.5">
              <PaperPins size="sm" color="#94a3b8" />
              <div className="mb-1 flex items-center justify-between border-b border-[#2B3A42]/20 bg-[#FFF9DB] px-3 py-1.5 text-xs font-black text-[#2B3A42]">
                <span className="inline-flex items-center gap-1">
                  <Coins className="h-3.5 w-3.5 text-[#E67700]" />
                  黄金积分
                </span>
                <span className="tabular-nums text-[#D9480F]">{walletPoints}</span>
              </div>

              <div
                aria-disabled="true"
                className="flex cursor-not-allowed items-center justify-between px-3 py-2 text-left text-xs font-black text-[#64748B] opacity-75"
              >
                <span className="inline-flex items-center gap-2">
                  <ShoppingBag className="h-4 w-4" />
                  积分商店
                </span>
                <span className="border border-[#2B3A42]/30 bg-[#F4F1E6] px-1 py-0.5 text-[9px]">
                  即将到来
                </span>
              </div>

              <button
                id="btn-input-mode"
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenInputModal();
                }}
                className="flex items-center gap-2 px-3 py-2 text-left text-xs font-black text-[#2B3A42] hover:bg-[#F4F1E6]"
              >
                {inputMode === 'touch' ? (
                  <Smartphone className="h-4 w-4" />
                ) : (
                  <Keyboard className="h-4 w-4" />
                )}
                操作模式 ({inputMode === 'touch' ? '触屏' : '键鼠'})
              </button>

              <button
                id="btn-leaderboard"
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenLeaderboard();
                }}
                className="flex items-center gap-2 px-3 py-2 text-left text-xs font-black text-[#2B3A42] hover:bg-[#F4F1E6]"
              >
                <Trophy className="h-4 w-4" />
                历史快照榜单
              </button>

              <button
                id="btn-toggle-mute"
                type="button"
                onClick={() => {
                  onToggleMute();
                }}
                className="flex items-center gap-2 px-3 py-2 text-left text-xs font-black text-[#2B3A42] hover:bg-[#F4F1E6]"
              >
                {hud.muted ? (
                  <VolumeX className="h-4 w-4 text-[#FF5E3A]" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
                {hud.muted ? '开启音效' : '静音'}
              </button>

              <a
                id="link-github"
                href="https://github.com/helisz/pee-simulator"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2 border-t border-[#2B3A42]/20 px-3 py-2 text-left text-xs font-black text-[#2B3A42] hover:bg-[#FFD43B]/40"
              >
                <Github className="h-4 w-4" />
                GitHub 仓库
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Rounded Liquid Progress Bar + bottom-left xxxx pts */}
      <div className="flex flex-col gap-1 sm:hidden">
        <div className={isDraining ? 'animate-drain-shake' : ''}>
          <div className="relative h-5 w-full overflow-hidden rounded-full border-2 border-[#2B3A42] bg-[#FFFDF7]">
            <div
              className="relative h-full rounded-full transition-[width] duration-75"
              style={{ width: `${volumePct}%`, background: liquidGradient }}
            >
              <div className="pointer-events-none absolute inset-x-1 top-0.5 h-1 rounded-full bg-white/45" />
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
              <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-[#D97706]">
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
                className="border-2 border-[#2B3A42] bg-[#FFFDF7] px-2 py-0.5 text-[11px] font-bold shadow-[2px_2px_0_rgba(43,58,66,0.18)]"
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
                className="inline-flex items-center gap-1 border-2 border-[#2B3A42] bg-[#FFF5F5] px-2 py-0.5 text-[11px] font-black shadow-[2px_2px_0_rgba(43,58,66,0.18)]"
                style={{ color: dMeta.color }}
              >
                <Stethoscope className="h-3 w-3 shrink-0" />
                {dMeta.short}
              </span>
            );
          })}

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

          {hud.isGhostScare && (
            <span className="animate-alert-shake inline-flex items-center gap-1 border-2 border-[#2B3A42] bg-[#2B3A42] px-2.5 py-0.5 text-[11px] font-black text-[#FFE800]">
              <Ghost className="h-3.5 w-3.5" />
              窗外有鬼!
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
                <div
                  className="text-6xl font-black italic leading-none tracking-tighter sm:text-7xl md:text-8xl"
                  style={{
                    color: meta.color,
                    WebkitTextStroke: '3px #2B3A42',
                    textShadow: '4px 4px 0 #2B3A42',
                  }}
                >
                  {meta.rank}
                </div>
                <div
                  className="-mt-1 text-xs font-black italic uppercase tracking-widest sm:text-sm"
                  style={{
                    color: '#FFFFFF',
                    WebkitTextStroke: '1px #2B3A42',
                    textShadow: '2px 2px 0 #2B3A42',
                  }}
                >
                  {meta.title}
                </div>
                <div className="mt-1.5 h-2 w-24 overflow-hidden rounded-full border-2 border-[#2B3A42] bg-white/80">
                  <div
                    className="h-full transition-all duration-75"
                    style={{
                      width: `${Math.max(4, fillPct)}%`,
                      backgroundColor: meta.color,
                    }}
                  />
                </div>
                <div
                  className="mt-0.5 text-[11px] font-black"
                  style={{
                    color: meta.color,
                    WebkitTextStroke: '0.6px #2B3A42',
                    textShadow: '1.5px 1.5px 0 #2B3A42',
                  }}
                >
                  {meta.subtitle}
                </div>
              </div>
            </div>
          );
        })()}

      {/* Rapid 1s 3-2-1 Pre-Fire Countdown Stamp */}
      {hud.phase === 'aiming' &&
        hud.fireCountdown > 0 &&
        (() => {
          const num = Math.max(1, Math.min(3, Math.ceil(hud.fireCountdown * 3)));
          return (
            <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center">
              <div
                key={num}
                className="animate-dmc-pop text-8xl font-black italic leading-none sm:text-9xl"
                style={{
                  color: num === 1 ? '#FF5E3A' : '#FFE800',
                  WebkitTextStroke: '4px #2B3A42',
                  textShadow: '6px 6px 0 #2B3A42',
                }}
              >
                {num}
              </div>
            </div>
          );
        })()}
    </div>
  );
}
