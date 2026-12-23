import { useState } from 'react';
import {
  Play,
  Trophy,
  Coins,
  Menu,
  X,
  Keyboard,
  Smartphone,
  Volume2,
  VolumeX,
  Github,
  ShoppingBag,
  BookOpen,
  RefreshCw,
  Music,
  Vibrate,
  VibrateOff,
} from 'lucide-react';
import type { InputMode } from '../types/game';
import { PaperPins } from './PaperPins';

interface StartOverlayProps {
  walletPoints: number;
  inputMode: InputMode;
  muted: boolean;
  musicMuted: boolean;
  vibrationEnabled: boolean;
  onStart: () => void;
  onOpenLeaderboard: () => void;
  onOpenInputModal: () => void;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onToggleVibration: () => void;
}

const BASE = import.meta.env.BASE_URL || '/';

export function StartOverlay({
  walletPoints,
  inputMode,
  muted,
  musicMuted,
  vibrationEnabled,
  onStart,
  onOpenLeaderboard,
  onOpenInputModal,
  onToggleMute,
  onToggleMusic,
  onToggleVibration,
}: StartOverlayProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const handleForceRefresh = async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((key) => caches.delete(key)));
      }
      if ('serviceWorker' in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        await Promise.all(registrations.map((reg) => reg.unregister()));
      }
    } catch {
      // Ignore cache API errors and still force reload below
    }
    const url = new URL(window.location.href);
    url.searchParams.set('_r', Date.now().toString());
    window.location.replace(url.toString());
  };

  return (
    <div className="fixed inset-0 z-30 flex flex-col justify-between bg-[#E4F1EC] p-3 sm:p-5">
      {/* Subtle tiled backdrop accent */}
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 opacity-35"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(43,58,66,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(43,58,66,0.08) 1px, transparent 1px)',
          backgroundSize: '36px 36px',
        }}
      />

      {/* Top Bar: Left = Golden Points, Right = Options Menu */}
      <div className="relative z-20 flex items-start justify-between">
        <div className="hud-card flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2">
          <PaperPins size="sm" color="#cbd5e1" />
          <Coins className="h-4 w-4 text-[#E67700]" />
          <span className="text-xs font-black text-[#2B3A42] sm:text-sm">
            黄金积分
          </span>
          <span className="text-sm font-black tabular-nums text-[#D9480F] sm:text-base">
            {walletPoints}
          </span>
        </div>

        <div className="relative flex items-center gap-1.5">
          <button
            id="btn-home-refresh"
            type="button"
            onClick={() => void handleForceRefresh()}
            disabled={refreshing}
            aria-label="清空缓存并刷新"
            title="清空缓存并刷新"
            className="hud-card flex h-9 items-center justify-center px-2.5 text-[#2B3A42] transition hover:bg-[#F4F1E6] disabled:opacity-60 sm:h-10 sm:px-3"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`}
            />
          </button>

          <button
            id="btn-home-menu"
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="菜单"
            className="hud-card flex h-9 items-center gap-1.5 px-3 text-xs font-black text-[#2B3A42] transition hover:bg-[#FFD43B] sm:h-10 sm:text-sm"
          >
            <Menu className="h-4 w-4" />
            <span>菜单</span>
          </button>
        </div>
      </div>

      {/* Centered Home Menu Modal (matches in-game PauseModal) */}
      {menuOpen && (
        <div
          id="home-menu-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B3A42]/50 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="主界面菜单"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="paper-sheet modal-landscape-compact relative flex w-full max-w-md flex-col gap-4 p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <PaperPins size="md" color="#FFD43B" />

            <div className="flex items-center justify-between gap-3 border-b-2 border-[#2B3A42]/20 pb-4">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center border-2 border-[#2B3A42] bg-[#FFD43B] shadow-[2px_2px_0_#2B3A42]">
                  <Menu className="h-5 w-5 text-[#2B3A42]" />
                </span>
                <h2 className="text-xl font-black leading-tight text-[#2B3A42]">
                  菜单
                </h2>
              </div>

              <button
                id="btn-home-menu-close"
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="关闭菜单"
                className="border-2 border-[#2B3A42] bg-[#F4F1E6] p-1.5 hover:bg-[#FFD43B]"
              >
                <X className="h-4 w-4 text-[#2B3A42]" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenInputModal();
                }}
                className="btn-paper flex h-11 w-full items-center justify-center gap-2 bg-[#FFFDF7] px-3 text-sm font-black text-[#2B3A42] hover:bg-[#F4F1E6]"
              >
                {inputMode === 'touch' ? (
                  <Smartphone className="h-4 w-4 shrink-0" />
                ) : (
                  <Keyboard className="h-4 w-4 shrink-0" />
                )}
                <span>操作说明</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenLeaderboard();
                }}
                className="btn-paper flex h-11 w-full items-center justify-center gap-2 bg-[#FFFDF7] px-3 text-sm font-black text-[#2B3A42] hover:bg-[#F4F1E6]"
              >
                <Trophy className="h-4 w-4 shrink-0" />
                <span>历史榜单</span>
              </button>

              <button
                type="button"
                onClick={onToggleMute}
                className="btn-paper flex h-11 w-full items-center justify-center gap-2 bg-[#FFFDF7] px-3 text-sm font-black text-[#2B3A42] hover:bg-[#F4F1E6]"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4 shrink-0 text-[#FF5E3A]" />
                ) : (
                  <Volume2 className="h-4 w-4 shrink-0" />
                )}
                <span>{muted ? '开启音效' : '音效静音'}</span>
              </button>

              <button
                id="btn-home-music"
                type="button"
                onClick={onToggleMusic}
                className="btn-paper flex h-11 w-full items-center justify-center gap-2 bg-[#FFFDF7] px-3 text-sm font-black text-[#2B3A42] hover:bg-[#F4F1E6]"
              >
                {musicMuted ? (
                  <Music className="h-4 w-4 shrink-0 text-[#FF5E3A]" />
                ) : (
                  <Music className="h-4 w-4 shrink-0" />
                )}
                <span>{musicMuted ? '开启音乐' : '关闭音乐'}</span>
              </button>

              <button
                id="btn-home-vibration"
                type="button"
                onClick={onToggleVibration}
                className="btn-paper col-span-2 flex h-11 w-full items-center justify-center gap-2 bg-[#FFFDF7] px-3 text-sm font-black text-[#2B3A42] hover:bg-[#F4F1E6]"
              >
                {vibrationEnabled ? (
                  <Vibrate className="h-4 w-4 shrink-0" />
                ) : (
                  <VibrateOff className="h-4 w-4 shrink-0 text-[#FF5E3A]" />
                )}
                <span>{vibrationEnabled ? '关闭震动' : '开启震动'}</span>
              </button>

              <div
                aria-disabled="true"
                className="col-span-2 flex h-11 w-full cursor-not-allowed items-center justify-center gap-2 border-2 border-[#2B3A42]/35 bg-[#F4F1E6] px-3 text-sm font-black text-[#64748B] opacity-80"
              >
                <ShoppingBag className="h-4 w-4 shrink-0" />
                <span>积分商店</span>
                <span className="border border-[#2B3A42]/30 bg-white px-1.5 py-0.5 text-xs">
                  即将到来
                </span>
              </div>

              <a
                href="https://github.com/helisz/pee-simulator"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
                className="btn-paper col-span-2 flex h-11 w-full items-center justify-center gap-2 bg-[#FFFDF7] px-3 text-sm font-black text-[#2B3A42] hover:bg-[#FFD43B]/40"
              >
                <Github className="h-4 w-4 shrink-0" />
                <span>GitHub 仓库</span>
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Center Hero Illustration + Logo + Subtitle */}
      <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center justify-center gap-4 py-2">
        <div className="paper-sheet w-fit overflow-hidden p-2">
          <PaperPins size="sm" color="#FFD43B" />
          <div className="aspect-square h-[36dvh] max-h-80 w-auto overflow-hidden border-2 border-[#2B3A42] bg-[#C1E3D6] sm:h-[40dvh]">
            <img
              src={`${BASE}assets/home_hero.webp`}
              alt="黄金抛物线主视觉插画"
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        <div className="flex flex-col items-center gap-1.5 text-center">
          <h1
            className="modal-landscape-compact-hero text-4xl font-black tracking-tight text-[#2B3A42] sm:text-6xl"
            style={{ textShadow: '4px 4px 0 #FFD43B' }}
          >
            黄金抛物线
          </h1>
          <p className="text-xs font-bold tracking-wider text-[#435763] sm:text-sm">
            在引力与风速之间，画出最优雅的弧线
          </p>
        </div>
      </div>

      {/* Bottom Action Area: Row 1 = Start (Yellow), Row 2 = Controls + Leaderboard (White) */}
      <div className="relative z-10 mx-auto flex w-full max-w-md flex-col gap-3 pb-[max(1.75rem,env(safe-area-inset-bottom))] sm:pb-10">
        <div
          id="app-version-info"
          className="text-center text-[10px] font-semibold tracking-wide text-[#435763]/80 sm:text-xs"
        >
          版本 {__APP_BUILD_TIME__}
        </div>
        <button
          id="btn-start-game"
          type="button"
          onClick={onStart}
          className="btn-primary flex w-full items-center justify-center gap-2 py-3.5 text-lg font-black sm:py-4 sm:text-xl"
        >
          <Play className="h-5 w-5 fill-current sm:h-6 sm:w-6" />
          开始游戏
        </button>

        <div className="grid grid-cols-2 gap-3">
          <button
            id="btn-home-controls"
            type="button"
            onClick={onOpenInputModal}
            className="btn-secondary flex items-center justify-center gap-1.5 py-2.5 text-xs font-black sm:py-3 sm:text-sm"
          >
            <BookOpen className="h-4 w-4" />
            操作方式说明
          </button>
          <button
            id="btn-open-records"
            type="button"
            onClick={onOpenLeaderboard}
            className="btn-secondary flex items-center justify-center gap-1.5 py-2.5 text-xs font-black sm:py-3 sm:text-sm"
          >
            <Trophy className="h-4 w-4" />
            榜单
          </button>
        </div>
      </div>
    </div>
  );
}
