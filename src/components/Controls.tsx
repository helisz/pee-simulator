import { useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent } from 'react';
import { Play } from 'lucide-react';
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
  isMorningWood,
  onBeginFiring,
  onMoveChange,
  onAimChange,
  onAimRelease,
}: ControlsProps) {
  const isAiming = phase === 'aiming';
  const isPlaying = phase === 'playing';
  const isTouch = inputMode === 'touch';

  // Floating dynamic left joystick (spawns wherever user presses on left half)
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

  // ---- Left Half Dynamic Joystick Handlers (active during 'aiming' & 'playing') ----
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

  // ---- Right Half Vertical Drag Aim Handlers (active during 'aiming' & 'playing') ----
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

  const pitchPct =
    ((pitchDeg - WORLD.minPitchDeg) / (WORLD.maxPitchDeg - WORLD.minPitchDeg)) * 100;

  return (
    <div className="pointer-events-none fixed inset-0 z-20">
      {/* Left Half: Floating Virtual Joystick Zone */}
      <div
        id="left-joystick-zone"
        onPointerDown={handleLeftDown}
        onPointerMove={handleLeftMove}
        onPointerUp={handleLeftUp}
        onPointerCancel={handleLeftUp}
        className="pointer-events-auto fixed inset-y-20 left-0 w-1/2 touch-none"
      />

      {/* Dynamic Floating Joystick Graphic (only visible while dragging) */}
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

      {/* Right Half: Full-height Touch/Drag Pitch Adjustment Zone */}
      <div
        id="right-aim-zone"
        onPointerDown={handleRightDown}
        onPointerMove={handleRightMove}
        onPointerUp={handleRightUp}
        onPointerCancel={handleRightUp}
        className="pointer-events-auto fixed inset-y-20 right-0 w-1/2 touch-none"
      />

      {/* Left-Middle Start Firing Button (only during 'aiming' paused phase) */}
      {isAiming && (
        <div className="pointer-events-none fixed inset-y-0 left-4 z-30 flex items-center sm:left-8">
          <button
            id="btn-begin-firing"
            type="button"
            onClick={onBeginFiring}
            className="btn-primary pointer-events-auto flex flex-col items-center gap-1 rounded-3xl px-6 py-4 text-center shadow-lg"
          >
            <span className="flex items-center gap-2 text-lg font-black">
              <Play className="h-5 w-5 fill-current" />
              开始发射
            </span>
            {!isTouch && (
              <span className="rounded-full bg-[#2B3A42] px-2.5 py-0.5 text-[11px] font-bold text-[#FFD43B]">
                空格 Space
              </span>
            )}
          </button>
        </div>
      )}

      {/* Bottom Compact Mode-Matched Pill & Live Angle Gauge */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 flex items-end justify-between p-3 sm:p-5">
        <span className="rounded-full border border-[#2B3A42]/30 bg-white/80 px-3 py-1 text-[11px] font-bold text-[#2B3A42] shadow-sm backdrop-blur-sm">
          {isTouch ? '左屏拖动走位' : 'WASD 走位'}
        </span>

        <div className="flex items-center gap-2.5 rounded-2xl border-2 border-[#2B3A42] bg-white/85 px-3 py-2 shadow-sm backdrop-blur-sm">
          <div className="flex h-12 w-2.5 flex-col justify-end overflow-hidden rounded-full border border-[#2B3A42] bg-[#E8F1EE]">
            <div
              className={`w-full transition-all duration-75 ${
                isMorningWood ? 'bg-[#FF5E3A]' : 'bg-[#FFD43B]'
              }`}
              style={{ height: `${Math.max(4, Math.min(100, pitchPct))}%` }}
            />
          </div>
          <div className="flex flex-col text-right">
            <span className="text-sm font-black tabular-nums leading-none text-[#2B3A42]">
              {pitchDeg}°
            </span>
            <span className="mt-0.5 text-[10px] font-bold text-[#435763]">
              {isTouch ? '右屏上下拖' : '按住上下拖'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
