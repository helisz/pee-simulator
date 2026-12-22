import type { GameOverInfo, GameOverReason, PlanetId, TraitId } from '../types/game';

export const PALETTE = {
  ceramicWhite: 0xffffff,
  ceramicShade: 0xe6eef0,
  ceramicInner: 0xd9e8ec,
  mintTile: 0xc1e3d6,
  mintTileAlt: 0xb1d8c9,
  mintWall: 0xdaf0e8,
  mintWallShade: 0xc6e4d9,
  tileLine: 0x99c6b6,
  goldenStream: 0xffd43b,
  goldenDeep: 0xf0b400,
  acidYellow: 0xffe800,
  navyDenim: 0x2b3a42,
  navyMid: 0x435763,
  coralAlert: 0xff5e3a,
  waterBlue: 0x74c0fc,
  waterDeep: 0x4dabf7,
  iceWhite: 0xeef9ff,
  iceRim: 0xa5d8ff,
  flashlightSilver: 0xcbd5db,
  flashlightDark: 0x2b3a42,
  skin: 0xf5d0b5,
  hairGray: 0xd0d7de,
  hairDark: 0x2b3a42,
  shirtWhite: 0xf8fafc,
  stainYellow: 0xeec42b,
} as const;

export const HEX = {
  ceramicWhite: '#FFFFFF',
  mintTile: '#C1E3D6',
  goldenStream: '#FFD43B',
  acidYellow: '#FFE800',
  navyDenim: '#2B3A42',
  coralAlert: '#FF5E3A',
} as const;

export interface PlanetPreset {
  id: PlanetId;
  name: string;
  gravity: number; // m/s²
  gravityG: number;
  skyTop: number;
  skyBottom: number;
  horizonColor: number;
  accentColor: number;
  skyCss: string;
  tempRange: [number, number];
  wallColor: number;
  floorColor: number;
  floorAltColor: number;
  tileLineColor: number;
  bgCss: string;
}

export const PLANETS: Record<PlanetId, PlanetPreset> = {
  Earth: {
    id: 'Earth',
    name: '地球',
    gravity: 9.81,
    gravityG: 1.0,
    skyTop: 0x8fd3f4,
    skyBottom: 0xd8f3dc,
    horizonColor: 0xa8e0c9,
    accentColor: 0x52b788,
    skyCss: '#a8e0c9',
    tempRange: [12, 32],
    wallColor: 0xdaf0e8,
    floorColor: 0xc1e3d6,
    floorAltColor: 0xb1d8c9,
    tileLineColor: 0x99c6b6,
    bgCss: '#e4f1ec',
  },
  Moon: {
    id: 'Moon',
    name: '月球',
    gravity: 1.62,
    gravityG: 0.16,
    skyTop: 0x1e2b3c,
    skyBottom: 0x3b4d63,
    horizonColor: 0x9aa5b1,
    accentColor: 0xdbeafe,
    skyCss: '#2c3d52',
    tempRange: [-25, 4],
    wallColor: 0xd9e4ef,
    floorColor: 0xc2d1e0,
    floorAltColor: 0xb1c3d5,
    tileLineColor: 0x92a8be,
    bgCss: '#d2deea',
  },
  Mars: {
    id: 'Mars',
    name: '火星',
    gravity: 3.71,
    gravityG: 0.38,
    skyTop: 0xd97757,
    skyBottom: 0xf2b591,
    horizonColor: 0xb85233,
    accentColor: 0xf4a261,
    skyCss: '#d97757',
    tempRange: [-18, 16],
    wallColor: 0xf0d6c2,
    floorColor: 0xe3bfa5,
    floorAltColor: 0xd7ae92,
    tileLineColor: 0xb88f74,
    bgCss: '#e7c9b3',
  },
  Jupiter: {
    id: 'Jupiter',
    name: '木星',
    gravity: 24.79,
    gravityG: 2.52,
    skyTop: 0xd48c45,
    skyBottom: 0xf3d5a5,
    horizonColor: 0xc26d38,
    accentColor: 0xe9c46a,
    skyCss: '#d48c45',
    tempRange: [-15, 22],
    wallColor: 0xf5e5cc,
    floorColor: 0xe8cfb0,
    floorAltColor: 0xdcbe98,
    tileLineColor: 0xbe9d77,
    bgCss: '#efe0c6',
  },
  Asteroid: {
    id: 'Asteroid',
    name: '小行星',
    gravity: 0.5,
    gravityG: 0.05,
    skyTop: 0x121923,
    skyBottom: 0x263244,
    horizonColor: 0x6c757d,
    accentColor: 0xffe800,
    skyCss: '#1c2635',
    tempRange: [-25, -2],
    wallColor: 0xc4d0dc,
    floorColor: 0xaab9c7,
    floorAltColor: 0x99aab9,
    tileLineColor: 0x7a8d9e,
    bgCss: '#bcc8d4',
  },
};

