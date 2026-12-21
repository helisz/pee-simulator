import { Keyboard, Smartphone, ArrowLeftRight, Check } from 'lucide-react';
import type { InputMode } from '../types/game';
import { PaperPins } from './PaperPins';

interface InputModeModalProps {
  inputMode: InputMode;
  onSwitchMode: (mode: InputMode) => void;
  onClose: () => void;
}

export function InputModeModal({
  inputMode,
  onSwitchMode,
  onClose,
}: InputModeModalProps) {
  const isTouch = inputMode === 'touch';
  const otherMode: InputMode = isTouch ? 'keyboard' : 'touch';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B3A42]/50 p-2.5 backdrop-blur-[2px] sm:p-4">
      <div className="paper-sheet modal-sheet-fit modal-landscape-grid flex w-full max-w-md flex-col gap-3.5 p-5 text-center sm:p-6">
        <PaperPins size="md" color="#94a3b8" />

        {/* Left column on mobile landscape: badge + title + actions */}
        <div className="flex flex-col items-center gap-2.5">
          <div className="inline-flex items-center gap-1.5 border-2 border-[#2B3A42] bg-[#FFD43B] px-2.5 py-0.5 text-[11px] font-black text-[#2B3A42]">
            {isTouch ? (
              <Smartphone className="h-3.5 w-3.5" />
            ) : (
              <Keyboard className="h-3.5 w-3.5" />
            )}
            {isTouch ? '已识别为触屏设备' : '已识别为键鼠设备'}
          </div>
          <h2 className="modal-landscape-compact-title text-2xl font-black text-[#2B3A42]">
            操作方式说明
          </h2>

          {/* Actions move under title in landscape 2-column mode */}
          <div className="hidden w-full flex-col gap-2 pt-1 max-md:landscape:flex [@media(orientation:landscape)_and_(max-height:540px)]:flex">
            <button
              type="button"
              onClick={onClose}
              className="btn-primary flex w-full items-center justify-center gap-1.5 py-2 text-sm font-black"
            >
              <Check className="h-4 w-4" />
              知道了，开始吧
            </button>
            <button
              type="button"
              onClick={() => onSwitchMode(otherMode)}
              className="btn-secondary flex w-full items-center justify-center gap-1.5 py-1.5 text-xs font-black"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              {isTouch ? '切换为键鼠操作' : '切换为触屏操作'}
            </button>
          </div>
        </div>

        {/* Right column on mobile landscape: 3 compact rows */}
        <div className="grid grid-cols-1 gap-2 text-left">
          <div className="modal-landscape-tight flex items-center gap-2.5 border-2 border-[#2B3A42] bg-[#F4F1E6] px-3 py-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[#2B3A42] bg-[#FFFDF7] text-xs font-black">
              左
            </span>
            <div className="min-w-0">
              <div className="text-xs font-black text-[#2B3A42] sm:text-sm">
                {isTouch ? '左半屏任意位置拖动走位' : 'WASD / 方向键走位'}
              </div>
              <div className="modal-landscape-hide-sub text-[11px] font-semibold text-[#435763]">
                {isTouch
                  ? '准备阶段也可调距离，按住生成浮动摇杆'
                  : '准备阶段也可前后移动，寻找甜点距离'}
              </div>
            </div>
          </div>

          <div className="modal-landscape-tight flex items-center gap-2.5 border-2 border-[#2B3A42] bg-[#F4F1E6] px-3 py-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[#2B3A42] bg-[#FFFDF7] text-xs font-black">
              右
            </span>
            <div className="min-w-0">
              <div className="text-xs font-black text-[#2B3A42] sm:text-sm">
                {isTouch ? '右半屏上下拖动定角 / 压枪' : '右半屏按住鼠标上下拖动定角'}
              </div>
              <div className="modal-landscape-hide-sub text-[11px] font-semibold text-[#435763]">
                {isTouch
                  ? '手电筒随角度实时旋转，松手锁定'
                  : '不悬停跟随，按住上下拖才变，松手锁定'}
              </div>
            </div>
          </div>

          <div className="modal-landscape-tight flex items-center gap-2.5 border-2 border-[#2B3A42] bg-[#F4F1E6] px-3 py-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center border-2 border-[#2B3A42] bg-[#FFD43B] text-xs font-black">
              射
            </span>
            <div className="min-w-0">
              <div className="text-xs font-black text-[#2B3A42] sm:text-sm">
                {isTouch ? '点击左下角「开始发射」按钮' : '按空格键 / 点击「开始发射」'}
              </div>
              <div className="modal-landscape-hide-sub text-[11px] font-semibold text-[#435763]">
                排空前尽量多命中水面，冲刺 SSS 评级
              </div>
            </div>
          </div>
        </div>

        {/* Standard stacked actions for desktop & portrait */}
        <div className="flex flex-col gap-2 [@media(orientation:landscape)_and_(max-height:540px)]:hidden">
          <button
            id="btn-confirm-input-mode"
            type="button"
            onClick={onClose}
            className="btn-primary flex w-full items-center justify-center gap-1.5 py-2.5 text-base font-black"
          >
            <Check className="h-5 w-5" />
            知道了，开始吧
          </button>

          <button
            id="btn-switch-input-mode"
            type="button"
            onClick={() => onSwitchMode(otherMode)}
            className="btn-secondary flex w-full items-center justify-center gap-1.5 py-2 text-sm font-black"
          >
            <ArrowLeftRight className="h-4 w-4" />
            {isTouch ? '切换为键鼠操作说明' : '切换为触屏操作说明'}
          </button>
        </div>
      </div>
    </div>
  );
}
