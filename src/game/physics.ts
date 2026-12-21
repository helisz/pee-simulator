import { WORLD } from './constants';

export interface UrineParticle {
  active: boolean;
  // Logical 3D position (meters)
  x: number;
  y: number;
  z: number;
  // Previous frame position (for segment-plane anti-tunneling collision)
  prevX: number;
  prevY: number;
  prevZ: number;
  // Velocity vector (m/s)
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  radius: number;
  isMainStream: boolean;
  gravityScale?: number;
}

export interface SplashParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  maxAge: number;
  size: number;
  color: number;
}

/**
 * 2.5D oblique projection (GDD L68-L70)
 * sx = originX + x * 180 + z * 90
 * sy = originY - y * 180 + z * 180 * 0.55
 */
export function project3D(
  x: number,
  y: number,
  z: number,
  originX: number,
  originY: number,
  scale = 1
): { sx: number; sy: number } {
  const ppm = WORLD.pixelsPerMeter * scale;
  const shiftX = WORLD.depthShiftX * scale;
  const sx = originX + x * ppm + z * shiftX;
  const sy = originY - y * ppm + z * ppm * WORLD.depthTilt;
  return { sx, sy };
}

/** Zero-GC cursor-based particle pool (GDD L97-L125, default 800 slots) */
export class ParticlePool {
  pool: UrineParticle[];
  private cursor = 0;

  constructor(size: number = WORLD.maxParticles) {
    this.pool = Array.from({ length: size }, () => ({
      active: false,
      x: 0,
      y: 0,
      z: 0,
      prevX: 0,
      prevY: 0,
      prevZ: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      age: 0,
      maxAge: 4.5,
      radius: 4,
      isMainStream: true,
    }));
  }

  spawn(init: Partial<UrineParticle>): UrineParticle | null {
    for (let i = 0; i < this.pool.length; i++) {
      const idx = (this.cursor + i) % this.pool.length;
      const p = this.pool[idx];
      if (!p.active) {
        p.active = true;
        p.x = init.x ?? 0;
        p.y = init.y ?? 0;
        p.z = init.z ?? 0;
        p.prevX = p.x;
        p.prevY = p.y;
        p.prevZ = p.z;
        p.vx = init.vx ?? 0;
        p.vy = init.vy ?? 0;
        p.vz = init.vz ?? 0;
        p.age = 0;
        p.maxAge = init.maxAge ?? 4.5;
        p.radius = init.radius ?? 4;
        p.isMainStream = init.isMainStream ?? true;
        p.gravityScale = init.gravityScale ?? 1;
        this.cursor = (idx + 1) % this.pool.length;
        return p;
      }
    }
    return null;
  }

  clear(): void {
    for (const p of this.pool) {
      p.active = false;
    }
    this.cursor = 0;
  }
}

export class SplashPool {
  pool: SplashParticle[];
  private cursor = 0;

  constructor(size = 240) {
    this.pool = Array.from({ length: size }, () => ({
      active: false,
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      age: 0,
      maxAge: 0.45,
      size: 3,
      color: 0xffd43b,
    }));
  }

  spawn(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    color: number,
    size = 3,
    maxAge = 0.45
  ): void {
    const idx = this.cursor;
    const s = this.pool[idx];
    s.active = true;
    s.x = x;
    s.y = y;
    s.z = z;
    s.vx = vx;
    s.vy = vy;
    s.vz = vz;
    s.age = 0;
    s.maxAge = maxAge;
    s.size = size;
    s.color = color;
    this.cursor = (idx + 1) % this.pool.length;
  }

  clear(): void {
    for (const s of this.pool) {
      s.active = false;
    }
    this.cursor = 0;
  }
}

export interface EmitterParams {
  volumeRatio: number; // 0..1
  age: number;
  playerPitchDeg: number; // right-hand controlled pitch
  playerYawDeg: number; // right-hand controlled yaw
  isMorningWood: boolean;
  isShivering: boolean;
  hasBifurcation: boolean;
  isDrunk: boolean;
  timeSec: number;
}

export interface LaunchResult {
  vx: number;
  vy: number;
  vz: number;
  speed: number;
  finalPitchDeg: number;
  finalYawDeg: number;
}

/**
 * Core front-section pressure decay curve & emitter velocity (GDD L132-L190)
 */
