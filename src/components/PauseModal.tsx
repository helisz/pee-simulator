import {
  Play,
  RotateCcw,
  Keyboard,
  Smartphone,
  Trophy,
  Volume2,
  VolumeX,
  ShoppingBag,
  Home,
  Github,
  Coins,
  Pause,
} from 'lucide-react';
import type { InputMode } from '../types/game';
import { PaperPins } from './PaperPins';

interface PauseModalProps {
  walletPoints: number;
  inputMode: InputMode;
  muted: boolean;
  levelId: number;
  onResume: () => void;
  onRestart: () => void;
  onOpenInputModal: () => void;
  onOpenLeaderboard: () => void;
  onToggleMute: () => void;
  onReturnHome: () => void;
}

export function PauseModal({
  walletPoints,
  inputMode,
  muted,
  levelId,
  onResume,
  onRestart,
  onOpenInputModal,
  onOpenLeaderboard,
  onToggleMute,
  onReturnHome,
}: PauseModalProps) {
  return (
    <div
      id="pause-modal-backdrop"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#2B3A42]/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="游戏暂停"
    >
      <div className="paper-sheet modal-landscape-compact relative flex w-full max-w-md flex-col gap-4 p-5 sm:p-6">
        <PaperPins size="md" color="#FFD43B" />

        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b-2 border-[#2B3A42]/20 pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center border-2 border-[#2B3A42] bg-[#FFD43B] shadow-[2px_2px_0_#2B3A42]">
              <Pause className="h-5 w-5 text-[#2B3A42]" />
            </span>
            <div className="flex flex-col gap-0.5">
              <h2 className="text-xl font-black leading-tight text-[#2B3A42]">
                暂停中
              </h2>
              <p className="text-xs font-bold text-[#64748B]">
                Level {levelId} · 按 ESC 继续
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 border-2 border-[#2B3A42] bg-[#FFF9DB] px-2.5 py-1.5 text-xs font-black text-[#2B3A42] shadow-[2px_2px_0_rgba(43,58,66,0.2)]">
            <Coins className="h-4 w-4 text-[#E67700]" />
            <span>黄金积分</span>
            <span className="tabular-nums text-[#D9480F]">{walletPoints}</span>
          </div>
        </div>

        {/* Primary Resume & Restart */}
        <div className="grid grid-cols-2 gap-3">
          <button
            id="btn-pause-resume"
            type="button"
            onClick={onResume}
            className="btn-paper flex items-center justify-center gap-2 bg-[#FFD43B] py-2.5 text-sm font-black text-[#2B3A42] hover:bg-[#FFE066]"
          >
            <Play className="h-4 w-4 fill-[#2B3A42]" />
            继续游戏
          </button>

          <button
            id="btn-pause-restart"
            type="button"
            onClick={onRestart}
            className="btn-paper flex items-center justify-center gap-2 bg-[#FFFDF7] py-2.5 text-sm font-black text-[#2B3A42] hover:bg-[#F4F1E6]"
          >
            <RotateCcw className="h-4 w-4" />
            重新开始本关
          </button>
        </div>

        {/* Menu Actions Grid */}
        <div className="modal-landscape-grid grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            id="btn-pause-input-mode"
            type="button"
            onClick={onOpenInputModal}
            className="btn-paper flex items-center gap-2 bg-[#FFFDF7] px-3 py-2.5 text-left text-xs font-black text-[#2B3A42] hover:bg-[#F4F1E6]"
          >
            {inputMode === 'touch' ? (
              <Smartphone className="h-4 w-4 shrink-0" />
            ) : (
              <Keyboard className="h-4 w-4 shrink-0" />
            )}
            <span>操作方式说明</span>
          </button>

          <button
            id="btn-pause-leaderboard"
            type="button"
            onClick={onOpenLeaderboard}
            className="btn-paper flex items-center gap-2 bg-[#FFFDF7] px-3 py-2.5 text-left text-xs font-black text-[#2B3A42] hover:bg-[#F4F1E6]"
          >
            <Trophy className="h-4 w-4 shrink-0" />
            <span>历史快照榜单</span>
          </button>

          <button
            id="btn-pause-mute"
            type="button"
            onClick={onToggleMute}
            className="btn-paper flex items-center gap-2 bg-[#FFFDF7] px-3 py-2.5 text-left text-xs font-black text-[#2B3A42] hover:bg-[#F4F1E6]"
          >
            {muted ? (
              <VolumeX className="h-4 w-4 shrink-0 text-[#FF5E3A]" />
            ) : (
              <Volume2 className="h-4 w-4 shrink-0" />
            )}
            <span>{muted ? '开启音效' : '静音'}</span>
          </button>

          <div
            aria-disabled="true"
            className="flex cursor-not-allowed items-center justify-between border-2 border-[#2B3A42]/35 bg-[#F4F1E6] px-3 py-2.5 text-left text-xs font-black text-[#64748B] opacity-80"
          >
            <span className="inline-flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 shrink-0" />
              积分商店
            </span>
            <span className="border border-[#2B3A42]/30 bg-white px-1.5 py-0.5 text-xs">
              即将到来
            </span>
          </div>

          <button
            id="btn-pause-home"
            type="button"
            onClick={onReturnHome}
            className="btn-paper flex items-center gap-2 bg-[#FFF5F5] px-3 py-2.5 text-left text-xs font-black text-[#C92A2A] hover:bg-[#FFE3E3]"
          >
            <Home className="h-4 w-4 shrink-0" />
            <span>返回主界面</span>
          </button>

          <a
            id="link-pause-github"
            href="https://github.com/helisz/pee-simulator"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-paper flex items-center gap-2 bg-[#FFFDF7] px-3 py-2.5 text-left text-xs font-black text-[#2B3A42] hover:bg-[#FFD43B]/40"
          >
            <Github className="h-4 w-4 shrink-0" />
            <span>GitHub 仓库</span>
          </a>
        </div>
      </div>
    </div>
  );
}