export const TRAIT_META: Record<
  TraitId,
  { label: string; short: string; color: string; desc: string }
> = {
  MORNING_WOOD: {
    label: '陈伯强制高压',
    short: '陈伯高压',
    color: '#FF5E3A',
    desc: '角度会被持续向上拉扯，水压猛增更容易滋高',
  },
  BIFURCATION: {
    label: '双重分叉水流',
    short: '双重分叉',
    color: '#F59F00',
    desc: '水流分裂成两股岔开，需要找准站位同时兜住',
  },
  DRUNK_SWAY: {
    label: '醉酒摇晃步态',
    short: '醉酒摇晃',
    color: '#7950F2',
    desc: '身体左右摇摆漂移，瞄准角度也会持续晃动',
  },
  STRONG_WIND: {
    label: '强侧风干扰',
    short: '侧风干扰',
    color: '#228BE6',
    desc: '横向强风会吹偏抛物线落点，记得提前补偿',
  },
  SEAT_DOWN: {
    label: '马桶圈放下(窄靶)',
    short: '马桶圈放下',
    color: '#E8590C',
    desc: '有效落水口变窄，更容易滋到马桶圈扣洁净度',
  },
};

export const GAME_OVER_META: Record<GameOverReason, GameOverInfo> = {
  SLIP_AND_FALL: {
    reason: 'SLIP_AND_FALL',
    title: '滑冰高手',
    subtitle: '踩到自己尿在地上结成的冰面，原地起飞旋转摔出屏幕！',
    sfxLabel: '“哎哟——啪！”',
  },
  FLOOD_ALERT: {
    reason: 'FLOOD_ALERT',
    title: '社会性死亡',
    subtitle: '洁净度归零，卫生间变成水帘洞，门外响起保洁阿姨狂奔的脚步声。',
    sfxLabel: '“谁干的！站住！”',
  },
  CEILING_BREACH: {
    reason: 'CEILING_BREACH',
    title: '水压失控',
    subtitle: '高压水柱持续滋到天花板吊灯引发短路漏电，喜提爆炸头。',
    sfxLabel: '“滋啦——轰！”',
  },
  STALL_TIMEOUT: {
    reason: 'STALL_TIMEOUT',
    title: '膀胱抗议',
    subtitle: '耗时过长门外排起长队：“憋不住了，下一位！”强制清场。',
    sfxLabel: '“咚咚咚！”',
  },
  ORBIT_ESCAPE: {
    reason: 'ORBIT_ESCAPE',
    title: '失重漂移',
    subtitle: '极低重力下被自己的高压水柱反作用力推飞，越飘越远…',
    sfxLabel: '“呼——再见了地面”',
  },
};

/**
 * Logical 3D world geometry (in meters)
 * Matches GDD front-section coordinate system (L61-L71):
 *   x: horizontal toward toilet (+x right)
 *   y: vertical height (floor = 0, +y up)
 *   z: depth (-z back wall, +z toward camera)
 */
