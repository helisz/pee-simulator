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

  // System random count scales gently with level:
  // L2-L3: 0..1 (50% 0, 50% 1)
  // L4-L6: 1 (always 1)
  // L7+:   1..2 (50% 1, 50% 2)
  let sysCount = 0;
  if (levelId <= 3) {
    sysCount = rng() < 0.5 ? 0 : 1;
  } else if (levelId <= 6) {
    sysCount = 1;
  } else {
    sysCount = rng() < 0.5 ? 1 : 2;
  }

  const used = new Set<DiseaseId>();
  const systemDiseases: DiseaseId[] = [];

  for (let i = 0; i < sysCount; i++) {
    // Early levels (L2-L3) prioritize mild physiological conditions;
    // L4-L6 mix mild & pathological; L7+ favor pathological conditions.
    const preferPathological =
      levelId <= 3 ? rng() < 0.2 : levelId <= 6 ? rng() < 0.65 : rng() < 0.85;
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
    if (levelId <= 3) {
      // L2-L3: 2 mild + 1 pathological (or all mild if mild pool has slots)
      pool = i < 2 ? MILD_DISEASE_IDS : PATHOLOGICAL_DISEASE_IDS;
    } else if (levelId <= 6) {
      // L4-L6: 1 mild + 2 pathological
      pool = i === 0 ? MILD_DISEASE_IDS : PATHOLOGICAL_DISEASE_IDS;
    } else {
      // L7+: mostly pathological
      pool = rng() < 0.82 ? PATHOLOGICAL_DISEASE_IDS : MILD_DISEASE_IDS;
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

  const planetPick = PLANET_LIST[Math.floor(rng() * PLANET_LIST.length)];
  const planet = PLANETS[planetPick];

  const [tMin, tMax] = planet.tempRange;
  const temperature = Math.round(tMin + rng() * (tMax - tMin));

  const age = Math.round(18 + rng() * 67); // 18..85

  const traits: TraitId[] = [];
  // Elderly (age >= 60) never get morning wood; younger players have a higher chance (72% at 18 -> 0% at 60)
  const morningWoodChance = age >= 60 ? 0 : Math.max(0, 0.72 * (1 - (age - 18) / 42));
  if (rng() < morningWoodChance) traits.push('MORNING_WOOD');
  if (rng() < 0.22) traits.push('DRUNK_SWAY');
  if (rng() < 0.3) traits.push('STRONG_WIND');
  if (rng() < 0.28) traits.push('SEAT_DOWN');

  const windMag = traits.includes('STRONG_WIND')
    ? 2.2 + rng() * 2.2
    : rng() * 0.9;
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
