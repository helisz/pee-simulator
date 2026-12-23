import { create } from 'zustand';
import type { HudSnapshot, InputMode, LevelRecord } from '../types/game';
import { createStarterLevel } from '../game/random';
import { WORLD } from '../game/constants';
import {
  addWalletPoints as persistAddPoints,
  clearRecords,
  loadRecords,
  loadWalletPoints,
  saveRecord,
  spendWalletPoints as persistSpendPoints,
} from '../game/storage';

function detectInputMode(): InputMode {
  if (typeof window === 'undefined') return 'keyboard';
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const hasTouch = (navigator.maxTouchPoints ?? 0) > 0;
  return coarse || hasTouch ? 'touch' : 'keyboard';
}

const starter = createStarterLevel();

export const initialHudSnapshot: HudSnapshot = {
  phase: 'title',
  levelId: starter.levelId,
  seed: starter.seed,
  env: starter.env,
  volumeRatio: 1,
  toiletFillRatio: 0,
  score: 0,
  combo: 0,
  maxCombo: 0,
  styleMeter: 0,
  styleRank: 'NONE',
  maxStyleRank: 'NONE',
  cleanliness: 100,
  elapsedSec: 0,
  timeLimitSec: WORLD.timeLimitSec,
  fireCountdown: 0,
  playerPitchDeg: 22,
  actualPitchDeg: 22,
  playerYawDeg: 0,
  isMorningWood: false,
  isOldLegend: false,
  isShivering: false,
  isGhostScare: false,
  isFreezingEnv: false,
  isColdEnv: false,
  aimDistanceStatus: 'optimal',
  prepTimeLeft: 8,
  prepDuration: 8,
  prepStatus: null,
  prepStatusLabel: '',
  openingPenaltyRatio: 0,
  launchBannerActive: false,
  squeezeCooldownRatio: 0,
  squeezeActive: false,
  needStepForward: false,
  isSilentZone: false,
  bullseyeStreak: 0,
  ceilingWarnRatio: 0,
  orbitHeight: 0,
  hitsPerfect: 0,
  hitsGood: 0,
  hitsMiss: 0,
  accuracy: 100,
  earnedPoints: 0,
  gameOver: null,
  incident: {
    playerX: 1.15,
    playerZ: 0,
    decals: [],
    rimStains: [],
    ceilingHits: 0,
  },
  muted: false,
  musicMuted: true,
  vibrationEnabled: true,
};

interface GameStore {
  hud: HudSnapshot;
  records: LevelRecord[];
  walletPoints: number;
  showLeaderboard: boolean;
  inputMode: InputMode;
  showInputModal: boolean;
  updateHud: (snapshot: HudSnapshot) => void;
  addRecord: (record: LevelRecord) => void;
  addWalletPoints: (delta: number) => void;
  spendWalletPoints: (cost: number) => boolean;
  clearAllRecords: () => void;
  setShowLeaderboard: (open: boolean) => void;
  setInputMode: (mode: InputMode) => void;
  setShowInputModal: (open: boolean) => void;
}

export const useGameStore = create<GameStore>((set) => ({
  hud: initialHudSnapshot,
  records: loadRecords(),
  walletPoints: loadWalletPoints(),
  showLeaderboard: false,
  inputMode: detectInputMode(),
  showInputModal: false,
  updateHud: (snapshot) => set({ hud: snapshot }),
  addRecord: (record) => {
    const updated = saveRecord(record);
    set({ records: updated });
  },
  addWalletPoints: (delta) => {
    const next = persistAddPoints(delta);
    set({ walletPoints: next });
  },
  spendWalletPoints: (cost) => {
    const res = persistSpendPoints(cost);
    set({ walletPoints: res.balance });
    return res.ok;
  },
  clearAllRecords: () => {
    clearRecords();
    set({ records: [] });
  },
  setShowLeaderboard: (open) => set({ showLeaderboard: open }),
  setInputMode: (mode) => set({ inputMode: mode }),
  setShowInputModal: (open) => set({ showInputModal: open }),
}));