export const STYLE_RANKS = [
  { rank: 'C', min: 1, title: 'CAREFUL', subtitle: '稳住!', color: '#4DABF7', bg: '#E7F5FF' },
  { rank: 'B', min: 100, title: 'BRILLIANT', subtitle: '不错!', color: '#20C997', bg: '#E6FCF5' },
  { rank: 'A', min: 200, title: 'AMAZING', subtitle: '弧线大师!', color: '#E6A700', bg: '#FFF9DB' },
  { rank: 'S', min: 300, title: 'SPLENDID!', subtitle: '黄金射手!', color: '#F76707', bg: '#FFF4E6' },
  { rank: 'SS', min: 400, title: 'SUPERB!!', subtitle: '神乎其技!', color: '#FF5E3A', bg: '#FFF5F5' },
  { rank: 'SSS', min: 500, title: 'SUPREME!!!', subtitle: '黄金传说!', color: '#FFE800', bg: '#2B3A42' },
] as const;

export const GAME_CONFIG = {
  splashCountWater: 6,
  splashSpeedWater: 1.9,
  splashSizeMin: 3.6,
  splashSizeMax: 6.4,
  styleGainWater: 3.2,
  styleGainInnerWall: 1.8,
  styleLossMiss: 12,
  styleDecayPerSec: 4.5,
} as const;

export const WORLD = {
  pixelsPerMeter: 180,
  depthTilt: 0.55,
  depthShiftX: 90,

  // Walkable floor bounds (meters)
  floorMinX: 0.35,
  floorMaxX: 2.35,
  floorMinZ: -0.75,
  floorMaxZ: 0.75,

  // Pixel-accurate toilet sprite placement & measured hitboxes (toilet_open.png 446x640)
  toiletSpriteAnchorOffsetX: 0.12,
  toiletCenterX: 2.985, // Exact measured blue water pool X center (norm 0.317)
  toiletCenterZ: 0.0,
  toiletWaterY: 0.308, // Exact measured blue water pool Y
  toiletWaterMaxY: 0.405, // Rises cleanly inside the bowl rim
  toiletRimY: 0.42, // Top edge of ceramic seat ring
  toiletWaterRx: 0.24, // Generous water target radius
  toiletWaterRz: 0.22,
  toiletRimRx: 0.36, // Forgiving outer rim radius
  toiletRimRz: 0.30,
  toiletLidX: 3.25, // Slightly pushed back so close shots still drop into water
  toiletLidMaxY: 1.18, // Top of upright lid / tank
  toiletLidHalfZ: 0.34,
  toiletTankX: 3.45,
  toiletTankTopY: 1.24,
  backWallZ: -0.96,
  rightWallX: 3.74,

  // Ceiling & hanging lamp
  ceilingY: 2.45,
  lampX: 2.25,
  lampZ: 0.0,
  lampY: 2.08,
  lampRadius: 0.24,

  // Character emitter offset from feet (hip/groin level)
  emitterOffsetX: 0.22,
  emitterOffsetY: 0.58,
  playerFootRadius: 0.22,
  playerMoveSpeed: 1.45, // m/s

  // Pitch / Yaw limits
  minPitchDeg: -20,
  maxPitchDeg: 65,
  minYawDeg: -22,
  maxYawDeg: 22,

  // Gameplay balance
  fixedDt: 1 / 60,
  drainDurationSec: 20, // total seconds to empty bladder
  timeLimitSec: 36,
  maxParticles: 800,
  emitRateNormal: 72,
  emitRateDrip: 26,
  freezeDurationSec: 3.5,
  maxFloorDecals: 80,
  maxRimStains: 40,
  ceilingBreachThreshold: 22, // hits on lamp / ceiling
  orbitEscapeHeight: 1.15, // meters above floor
  cleanlinessLossFloor: 0.35,
  cleanlinessLossRim: 0.42,
  cleanlinessLossCeiling: 0.8,
  cleanlinessGainWater: 0.16,
  cleanlinessGainInnerWall: 0.08,
} as const;
