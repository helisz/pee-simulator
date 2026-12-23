export type PlanetId = 'Earth' | 'Moon' | 'Mars' | 'Jupiter' | 'Asteroid';

export type TraitId =
  | 'MORNING_WOOD'
  | 'BIFURCATION'
  | 'DRUNK_SWAY'
  | 'STRONG_WIND'
  | 'SEAT_DOWN';

export type DiseaseId =
  | 'MORNING_ADHESION'
  | 'POST_EJAC_RESIDUE'
  | 'DEHYDRATION'
  | 'OVERFULL_BLADDER'
  | 'PROLONGED_SITTING'
  | 'URETHRITIS'
  | 'URETHRAL_STRICTURE'
  | 'MEATAL_CYST'
  | 'URETHRAL_STONE'
  | 'PROSTATITIS'
  | 'BPH'
  | 'PHIMOSIS'
  | 'BALANITIS'
  | 'HYPOSPADIAS'
  | 'NEUROGENIC_BLADDER';

export type DiseaseCategory = 'mild' | 'pathological';

export interface DiseaseMeta {
  id: DiseaseId;
  name: string;
  short: string;
  category: DiseaseCategory;
  color: string;
  effectDesc: string;
  symptoms: string;
  treatment: string;
}

export type StyleRank = 'NONE' | 'F' | 'C' | 'B' | 'A' | 'S' | 'SS' | 'SSS';

export type PrepStatusId = 'URGENT_BLADDER' | 'LEG_TREMOR' | 'RUSH_JITTER';

export type InputMode = 'keyboard' | 'touch';

export type GamePhase = 'title' | 'aiming' | 'playing' | 'cleared' | 'gameover';

export type GameOverReason =
  | 'SLIP_AND_FALL'
  | 'FLOOD_ALERT'
  | 'CEILING_BREACH'
  | 'STALL_TIMEOUT'
  | 'ORBIT_ESCAPE';

export type HitType =
  | 'water'
  | 'innerWall'
  | 'rim'
  | 'lid'
  | 'wall'
  | 'floor'
  | 'ceiling'
  | 'lamp';

export interface EnvSnapshot {
  planet: PlanetId;
  gravity: number; // m/s²
  gravityG: number; // relative to Earth 1.0g
  temperature: number; // °C (-25 ~ 38)
  windSpeed: number; // m/s (-4 ~ 4)
  age: number; // 18 ~ 85
  traits: TraitId[];
  diseases: DiseaseId[]; // all active diseases (system + chosen)
  systemDiseases: DiseaseId[]; // 0..2 system-rolled diseases
  diseaseChoices: DiseaseId[]; // 3 candidates for 3-pick-1 (level >= 2)
  selectedDisease: DiseaseId | null;
}

export interface LevelConfig {
  levelId: number;
  seed: string;
  env: EnvSnapshot;
}

export interface FloorDecal {
  id: number;
  x: number;
  z: number;
  radius: number;
  state: 'liquid' | 'ice';
  freezeProgress: number; // 0..1
}

export interface RimStain {
  id: number;
  x: number;
  z: number;
  radius: number;
}

export interface SurfaceStain {
  id: number;
  x: number;
  y: number;
  z: number;
  radius: number;
  surface: 'lid' | 'wall';
}

export interface LevelRecord {
  levelId: number;
  seed: string;
  highScore: number;
  accuracy: number; // 0..100
  achievedAt: string;
  envSnapshot: {
    planet: PlanetId;
    gravity: number;
    temperature: number;
    windSpeed: number;
    age: number;
    traits: string[];
  };
  outcome: 'cleared' | GameOverReason;
}

export interface IncidentSnapshot {
  playerX: number;
  playerZ: number;
  decals: FloorDecal[];
  rimStains: RimStain[];
  ceilingHits: number;
}

export interface GameOverInfo {
  reason: GameOverReason;
  title: string;
  subtitle: string;
  sfxLabel: string;
}

export interface HudSnapshot {
  phase: GamePhase;
  levelId: number;
  seed: string;
  env: EnvSnapshot;
  volumeRatio: number; // 0..1 remaining in bladder
  toiletFillRatio: number; // 0..1 total urine collected in toilet bowl
  score: number;
  combo: number;
  maxCombo: number;
  styleMeter: number; // 0..600 (100 per tier)
  styleRank: StyleRank;
  maxStyleRank: StyleRank;
  cleanliness: number; // 0..100
  elapsedSec: number;
  timeLimitSec: number;
  fireCountdown: number; // 0 when idle, >0 during rapid 1s 3-2-1 countdown
  playerPitchDeg: number;
  actualPitchDeg: number;
  playerYawDeg: number;
  isMorningWood: boolean;
  isOldLegend: boolean;
  isShivering: boolean;
  isGhostScare: boolean;
  isFreezingEnv: boolean;
  isColdEnv: boolean;
  aimDistanceStatus: 'optimal' | 'too_close' | 'too_far';
  prepTimeLeft: number; // 0..8s during aiming
  prepDuration: number; // 8s fuse duration
  prepStatus: PrepStatusId | null;
  prepStatusLabel: string;
  openingPenaltyRatio: number; // 0..1 decaying opening jitter when playing starts
  launchBannerActive: boolean; // brief "发射" stamp right after firing starts
  squeezeCooldownRatio: number; // 0 ready, 1 full cooldown
  squeezeActive: boolean;
  needStepForward: boolean;
  isSilentZone: boolean;
  bullseyeStreak: number;
  ceilingWarnRatio: number; // 0..1
  orbitHeight: number; // meters above floor
  hitsPerfect: number;
  hitsGood: number;
  hitsMiss: number;
  accuracy: number; // 0..100
  earnedPoints: number; // Golden Points earned this round
  gameOver: GameOverInfo | null;
  incident: IncidentSnapshot;
  muted: boolean;
  musicMuted: boolean;
  vibrationEnabled: boolean;
}
