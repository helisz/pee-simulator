import type { DiseaseId } from '../types/game';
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
  isGhostScared?: boolean;
  hasBifurcation: boolean;
  isDrunk: boolean;
  diseases?: DiseaseId[];
  pressureBoost?: number; // >= 1 during squeeze boost
  openingJitterDeg?: number; // decaying opening inaccuracy from prep urgency status
  timeSec: number;
}

export interface DiseasePhysicsModifiers {
  speedMult: number;
  pitchOffset: number;
  yawOffset: number;
  scatterDeg: number;
  bifurcate: boolean;
  blocked: boolean;
  dripThreshold: number;
  radiusScale: number;
  isDarkUrine: boolean;
}

export function evaluateDiseaseModifiers(
  diseases: DiseaseId[] | undefined,
  volumeRatio: number,
  timeSec: number
): DiseasePhysicsModifiers {
  const mod: DiseasePhysicsModifiers = {
    speedMult: 1,
    pitchOffset: 0,
    yawOffset: 0,
    scatterDeg: 0,
    bifurcate: false,
    blocked: false,
    dripThreshold: 0.15,
    radiusScale: 1,
    isDarkUrine: false,
  };

  if (!diseases || diseases.length === 0) return mod;

  for (const d of diseases) {
    switch (d) {
      case 'MORNING_ADHESION':
        if (volumeRatio > 0.78) {
          mod.bifurcate = true;
          mod.yawOffset += 3.2;
        }
        break;
      case 'POST_EJAC_RESIDUE':
        if (volumeRatio > 0.74) {
          mod.bifurcate = true;
          mod.scatterDeg += 2.2;
        }
        break;
      case 'DEHYDRATION':
        mod.speedMult *= 0.88;
        mod.dripThreshold = Math.max(mod.dripThreshold, 0.21);
        mod.isDarkUrine = true;
        break;
      case 'OVERFULL_BLADDER':
        if (volumeRatio > 0.85) {
          mod.speedMult *= 1.16;
        } else {
          mod.speedMult *= 0.95 + Math.sin(timeSec * 3.2) * 0.08;
        }
        break;
      case 'PROLONGED_SITTING':
        mod.speedMult *= 0.94;
        mod.yawOffset += 2.4;
        break;
      case 'URETHRITIS':
        mod.bifurcate = true;
        mod.scatterDeg += 2.0;
        if (Math.sin(timeSec * 7.0) > 0.86) {
          mod.pitchOffset += Math.sin(timeSec * 32) * 3.2;
        }
        break;
      case 'URETHRAL_STRICTURE':
        mod.speedMult *= 0.82;
        mod.bifurcate = true;
        mod.radiusScale = Math.min(mod.radiusScale, 0.78);
        break;
      case 'MEATAL_CYST': {
        const cycle = timeSec % 2.8;
        if (cycle < 0.4) {
          mod.yawOffset += 5.0;
          mod.pitchOffset += 2.8;
          mod.bifurcate = true;
        } else if (cycle < 0.65) {
          mod.bifurcate = true;
        }
        break;
      }
      case 'URETHRAL_STONE': {
        const cycle = timeSec % 3.2;
        if (cycle < 0.26) {
          mod.blocked = true;
        } else if (cycle < 0.62) {
          mod.yawOffset -= 5.5;
          mod.pitchOffset += 3.0;
          mod.bifurcate = true;
        }
        break;
      }
      case 'PROSTATITIS':
        mod.speedMult *= 0.86;
        mod.scatterDeg += 1.9;
        mod.bifurcate = true;
        break;
      case 'BPH':
        mod.speedMult *= 0.8;
        mod.dripThreshold = Math.max(mod.dripThreshold, 0.24);
        mod.radiusScale = Math.min(mod.radiusScale, 0.8);
        break;
      case 'PHIMOSIS':
        mod.scatterDeg += 3.8;
        mod.bifurcate = true;
        break;
      case 'BALANITIS':
        mod.pitchOffset += Math.sin(timeSec * 2.0) * 2.8;
        mod.yawOffset += Math.cos(timeSec * 1.7) * 3.4;
        break;
      case 'HYPOSPADIAS':
        mod.pitchOffset -= 7.5;
        mod.yawOffset += 2.0;
        break;
      case 'NEUROGENIC_BLADDER':
        mod.speedMult *= 0.84;
        if (timeSec % 1.8 < 0.18) {
          mod.blocked = true;
        }
        break;
    }
  }

  // Keep stacked diseases playable instead of collapsing velocity to zero
  mod.speedMult = Math.max(0.68, Math.min(1.32, mod.speedMult));
  mod.scatterDeg = Math.min(5.2, mod.scatterDeg);
  return mod;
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
    isGhostScared,
    isDrunk,
    diseases,
    pressureBoost = 1,
    openingJitterDeg = 0,
    timeSec,
  } = params;

  const allowCutoff = options?.allowCutoff ?? true;
  const includeRandomJitter = options?.includeRandomJitter ?? true;
  const dMod = evaluateDiseaseModifiers(diseases, volumeRatio, timeSec);

  if (allowCutoff && dMod.blocked) {
    return null;
  }

  // 1. Linear age pressure factor (GDD L162)
  const ageFactor = Math.max(0.55, 1.22 - ((age - 18) / 67) * 0.65);

  // 2. Piecewise volume pressure curve (GDD L165-L174)
  const dripCut = dMod.dripThreshold;
  let curve = 0.55;
  if (volumeRatio > 0.85) {
    curve = 1.0 + ((volumeRatio - 0.85) / 0.15) * 0.35;
  } else if (volumeRatio >= dripCut) {
    curve = 0.58 + ((volumeRatio - dripCut) / Math.max(0.1, 0.85 - dripCut)) * 0.42;
  } else {
    curve = 0.22 + (volumeRatio / Math.max(0.05, dripCut)) * 0.36;
    // Ending drip cutoff (suppressed while actively squeezing to rescue tail!)
    if (allowCutoff && pressureBoost <= 1.02 && Math.sin(timeSec * 22) > 0.2) {
      return null;
    }
  }

  // 3. Final speed & angles (GDD L177-L189) — softened jitter & scatter for fairer overall difficulty
  const morningBoost = isMorningWood ? 1.35 : 1.0;
  const speed = 3.6 * ageFactor * curve * morningBoost * dMod.speedMult * pressureBoost;

  const shiverOffset = isShivering ? Math.sin(timeSec * 44) * 7.5 : 0;
  const ghostPitch = isGhostScared ? Math.sin(timeSec * 28) * 6.5 : 0;
  const ghostYaw = isGhostScared ? Math.cos(timeSec * 24) * 4.5 : 0;
  const drunkOffset = isDrunk ? Math.sin(timeSec * 2.4) * 4.2 : 0;
  const drunkYawOffset = isDrunk ? Math.cos(timeSec * 2.0) * 3.2 : 0;
  const squeezeWobblePitch =
    pressureBoost > 1.02 ? Math.sin(timeSec * 31) * 2.2 : 0;
  const squeezeWobbleYaw =
    pressureBoost > 1.02 ? Math.cos(timeSec * 27) * 1.6 : 0;
  const openingPitch =
    openingJitterDeg > 0.05
      ? Math.sin(timeSec * 14.5) * openingJitterDeg +
        (includeRandomJitter ? (Math.random() - 0.5) * openingJitterDeg * 0.6 : 0)
      : 0;
  const openingYaw =
    openingJitterDeg > 0.05
      ? Math.cos(timeSec * 11.2) * openingJitterDeg * 0.85 +
        (includeRandomJitter ? (Math.random() - 0.5) * openingJitterDeg * 0.6 : 0)
      : 0;
  const ageJitter =
    includeRandomJitter && age >= 65 ? (Math.random() - 0.5) * 3.0 : 0;
  const scatterPitch =
    includeRandomJitter && dMod.scatterDeg > 0
      ? (Math.random() - 0.5) * 1.4 * dMod.scatterDeg
      : 0;
  const scatterYaw =
    includeRandomJitter && dMod.scatterDeg > 0
      ? (Math.random() - 0.5) * 1.5 * dMod.scatterDeg
      : 0;

  const finalPitchDeg = Math.max(
    -25,
    Math.min(
      78,
      playerPitchDeg +
        shiverOffset +
        ghostPitch +
        drunkOffset +
        squeezeWobblePitch +
        openingPitch +
        ageJitter +
        dMod.pitchOffset +
        scatterPitch
    )
  );
  const finalYawDeg =
    playerYawDeg +
    shiverOffset * 0.5 +
    ghostYaw +
    drunkYawOffset +
    squeezeWobbleYaw +
    openingYaw +
    dMod.yawOffset +
    scatterYaw;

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
  stepDt = 0.04,
  gravityScale = 1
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
    const prevX = x;
    const prevY = y;
    const prevZ = z;
    vy -= gravity * gravityScale * stepDt;
    vz += windZ * 0.35 * gravityScale * stepDt;
    x += vx * stepDt;
    y += vy * stepDt;
    z += vz * stepDt;

    // Truncate at ceiling
    if (y > WORLD.ceilingY) break;
    // Truncate at upright toilet lid / tank front face
    if (prevX <= WORLD.toiletLidX && x > WORLD.toiletLidX) {
      const denom = x - prevX;
      const t = denom > 0.0001 ? (WORLD.toiletLidX - prevX) / denom : 0;
      const hitY = prevY + (y - prevY) * t;
      const hitZ = prevZ + (z - prevZ) * t;
      if (
        hitY >= WORLD.toiletRimY &&
        hitY <= WORLD.toiletLidMaxY &&
        Math.abs(hitZ - WORLD.toiletCenterZ) <= WORLD.toiletLidHalfZ
      ) {
        points.push({ x: WORLD.toiletLidX, y: hitY, z: hitZ });
        break;
      }
    }
    // Truncate at back wall or right wall
    if (prevZ >= WORLD.backWallZ && z < WORLD.backWallZ && y > 0) {
      const denom = prevZ - z;
      const t = denom > 0.0001 ? (prevZ - WORLD.backWallZ) / denom : 0;
      points.push({
        x: prevX + (x - prevX) * t,
        y: prevY + (y - prevY) * t,
        z: WORLD.backWallZ,
      });
      break;
    }
    if (prevX <= WORLD.rightWallX && x > WORLD.rightWallX && y > 0) {
      const denom = x - prevX;
      const t = denom > 0.0001 ? (WORLD.rightWallX - prevX) / denom : 0;
      points.push({
        x: WORLD.rightWallX,
        y: prevY + (y - prevY) * t,
        z: prevZ + (z - prevZ) * t,
      });
      break;
    }
    // Truncate at toilet water plane if descending into bowl zone
    if (prevY >= WORLD.toiletWaterY && y < WORLD.toiletWaterY) {
      const denom = prevY - y;
      const t = denom > 0.0001 ? (prevY - WORLD.toiletWaterY) / denom : 0;
      const hitX = prevX + (x - prevX) * t;
      const hitZ = prevZ + (z - prevZ) * t;
      if (
        isInsideEllipse(
          hitX,
          hitZ,
          WORLD.toiletCenterX,
          WORLD.toiletCenterZ,
          WORLD.toiletRimRx,
          WORLD.toiletRimRz
        )
      ) {
        points.push({ x: hitX, y: WORLD.toiletWaterY, z: hitZ });
        break;
      }
    }
    // Truncate at floor
    if (y < 0) break;

    points.push({ x, y, z });
  }
  return points;
}
