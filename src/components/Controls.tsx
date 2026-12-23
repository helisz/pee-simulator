import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { Play, ArrowUp, ArrowDown, Flame } from 'lucide-react';
import type { GamePhase, InputMode } from '../types/game';
import { WORLD } from '../game/constants';

interface ControlsProps {
  phase: GamePhase;
  inputMode: InputMode;
  pitchDeg: number;
  yawDeg: number;
  isMorningWood: boolean;
  fireCountdown: number;
  squeezeCooldownRatio: number;
  squeezeActive: boolean;
  onBeginFiring: () => void;
  onSqueeze: () => void;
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

const IDLE_JOY: FloatingJoyState = {
  active: false,
  originX: 0,
  originY: 0,
  knobX: 0,
  knobY: 0,
};

export function Controls({
  phase,
  inputMode,
  pitchDeg,
  yawDeg,
  fireCountdown,
  squeezeCooldownRatio,
  squeezeActive,
  onBeginFiring,
  onSqueeze,
  onMoveChange,
  onAimChange,
  onAimRelease,
}: ControlsProps) {
  const isAiming = phase === 'aiming';
  const isPlaying = phase === 'playing';
  const isTouch = inputMode === 'touch';

  // Floating dynamic left joystick
  const [joy, setJoy] = useState<FloatingJoyState>(IDLE_JOY);
  const joyPointerId = useRef<number | null>(null);
  const joyOriginRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const joyMaxR = 46;

  // Right-half vertical drag pitch control
  const aimPointerId = useRef<number | null>(null);
  const aimStartY = useRef(0);
  const aimStartX = useRef(0);
  const aimStartPitch = useRef(pitchDeg);
  const aimStartYaw = useRef(yawDeg);

  const onMoveChangeRef = useRef(onMoveChange);
  const onAimReleaseRef = useRef(onAimRelease);
  onMoveChangeRef.current = onMoveChange;
  onAimReleaseRef.current = onAimRelease;

  const resetAllPointers = useCallback(() => {
    const hadJoy = joyPointerId.current !== null;
    const hadAim = aimPointerId.current !== null;
    joyPointerId.current = null;
    aimPointerId.current = null;
    setJoy(IDLE_JOY);
    if (hadJoy) onMoveChangeRef.current(0, 0);
    if (hadAim) onAimReleaseRef.current();
  }, []);

  // Crucial fix: when phase transitions to gameover/cleared while a finger is still down,
  // the pointer zones unmount without firing pointerup/pointercancel. Always clear stuck pointer IDs.
  useEffect(() => {
    if (phase !== 'aiming' && phase !== 'playing') {
      resetAllPointers();
    }
  }, [phase, resetAllPointers]);

  // Safety net: clear stuck pointers on window blur / visibility change / missed pointerup
  useEffect(() => {
    const handleWinBlur = () => resetAllPointers();
    const handleVisibility = () => {
      if (document.hidden) resetAllPointers();
    };
    window.addEventListener('blur', handleWinBlur);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('blur', handleWinBlur);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [resetAllPointers]);

  if (!isAiming && !isPlaying) return null;

  // ---- Left Half Dynamic Joystick Handlers ----
  const handleLeftDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (joyPointerId.current !== null) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable in synthetic events
    }
    joyPointerId.current = e.pointerId;
    joyOriginRef.current = { x: e.clientX, y: e.clientY };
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
    let dx = e.clientX - joyOriginRef.current.x;
    let dy = e.clientY - joyOriginRef.current.y;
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
    setJoy(IDLE_JOY);
    onMoveChange(0, 0);
  };

