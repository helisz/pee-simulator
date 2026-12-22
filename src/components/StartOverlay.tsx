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
} from 'lucide-react';
import type { InputMode } from '../types/game';
import { PaperPins } from './PaperPins';

interface StartOverlayProps {
  walletPoints: number;
  inputMode: InputMode;
  muted: boolean;
  onStart: () => void;
  onOpenLeaderboard: () => void;
  onOpenInputModal: () => void;
  onToggleMute: () => void;
}

const BASE = import.meta.env.BASE_URL || '/';

export function StartOverlay({
  walletPoints,
  inputMode,
  muted,
  onStart,
  onOpenLeaderboard,
  onOpenInputModal,
  onToggleMute,
}: StartOverlayProps) {
  const [menuOpen, setMenuOpen] = useState(false);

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

        <div className="relative">
          <button
            id="btn-home-menu"
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="选项"
            className="hud-card flex h-9 items-center gap-1.5 px-3 text-xs font-black text-[#2B3A42] transition hover:bg-[#FFD43B] sm:h-10 sm:text-sm"
          >
            {menuOpen ? (
              <X className="h-4 w-4" />
            ) : (
              <Menu className="h-4 w-4" />
            )}
            <span>选项</span>
          </button>

          {menuOpen && (
            <div className="paper-sheet absolute right-0 top-12 z-40 flex w-48 flex-col p-1.5">
              <PaperPins size="sm" color="#94a3b8" />

              <button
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
                操作方式说明
              </button>

              <button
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
                type="button"
                onClick={onToggleMute}
                className="flex items-center gap-2 px-3 py-2 text-left text-xs font-black text-[#2B3A42] hover:bg-[#F4F1E6]"
              >
                {muted ? (
                  <VolumeX className="h-4 w-4 text-[#FF5E3A]" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
                {muted ? '开启音效' : '静音'}
              </button>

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

              <a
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

      {/* Center Hero Illustration + Logo + Subtitle */}
      <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center justify-center gap-3 py-2 sm:gap-4">
        <div className="paper-sheet w-full max-w-xl overflow-hidden p-1.5 sm:p-2">
          <PaperPins size="sm" color="#FFD43B" />
          <div className="aspect-[16/9] w-full max-h-[42dvh] overflow-hidden border-2 border-[#2B3A42] bg-[#C1E3D6]">
            <img
              src={`${BASE}assets/home_hero.jpg`}
              alt="黄金抛物线主视觉插画"
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        <div className="flex flex-col items-center gap-1 text-center">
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
      <div className="relative z-10 mx-auto flex w-full max-w-md flex-col gap-2.5 pb-1 sm:gap-3">
        <button
          id="btn-start-game"
          type="button"
          onClick={onStart}
          className="btn-primary flex w-full items-center justify-center gap-2 py-3.5 text-lg font-black sm:py-4 sm:text-xl"
        >
          <Play className="h-5 w-5 fill-current sm:h-6 sm:w-6" />
          开始游戏
        </button>

        <div className="grid grid-cols-2 gap-2.5">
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
