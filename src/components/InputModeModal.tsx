import { Keyboard, Smartphone, ArrowLeftRight, Check } from 'lucide-react';
import type { InputMode } from '../types/game';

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2B3A42]/45 p-4 backdrop-blur-[3px]">
      <div className="hud-card flex w-full max-w-md flex-col gap-4 rounded-3xl p-6 text-center">
        {/* Detected Device Pill */}
        <div className="flex flex-col items-center gap-2">
          <div className="inline-flex items-center gap-1.5 rounded-full border-2 border-[#2B3A42] bg-[#FFD43B] px-3 py-1 text-xs font-black text-[#2B3A42]">
            {isTouch ? (
              <Smartphone className="h-3.5 w-3.5" />
            ) : (
              <Keyboard className="h-3.5 w-3.5" />
            )}
            {isTouch ? '已识别为触屏设备' : '已识别为键鼠设备'}
          </div>
          <h2 className="text-2xl font-black text-[#2B3A42]">操作方式说明</h2>
        </div>

        {/* Visual Control Guide for Current Mode */}
        <div className="grid grid-cols-1 gap-2.5 text-left">
          <div className="flex items-center gap-3 rounded-2xl border-2 border-[#2B3A42] bg-[#F4FAF7] px-3.5 py-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#2B3A42] bg-white text-xs font-black">
              左
            </span>
            <div>
              <div className="text-sm font-black text-[#2B3A42]">
                {isTouch ? '左半屏任意位置拖动走位' : 'WASD / 方向键走位'}
              </div>
              <div className="text-xs font-semibold text-[#435763]">
                {isTouch
                  ? '准备阶段也可调距离，手指按住处生成浮动摇杆'
                  : '准备阶段也可前后移动，找到最佳甜点距离'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border-2 border-[#2B3A42] bg-[#F4FAF7] px-3.5 py-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#2B3A42] bg-white text-xs font-black">
              右
            </span>
            <div>
              <div className="text-sm font-black text-[#2B3A42]">
                {isTouch ? '右半屏上下拖动定角 / 压枪' : '右半屏按住鼠标上下拖动定角'}
              </div>
              <div className="text-xs font-semibold text-[#435763]">
                {isTouch
                  ? '手电筒会实时随角度旋转，松手锁定'
                  : '不悬停跟随，按住上下拖才变，松手锁定'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-2xl border-2 border-[#2B3A42] bg-[#F4FAF7] px-3.5 py-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border-2 border-[#2B3A42] bg-[#FFD43B] text-xs font-black">
              射
            </span>
            <div>
              <div className="text-sm font-black text-[#2B3A42]">
                {isTouch ? '点击左中侧「开始发射」按钮' : '按空格键 / 点击「开始发射」'}
              </div>
              <div className="text-xs font-semibold text-[#435763]">
                排空前尽量多命中蓝色水面，冲刺 SSS 评级
              </div>
            </div>
          </div>
        </div>

        {/* Actions: Confirm + Switch Mode */}
        <div className="flex flex-col gap-2">
          <button
            id="btn-confirm-input-mode"
            type="button"
            onClick={onClose}
            className="btn-primary flex w-full items-center justify-center gap-1.5 rounded-2xl py-3 text-base font-black"
          >
            <Check className="h-5 w-5" />
            知道了，开始吧
          </button>

          <button
            id="btn-switch-input-mode"
            type="button"
            onClick={() => onSwitchMode(otherMode)}
            className="btn-secondary flex w-full items-center justify-center gap-1.5 rounded-2xl py-2.5 text-sm font-black"
          >
            <ArrowLeftRight className="h-4 w-4" />
            {isTouch ? '切换为键鼠操作说明' : '切换为触屏操作说明'}
          </button>
        </div>
      </div>
    </div>
  );
}
