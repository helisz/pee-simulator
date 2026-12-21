import { useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { Play, ArrowUp, ArrowDown } from 'lucide-react';
import type { GamePhase, InputMode } from '../types/game';
import { WORLD } from '../game/constants';

interface ControlsProps {
  phase: GamePhase;
  inputMode: InputMode;
  pitchDeg: number;
  yawDeg: number;
  isMorningWood: boolean;
  onBeginFiring: () => void;
  onMoveChange: (mx: number, mz: number) => void;
  onAimChange: (pitchDeg: number, yawDeg?: number, fromTouch?: boolean) => void;
  onAimRelease: () => void;
}

interface FloatingJoyState {
  active: boolean;
  originX: number;
  originY: number;
  knobX: number;
  knobY: number;
}

export function Controls({
  phase,
  inputMode,
  pitchDeg,
  yawDeg,
  onBeginFiring,
  onMoveChange,
  onAimChange,
  onAimRelease,
}: ControlsProps) {
  const isAiming = phase === 'aiming';
  const isPlaying = phase === 'playing';
  const isTouch = inputMode === 'touch';

  // Floating dynamic left joystick
  const [joy, setJoy] = useState<FloatingJoyState>({
    active: false,
    originX: 0,
    originY: 0,
    knobX: 0,
    knobY: 0,
  });
  const joyPointerId = useRef<number | null>(null);
  const joyMaxR = 46;

  // Right-half vertical drag pitch control
  const aimPointerId = useRef<number | null>(null);
  const aimStartY = useRef(0);
  const aimStartX = useRef(0);
  const aimStartPitch = useRef(pitchDeg);
  const aimStartYaw = useRef(yawDeg);

  if (!isAiming && !isPlaying) return null;

  // ---- Left Half Dynamic Joystick Handlers ----
  const handleLeftDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    joyPointerId.current = e.pointerId;
    setJoy({
      active: true,
      originX: e.clientX,
      originY: e.clientY,
      knobX: 0,
      knobY: 0,
    });
    onMoveChange(0, 0);
  };

  const handleLeftMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    let dx = e.clientX - joy.originX;
    let dy = e.clientY - joy.originY;
    const dist = Math.hypot(dx, dy);
    if (dist > joyMaxR) {
      dx = (dx / dist) * joyMaxR;
      dy = (dy / dist) * joyMaxR;
    }
    setJoy((prev) => ({ ...prev, knobX: dx, knobY: dy }));
    onMoveChange(dx / joyMaxR, dy / joyMaxR);
  };

  const handleLeftUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== e.pointerId) return;
    joyPointerId.current = null;
    setJoy((prev) => ({ ...prev, active: false, knobX: 0, knobY: 0 }));
    onMoveChange(0, 0);
  };

  // ---- Right Half Vertical Drag Pitch Handlers ----
  const handleRightDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (aimPointerId.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    aimPointerId.current = e.pointerId;
    aimStartY.current = e.clientY;
    aimStartX.current = e.clientX;
    aimStartPitch.current = pitchDeg;
    aimStartYaw.current = yawDeg;
    onAimChange(pitchDeg, yawDeg, true);
  };

  const handleRightMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (aimPointerId.current !== e.pointerId) return;
    const dy = aimStartY.current - e.clientY;
    const dx = e.clientX - aimStartX.current;
    const nextPitch = Math.max(
      WORLD.minPitchDeg,
      Math.min(WORLD.maxPitchDeg, aimStartPitch.current + dy * 0.35)
    );
    const nextYaw = Math.max(
      WORLD.minYawDeg,
      Math.min(WORLD.maxYawDeg, aimStartYaw.current + dx * 0.12)
    );
    onAimChange(nextPitch, nextYaw, true);
  };

  const handleRightUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (aimPointerId.current !== e.pointerId) return;
    aimPointerId.current = null;
    onAimRelease();
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-20">
      {/* Left Half: Floating Virtual Joystick Zone */}
      <div
        id="left-joystick-zone"
        onPointerDown={handleLeftDown}
        onPointerMove={handleLeftMove}
        onPointerUp={handleLeftUp}
        onPointerCancel={handleLeftUp}
        className="pointer-events-auto fixed bottom-0 left-0 top-20 w-1/2 touch-none portrait:top-[56%]"
      />

      {/* Right Half: Touch/Drag Pitch Zone */}
      <div
        id="right-aim-zone"
        onPointerDown={handleRightDown}
        onPointerMove={handleRightMove}
        onPointerUp={handleRightUp}
        onPointerCancel={handleRightUp}
        className="pointer-events-auto fixed bottom-0 right-0 top-20 w-1/2 touch-none portrait:top-[56%]"
      />

      {/* Faint Translucent Left Joystick Guide (never blocks touches) */}
      {!joy.active && (
        <div
          aria-hidden
          className={`pointer-events-none fixed z-10 flex items-center justify-center rounded-full border-2 border-dashed border-[#2B3A42]/35 bg-[#2B3A42]/[0.05] transition-opacity ${
            isAiming
              ? 'bottom-28 left-8 h-16 w-16 sm:bottom-32 sm:left-10 portrait:bottom-auto portrait:left-[26%] portrait:top-[73%] portrait:h-20 portrait:w-20 portrait:-translate-x-1/2 portrait:-translate-y-1/2'
              : 'bottom-10 left-8 h-20 w-20 sm:bottom-12 sm:left-12 portrait:bottom-auto portrait:left-[26%] portrait:top-[73%] portrait:h-20 portrait:w-20 portrait:-translate-x-1/2 portrait:-translate-y-1/2'
          }`}
        >
          <div className="h-7 w-7 rounded-full border-2 border-[#2B3A42]/30 bg-[#2B3A42]/[0.08]" />
        </div>
      )}

      {/* Faint Translucent Right Up/Down Arrow Guide (never blocks touches) */}
      <div
        aria-hidden
        className="pointer-events-none fixed bottom-12 right-10 z-10 flex flex-col items-center justify-center gap-1 opacity-30 sm:bottom-14 sm:right-14 portrait:bottom-auto portrait:left-[74%] portrait:right-auto portrait:top-[73%] portrait:-translate-x-1/2 portrait:-translate-y-1/2"
      >
        <ArrowUp className="h-6 w-6 stroke-[2.5] text-[#2B3A42]" />
        <div className="h-10 w-1 rounded-full border border-dashed border-[#2B3A42]/60" />
        <ArrowDown className="h-6 w-6 stroke-[2.5] text-[#2B3A42]" />
      </div>

      {/* Dynamic Floating Joystick Graphic (visible only while actively dragging) */}
      {joy.active && (
        <div
          className="pointer-events-none fixed z-30 flex items-center justify-center rounded-full border-2 border-[#2B3A42] bg-white/55 shadow-lg backdrop-blur-sm"
          style={{
            width: joyMaxR * 2 + 24,
            height: joyMaxR * 2 + 24,
            left: joy.originX - (joyMaxR + 12),
            top: joy.originY - (joyMaxR + 12),
          }}
        >
          <div className="pointer-events-none absolute inset-3 rounded-full border border-dashed border-[#2B3A42]/35" />
          <div
            className="h-11 w-11 rounded-full border-2 border-[#2B3A42] bg-[#FFD43B] shadow"
            style={{ transform: `translate(${joy.knobX}px, ${joy.knobY}px)` }}
          />
        </div>
      )}

      {/* Bottom-Left Start Firing Button (only during 'aiming' paused phase) */}
      {isAiming && (
        <div className="pointer-events-none fixed bottom-3 left-3 z-30 sm:bottom-5 sm:left-5">
          <button
            id="btn-begin-firing"
            type="button"
            onClick={onBeginFiring}
            className="btn-primary pointer-events-auto flex flex-col items-center gap-0.5 px-4 py-2.5 text-center sm:px-6 sm:py-3"
          >
            <span className="flex items-center gap-1.5 text-sm font-black sm:text-lg">
              <Play className="h-4 w-4 fill-current sm:h-5 sm:w-5" />
              开始发射
            </span>
            {!isTouch && (
              <span className="border border-[#2B3A42] bg-[#2B3A42] px-2 py-0.5 text-[10px] font-bold text-[#FFD43B]">
                空格 Space
              </span>
            )}
          </button>
        </div>
      )}

      {/* Bottom-Right Frameless Text Hint (strictly <= 50vw, NO background card) */}
      <div className="pointer-events-none fixed bottom-2.5 right-3 z-20 max-w-[48vw] text-right">
        <span className="text-[11px] font-black leading-tight tracking-wide text-[#2B3A42]/75 sm:text-xs">
          {pitchDeg}° · {isTouch ? '左拖走位 / 右上下拖' : 'WASD 走位 / 右侧上下拖'}
        </span>
      </div>
    </div>
  );
}