  // ---- Right Half Vertical Drag Pitch Handlers ----
  const handleRightDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (aimPointerId.current !== null) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable in synthetic events
    }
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
        onLostPointerCapture={handleLeftUp}
        className="pointer-events-auto fixed bottom-0 left-0 top-20 w-1/2 touch-none portrait:top-[56%]"
      />

      {/* Right Half: Touch/Drag Pitch Zone */}
      <div
        id="right-aim-zone"
        onPointerDown={handleRightDown}
        onPointerMove={handleRightMove}
        onPointerUp={handleRightUp}
        onPointerCancel={handleRightUp}
        onLostPointerCapture={handleRightUp}
        className="pointer-events-auto fixed bottom-0 right-0 top-20 w-1/2 touch-none portrait:top-[56%]"
      />

      {/* Faint Translucent Left Joystick Guide (never blocks touches) */}
      {!joy.active && (
        <div
          aria-hidden
          className="pointer-events-none fixed bottom-12 left-8 z-10 flex h-20 w-20 items-center justify-center rounded-full border-2 border-dashed border-[#2B3A42]/35 bg-[#2B3A42]/[0.05] transition-opacity sm:bottom-14 sm:left-12 portrait:bottom-auto portrait:left-[24%] portrait:top-[76%] portrait:h-22 portrait:w-22 portrait:-translate-x-1/2 portrait:-translate-y-1/2"
        >
          <div className="h-8 w-8 rounded-full border-2 border-[#2B3A42]/30 bg-[#2B3A42]/[0.08]" />
        </div>
      )}

      {/* Faint Translucent Right Up/Down Arrow Guide (wider & chubbier, never blocks touches) */}
      <div
        aria-hidden
        className="pointer-events-none fixed bottom-12 right-10 z-10 flex flex-col items-center justify-center gap-1 rounded-full border-2 border-dashed border-[#2B3A42]/28 bg-[#2B3A42]/[0.04] px-3 py-2.5 opacity-45 sm:bottom-14 sm:right-14 portrait:bottom-auto portrait:left-[76%] portrait:right-auto portrait:top-[76%] portrait:-translate-x-1/2 portrait:-translate-y-1/2 portrait:px-4 portrait:py-3"
      >
        <ArrowUp className="h-8 w-8 stroke-[3.5] text-[#2B3A42]" />
        <div className="h-9 w-2.5 rounded-full border-2 border-dashed border-[#2B3A42]/45 bg-[#2B3A42]/[0.05]" />
        <ArrowDown className="h-8 w-8 stroke-[3.5] text-[#2B3A42]" />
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

      {/* Bottom-Center Large Start Firing Button (only during 'aiming' before 3-2-1) */}
      {isAiming && fireCountdown <= 0 && (
        <div className="pointer-events-none fixed bottom-4 left-1/2 z-30 -translate-x-1/2 sm:bottom-6">
          <button
            id="btn-begin-firing"
            type="button"
            onClick={onBeginFiring}
            className="btn-primary pointer-events-auto flex flex-col items-center gap-1 px-9 py-3.5 text-center sm:px-14 sm:py-4"
          >
            <span className="flex items-center gap-2 text-lg font-black whitespace-nowrap sm:text-xl">
              <Play className="h-5 w-5 fill-current sm:h-6 sm:w-6" />
              开始发射
            </span>
            {!isTouch && (
              <span className="border border-[#2B3A42] bg-[#2B3A42] px-2.5 py-0.5 text-[10px] font-bold text-[#FFD43B]">
                空格 Space
              </span>
            )}
          </button>
        </div>
      )}

      {/* Bottom-Center Squeeze Pressure Boost Button (only during 'playing') */}
      {isPlaying && (
        <div className="pointer-events-none fixed bottom-4 left-1/2 z-30 -translate-x-1/2 sm:bottom-6">
          <button
            id="btn-squeeze-boost"
            type="button"
            disabled={squeezeCooldownRatio > 0}
            onClick={onSqueeze}
            className={`pointer-events-auto relative overflow-hidden border-[2.5px] border-[#2B3A42] px-5 py-2.5 text-center shadow-[3px_3px_0_#2B3A42] transition-transform active:translate-y-0.5 sm:px-7 sm:py-3 ${
              squeezeActive
                ? 'bg-[#FFE800] text-[#2B3A42]'
                : squeezeCooldownRatio > 0
                ? 'cursor-not-allowed bg-[#E9ECEF] text-[#64748B]'
                : 'bg-[#FFD43B] text-[#2B3A42] hover:bg-[#FFE066]'
            }`}
          >
            {squeezeCooldownRatio > 0 && (
              <div
                aria-hidden
                className="pointer-events-none absolute inset-y-0 left-0 bg-[#2B3A42]/15 transition-[width] duration-75"
                style={{ width: `${Math.round(squeezeCooldownRatio * 100)}%` }}
              />
            )}
            <span className="relative z-10 flex items-center justify-center gap-1.5 text-sm font-black whitespace-nowrap sm:text-base">
              <Flame className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" />
              {squeezeActive ? '加压中!' : squeezeCooldownRatio > 0 ? '蓄压冷却' : '挤一挤'}
            </span>
            {!isTouch && (
              <span className="relative z-10 mt-0.5 inline-block border border-[#2B3A42] bg-[#2B3A42] px-2 py-0.5 text-xs font-bold text-[#FFD43B]">
                Space
              </span>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