export function computeLaunchVelocity(
  params: EmitterParams,
  options?: { allowCutoff?: boolean; includeRandomJitter?: boolean }
): LaunchResult | null {
  const {
    volumeRatio,
    age,
    playerPitchDeg,
    playerYawDeg,
    isMorningWood,
    isShivering,
    isDrunk,
    timeSec,
  } = params;

  const allowCutoff = options?.allowCutoff ?? true;
  const includeRandomJitter = options?.includeRandomJitter ?? true;

  // 1. Linear age pressure factor (GDD L162)
  const ageFactor = Math.max(0.45, 1.25 - ((age - 18) / 67) * 0.75);

  // 2. Piecewise volume pressure curve (GDD L165-L174)
  let curve = 0.55;
  if (volumeRatio > 0.85) {
    curve = 1.0 + ((volumeRatio - 0.85) / 0.15) * 0.35;
  } else if (volumeRatio >= 0.15) {
    curve = 0.55 + ((volumeRatio - 0.15) / 0.7) * 0.45;
  } else {
    curve = 0.18 + (volumeRatio / 0.15) * 0.37;
    // Ending drip cutoff
    if (allowCutoff && Math.sin(timeSec * 22) > 0.2) {
      return null;
    }
  }

  // 3. Final speed & angles (GDD L177-L189) — slightly gentler morning wood boost for fairer play
  const morningBoost = isMorningWood ? 1.42 : 1.0;
  const speed = 3.6 * ageFactor * curve * morningBoost;

  const shiverOffset = isShivering ? Math.sin(timeSec * 48) * 12 : 0;
  const drunkOffset = isDrunk ? Math.sin(timeSec * 2.6) * 6.5 : 0;
  const drunkYawOffset = isDrunk ? Math.cos(timeSec * 2.1) * 5.0 : 0;
  const ageJitter =
    includeRandomJitter && age >= 65 ? (Math.random() - 0.5) * 5.0 : 0;

  const finalPitchDeg = Math.max(
    -25,
    Math.min(78, playerPitchDeg + shiverOffset + drunkOffset + ageJitter)
  );
  const finalYawDeg = playerYawDeg + shiverOffset * 0.5 + drunkYawOffset;

  const finalPitchRad = (finalPitchDeg * Math.PI) / 180;
  const finalYawRad = (finalYawDeg * Math.PI) / 180;

  return {
    vx: speed * Math.cos(finalPitchRad) * Math.cos(finalYawRad),
    vy: speed * Math.sin(finalPitchRad),
    vz: speed * Math.cos(finalPitchRad) * Math.sin(finalYawRad),
    speed,
    finalPitchDeg,
    finalYawDeg,
  };
}

/**
 * Semi-implicit Euler physics step (GDD L198-L216)
 */
export function stepPhysics(
  pool: ParticlePool,
  dt: number,
  gravity: number,
  windZ: number
): void {
  for (const p of pool.pool) {
    if (!p.active) continue;
    p.prevX = p.x;
    p.prevY = p.y;
    p.prevZ = p.z;

    // External forces: scale gravity & wind smoothly (0 = straight jet, 1 = full parabola)
    const gScale = p.gravityScale ?? 1;
    p.vy -= gravity * gScale * dt;
    p.vz += windZ * 0.35 * gScale * dt;

    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.z += p.vz * dt;
    p.age += dt;

    if (p.age > p.maxAge || p.y < -0.1 || p.x > 6.5 || p.x < -1.0) {
      p.active = false;
    }
  }
}

export function stepSplashes(pool: SplashPool, dt: number, gravity: number): void {
  for (const s of pool.pool) {
    if (!s.active) continue;
    s.vy -= gravity * 0.65 * dt;
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.z += s.vz * dt;
    s.age += dt;
    if (s.age >= s.maxAge || s.y < 0) {
      s.active = false;
    }
  }
}

export function isInsideEllipse(
  x: number,
  z: number,
  cx: number,
  cz: number,
  rx: number,
  rz: number
): boolean {
  const dx = (x - cx) / rx;
  const dz = (z - cz) / rz;
  return dx * dx + dz * dz <= 1.0;
}

/**
 * Predict trajectory dots without allocating into the pool (GDD L230)
 */
export function predictTrajectory(
  originX: number,
  originY: number,
  originZ: number,
  params: EmitterParams,
  gravity: number,
  windZ: number,
  steps = 22,
  stepDt = 0.04
): Array<{ x: number; y: number; z: number }> {
  const launch = computeLaunchVelocity(params, {
    allowCutoff: false,
    includeRandomJitter: false,
  });
  if (!launch) return [];

  const points: Array<{ x: number; y: number; z: number }> = [];
  let x = originX;
  let y = originY;
  let z = originZ;
  let vx = launch.vx;
  let vy = launch.vy;
  let vz = launch.vz;

  for (let i = 0; i < steps; i++) {
    vy -= gravity * stepDt;
    vz += windZ * 0.35 * stepDt;
    x += vx * stepDt;
    y += vy * stepDt;
    z += vz * stepDt;
    if (y < 0 || y > WORLD.ceilingY + 0.1 || x > WORLD.toiletTankX + 0.4) break;
    points.push({ x, y, z });
  }
  return points;
}
