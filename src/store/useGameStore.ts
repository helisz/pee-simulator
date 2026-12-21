import { create } from 'zustand';
import type { HudSnapshot, LevelRecord } from '../types/game';
import { createStarterLevel } from '../game/random';
import { WORLD } from '../game/constants';
import { clearRecords, loadRecords, saveRecord } from '../game/storage';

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
  playerPitchDeg: 22,
  actualPitchDeg: 22,
  playerYawDeg: 0,
  isMorningWood: false,
  isOldLegend: false,
  isShivering: false,
  isFreezingEnv: false,
  isColdEnv: false,
  aimDistanceStatus: 'optimal',
  ceilingWarnRatio: 0,
  orbitHeight: 0,
  hitsPerfect: 0,
  hitsGood: 0,
  hitsMiss: 0,
  accuracy: 100,
  gameOver: null,
  incident: {
    playerX: 1.15,
    playerZ: 0,
    decals: [],
    rimStains: [],
    ceilingHits: 0,
  },
  muted: false,
};

interface GameStore {
  hud: HudSnapshot;
  records: LevelRecord[];
  showLeaderboard: boolean;
  updateHud: (snapshot: HudSnapshot) => void;
  addRecord: (record: LevelRecord) => void;
  clearAllRecords: () => void;
  setShowLeaderboard: (open: boolean) => void;
}

export const useGameStore = create<GameStore>((set) => ({
  hud: initialHudSnapshot,
  records: loadRecords(),
  showLeaderboard: false,
  updateHud: (snapshot) => set({ hud: snapshot }),
  addRecord: (record) => {
    const updated = saveRecord(record);
    set({ records: updated });
  },
  clearAllRecords: () => {
    clearRecords();
    set({ records: [] });
  },
  setShowLeaderboard: (open) => set({ showLeaderboard: open }),
}));
