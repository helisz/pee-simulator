import type { DiseaseId, LevelConfig, PlanetId, TraitId } from '../types/game';
import { PLANETS } from './constants';
import {
  ALL_DISEASE_IDS,
  MILD_DISEASE_IDS,
  PATHOLOGICAL_DISEASE_IDS,
} from './diseases';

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

function pickUniqueFromPool(
  pool: DiseaseId[],
  exclude: Set<DiseaseId>,
  rng: () => number
): DiseaseId | null {
  const avail = pool.filter((id) => !exclude.has(id));
  if (avail.length === 0) return null;
  const chosen = avail[Math.floor(rng() * avail.length)];
  exclude.add(chosen);
  return chosen;
}

function rollLevelDiseases(
  levelId: number,
  rng: () => number
): { systemDiseases: DiseaseId[]; diseaseChoices: DiseaseId[] } {
  if (levelId < 2) {
    return { systemDiseases: [], diseaseChoices: [] };
  }

  // Smooth system disease count curve:
  // L2:   0 system diseases (only the 1 mild chosen disease!)
  // L3:   0..1 (35% chance of 1 mild)
  // L4-5: 0..1 (65% chance of 1)
  // L6-7: 1 (always 1)
  // L8+:  1..2 (50% 1, 50% 2)
  let sysCount = 0;
  if (levelId === 2) {
    sysCount = 0;
  } else if (levelId === 3) {
    sysCount = rng() < 0.35 ? 1 : 0;
  } else if (levelId <= 5) {
    sysCount = rng() < 0.65 ? 1 : 0;
  } else if (levelId <= 7) {
    sysCount = 1;
  } else {
    sysCount = rng() < 0.5 ? 1 : 2;
  }

  const used = new Set<DiseaseId>();
  const systemDiseases: DiseaseId[] = [];

  for (let i = 0; i < sysCount; i++) {
    const preferPathological =
      levelId <= 3 ? false : levelId <= 5 ? rng() < 0.45 : rng() < 0.78;
    const primaryPool = preferPathological
      ? PATHOLOGICAL_DISEASE_IDS
      : MILD_DISEASE_IDS;
    const picked =
      pickUniqueFromPool(primaryPool, used, rng) ??
      pickUniqueFromPool(ALL_DISEASE_IDS, used, rng);
    if (picked) systemDiseases.push(picked);
  }

  // Roll 3 distinct candidate diseases for the mandatory 3-pick-1 selection
  const diseaseChoices: DiseaseId[] = [];
  for (let i = 0; i < 3; i++) {
    let pool: DiseaseId[];
    if (levelId === 2) {
      // L2: all 3 choices are mild physiological conditions for a gentle intro
      pool = MILD_DISEASE_IDS;
    } else if (levelId === 3) {
      // L3: 2 mild + 1 pathological
      pool = i < 2 ? MILD_DISEASE_IDS : PATHOLOGICAL_DISEASE_IDS;
    } else if (levelId <= 5) {
      // L4-L5: 1 mild + 2 pathological
      pool = i === 0 ? MILD_DISEASE_IDS : PATHOLOGICAL_DISEASE_IDS;
    } else {
      // L6+: mostly pathological
      pool = rng() < 0.8 ? PATHOLOGICAL_DISEASE_IDS : MILD_DISEASE_IDS;
    }
    const picked =
      pickUniqueFromPool(pool, used, rng) ??
      pickUniqueFromPool(ALL_DISEASE_IDS, used, rng);
    if (picked) diseaseChoices.push(picked);
  }

  return { systemDiseases, diseaseChoices };
}

export function generateLevel(levelId: number, seed?: string): LevelConfig {
  const finalSeed = seed ?? generateSeed();
  const rng = createRng(finalSeed);

  // Smooth planet ramp: L2 stays on Earth/Mars (no heavy 2.52g Jupiter shock right away)
  const planetPool: PlanetId[] =
    levelId <= 2 ? ['Earth', 'Mars'] : PLANET_LIST;
  const planetPick = planetPool[Math.floor(rng() * planetPool.length)];
  const planet = PLANETS[planetPick];

  const [tMin, tMax] = planet.tempRange;
  // Keep L2-L3 above freezing so ice slip doesn't ambush early players
  const safeMin = levelId <= 3 ? Math.max(4, tMin) : tMin;
  const temperature = Math.round(safeMin + rng() * Math.max(4, tMax - safeMin));

  const age = Math.round(18 + rng() * 67); // 18..85

  // Smooth trait ramp:
  // L2: 0 random traits (focus cleanly on learning 1 mild disease)
  // L3: at most 1 light trait at reduced odds
  // L4+: full trait pool at slightly gentler odds
  const traits: TraitId[] = [];
  if (levelId >= 3) {
    const scale = levelId === 3 ? 0.45 : levelId <= 5 ? 0.75 : 1.0;
    const morningWoodChance =
      age >= 60 ? 0 : Math.max(0, 0.6 * (1 - (age - 18) / 42)) * scale;
    if (rng() < morningWoodChance) traits.push('MORNING_WOOD');
    if (rng() < 0.16 * scale) traits.push('DRUNK_SWAY');
    if (rng() < 0.22 * scale) traits.push('STRONG_WIND');
    if (rng() < 0.2 * scale) traits.push('SEAT_DOWN');
    // Cap L3 to at most 1 trait
    if (levelId === 3 && traits.length > 1) {
      traits.length = 1;
    }
  }

  const windMag = traits.includes('STRONG_WIND')
    ? 1.6 + rng() * 1.6
    : rng() * (levelId <= 2 ? 0.4 : 0.65);
  const windDir = rng() > 0.5 ? 1 : -1;
  const windSpeed = Number((windMag * windDir).toFixed(1));

  const { systemDiseases, diseaseChoices } = rollLevelDiseases(levelId, rng);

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
      diseases: [...systemDiseases],
      systemDiseases,
      diseaseChoices,
      selectedDisease: null,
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
      diseases: [],
      systemDiseases: [],
      diseaseChoices: [],
      selectedDisease: null,
    },
  };
}
