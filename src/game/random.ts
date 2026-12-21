import type { LevelConfig, PlanetId, TraitId } from '../types/game';
import { PLANETS } from './constants';

// Avoid zero-gravity / ultra-low-gravity planets (Moon 0.16g, Asteroid 0.05g)
const PLANET_LIST: PlanetId[] = ['Earth', 'Mars', 'Jupiter'];

export function generateSeed(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

function hashSeed(seed: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Deterministic PRNG (mulberry32) */
export function createRng(seed: string): () => number {
  let a = hashSeed(seed);
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateLevel(levelId: number, seed?: string): LevelConfig {
  const finalSeed = seed ?? generateSeed();
  const rng = createRng(finalSeed);

  const planetPick = PLANET_LIST[Math.floor(rng() * PLANET_LIST.length)];
  const planet = PLANETS[planetPick];

  const [tMin, tMax] = planet.tempRange;
  const temperature = Math.round(tMin + rng() * (tMax - tMin));

  const age = Math.round(18 + rng() * 67); // 18..85

  const traits: TraitId[] = [];
  // Elderly (age >= 60) never get morning wood; younger players have a higher chance (72% at 18 -> 0% at 60)
  const morningWoodChance = age >= 60 ? 0 : Math.max(0, 0.72 * (1 - (age - 18) / 42));
  if (rng() < morningWoodChance) traits.push('MORNING_WOOD');
  if (rng() < 0.28) {
    traits.push('BIFURCATION');
  }
  if (rng() < 0.22) traits.push('DRUNK_SWAY');
  if (rng() < 0.3) traits.push('STRONG_WIND');
  if (rng() < 0.28) traits.push('SEAT_DOWN');

  const windMag = traits.includes('STRONG_WIND')
    ? 2.2 + rng() * 2.2
    : rng() * 0.9;
  const windDir = rng() > 0.5 ? 1 : -1;
  const windSpeed = Number((windMag * windDir).toFixed(1));

  return {
    levelId,
    seed: finalSeed,
    env: {
      planet: planet.id,
      gravity: planet.gravity,
      gravityG: planet.gravityG,
      temperature,
      windSpeed,
      age,
      traits,
    },
  };
}

export function createStarterLevel(): LevelConfig {
  return {
    levelId: 1,
    seed: 'ARC001',
    env: {
      planet: 'Earth',
      gravity: PLANETS.Earth.gravity,
      gravityG: PLANETS.Earth.gravityG,
      temperature: 22,
      windSpeed: 0.3,
      age: 26,
      traits: [],
    },
  };
}
