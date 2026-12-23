import { Application, Container, Graphics, Sprite, Text, TextStyle, type Filter, type Texture } from 'pixi.js';
import type {
  DiseaseId,
  FloorDecal,
  GameOverInfo,
  GameOverReason,
  GamePhase,
  HudSnapshot,
  LevelConfig,
  LevelRecord,
  PrepStatusId,
  RimStain,
  StyleRank,
  SurfaceStain,
} from '../types/game';
import {
  GAME_CONFIG,
  GAME_OVER_META,
  PALETTE,
  PLANETS,
  STYLE_RANKS,
  WORLD,
} from './constants';
import {
  computeLaunchVelocity,
  evaluateDiseaseModifiers,
  isInsideEllipse,
  ParticlePool,
  predictTrajectory,
  project3D,
  SplashPool,
  stepPhysics,
  stepSplashes,
  type UrineParticle,
} from './physics';
import {
  buildStreamRibbons,
  createMetaballPuddleFilter,
  createSoftBlobTexture,
  getOrganicBlobPoints,
  getSatelliteOffsets,
  getTeardropPoints,
  getUrinePalette,
  getWallDripPoints,
  type UrinePalette,
} from './fluidFx';
import { soundEngine } from './audio';
import { createStarterLevel, generateLevel } from './random';
import { computeGoldenPoints } from './storage';
import {
  loadFallbackImages,
  loadGameTextures,
  type FallbackImages,
  type GameTextures,
} from './assets';

interface FloatingLabel {
  text: Text;
  life: number;
  maxLife: number;
  vy: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onRecordSave: (record: LevelRecord) => void;
  onPointsEarned?: (delta: number) => void;
  onAssetsReady?: () => void;
  onAssetsProgress?: (loaded: number, total: number) => void;
  onPauseChange?: (paused: boolean) => void;
}

export class GameEngine {
  private app: Application | null = null;
  private containerEl: HTMLElement | null = null;
  private destroyed = false;
  private callbacks: EngineCallbacks;
  private sound = soundEngine;

  // Pixi layers
  private worldLayer = new Container();
  private bgSprite = new Sprite();
  private bgGraphics = new Graphics();
  private ghostLayer = new Container();
  private ghostSprite = new Sprite();
  private ghostMaskGraphics = new Graphics();
  private puddleMetaballLayer = new Container();
  private puddleSprites = new Map<string, Sprite>();
  private puddleBlobTexture: Texture | null = null;
  private metaballFilter: Filter | null = null;
  private decalGraphics = new Graphics();
  private iceDecalLayer = new Container();
  private iceSprites = new Map<number, Sprite>();
  private toiletBackGraphics = new Graphics();
  private toiletSprite = new Sprite();
  private bowlMaskSprite = new Sprite();
  private toiletWaterLayer = new Container();
  private toiletWaterGraphics = new Graphics();
  private charGraphics = new Graphics();
  private charSprite = new Sprite();
  private upperArmSprite = new Sprite();
  private forearmSprite = new Sprite();
  private handSprite = new Sprite();
  private streamGraphics = new Graphics();
  private toiletFrontGraphics = new Graphics();
  private fxGraphics = new Graphics();
  private floatLayer = new Container();
  private floatingLabels: FloatingLabel[] = [];
  private textures: GameTextures | null = null;

  // Projection transform (auto-fit to viewport)
  private viewW = 1280;
  private viewH = 720;
  private originX = 160;
  private originY = 580;
  private renderScale = 1;

  // Dynamic portrait-only camera (smooth zoom 1.0x..1.6x + bounded pan)
  private camZoom = 1;
  private camX = 0;
  private camY = 0;

  // Haptic miss feedback (persisted)
  private vibrationEnabled = (() => {
    try {
      return typeof window !== 'undefined'
        ? window.localStorage.getItem('golden_arc_vibration') !== '0'
        : true;
    } catch {
      return true;
    }
  })();
  private lastVibrateAt = 0;

  // Game state
  private level: LevelConfig = createStarterLevel();
  private phase: GamePhase = 'title';
  private paused = false;
  private assetsReady = false;
  private gameOverReason: GameOverReason | null = null;
  private gameOverInfo: GameOverInfo | null = null;

  // Player state (logical meters)
  private playerX = 0.82;
  private playerY = 0; // > 0 during Orbit Escape
  private playerZ = 0.6;
  private playerPitchDeg = 22;
  private actualPitchDeg = 22;
  private playerYawDeg = 0;
  private slipSpin = 0;
  private slipVx = 0;

  // Input state
  private keys = new Set<string>();
  private joyMoveX = 0;
  private joyMoveZ = 0;
  private touchAimActive = false;
  private mousePitchTarget: number | null = null;
  private mouseYawTarget: number | null = null;

  // Simulation timers & accumulators
  private accumulator = 0;
  private timeSec = 0;
  private elapsedSec = 0;
  private fireCountdown = 0;
  private emitAccumulator = 0;
  private hudEmitAccumulator = 0;
  private hitTextCooldown = 0;
  private sparkFlash = 0;
  private ripplePhase = 0;

  // Prep phase 8s fuse & random urgency state
  private prepFuseActive = false;
  private prepTimeLeft = 8.0;
  private readonly prepDurationSec = 8.0;
  private prepStatus: PrepStatusId | null = null;
  private prepWaitPenaltyFactor = 0;
  private openingPenaltyTimer = 0;
  private openingPenaltyDuration = 3.0;
  private launchBannerTimer = 0;

  // Squeeze pressure boost (risk/reward tail rescue)
  private squeezeActiveTimer = 0;
  private squeezeCooldown = 0;
  private readonly squeezeDurationSec = 2.0;
  private readonly squeezeCooldownSec = 4.2;

  // Shivering state
  private shiverCooldown = 4.5;
  private ghostWillAppear = false;
  private ghostTriggerVol = 0.5;
  private ghostElapsed = -1;
  private ghostTriggered = false;
  private earnedPoints = 0;
  private shiverActiveTimer = 0;

  // Scoring & stats
  private volumeRatio = 1.0;
  private score = 0;
  private combo = 0;
  private maxCombo = 0;
  private bullseyeStreak = 0;
  private silentStreak = 0;
  private silentZoneTimer = 0;
  private impactShake = 0;
  private styleMeter = 0;
  private maxStyleMeter = 0;
  private hitThisStep = false;
  private missThisStep = false;
  private missDropTimer = 0;
  private isForkActive = false;
  private lastHitTimeSec = -999;
  private cleanliness = 100;
  private ceilingHits = 0;
  private hitsPerfect = 0;
  private hitsGood = 0;
  private hitsMiss = 0;
  private orbitVelY = 0;

  // Entities
  private pool = new ParticlePool(WORLD.maxParticles);
  private splashes = new SplashPool(240);
  private decals: FloorDecal[] = [];
  private rimStains: RimStain[] = [];
  private surfaceStains: SurfaceStain[] = [];
  private emittedCount = 0;
  private collectedVolume = 0;
  private nextDecalId = 1;

  // Bound listeners
  private onResizeBound = () => this.handleResize();
  private onKeyDownBound = (e: KeyboardEvent) => this.handleKeyDown(e);
  private onKeyUpBound = (e: KeyboardEvent) => this.handleKeyUp(e);
  private onPointerDownBound = (e: PointerEvent) => this.handlePointerDown(e);

  constructor(callbacks: EngineCallbacks) {
    this.callbacks = callbacks;
  }

  // Fallback Canvas2D (used automatically if WebGL/WebGPU is blocked in a webview)
  private fallbackCanvas: HTMLCanvasElement | null = null;
  private fallbackCtx: CanvasRenderingContext2D | null = null;
  private fallbackImages: FallbackImages | null = null;
  private fallbackRafId: number | null = null;
  private lastFallbackTime = 0;

  public async init(container: HTMLElement): Promise<void> {
    this.containerEl = container;
    window.addEventListener('resize', this.onResizeBound);
    window.addEventListener('keydown', this.onKeyDownBound);
    window.addEventListener('keyup', this.onKeyUpBound);
    window.addEventListener('pointerdown', this.onPointerDownBound);

    try {
      const app = new Application();
      await app.init({
        resizeTo: container,
        antialias: true,
        backgroundColor: 0xe4f1ec,
        resolution: Math.min(window.devicePixelRatio || 1, 2),
        autoDensity: true,
        preference: 'webgl',
      });

      if (this.destroyed) {
        try {
          app.destroy(true);
        } catch {
          // ignore partial destroy error
        }
        return;
      }

      this.app = app;
      container.innerHTML = '';
      container.appendChild(app.canvas);
      app.canvas.style.display = 'block';
      app.canvas.style.width = '100%';
      app.canvas.style.height = '100%';

      app.canvas.addEventListener('webglcontextlost', (e) => {
        e.preventDefault();
        console.warn('[GoldenArc] WebGL context lost, switching to Canvas2D fallback.');
        this.switchToFallbackCanvas();
      });

      this.toiletSprite.anchor.set(0.5, 0.85);
      this.toiletSprite.visible = false;
      this.bowlMaskSprite.anchor.set(0.5, 0.85);
      this.toiletWaterLayer.addChild(this.toiletWaterGraphics);
      this.toiletWaterLayer.mask = this.bowlMaskSprite;
      this.charSprite.anchor.set(0.5, 0.94);
      this.charSprite.visible = false;
      this.upperArmSprite.anchor.set(0.219, 0.5);
      this.upperArmSprite.visible = false;
      this.forearmSprite.anchor.set(0.181, 0.5);
      this.forearmSprite.visible = false;
      this.handSprite.anchor.set(0.16, 0.37);
      this.handSprite.visible = false;

      this.bgSprite.visible = false;
      this.ghostSprite.anchor.set(0.5, 1.0);
      this.ghostSprite.visible = false;
      this.ghostLayer.addChild(this.ghostSprite);
      this.ghostLayer.mask = this.ghostMaskGraphics;
      this.puddleBlobTexture = createSoftBlobTexture();
      this.metaballFilter = createMetaballPuddleFilter();
      if (this.metaballFilter) {
        this.puddleMetaballLayer.filters = [this.metaballFilter];
      }
      this.worldLayer.addChild(
        this.bgSprite,
        this.bgGraphics,
        this.ghostMaskGraphics,
        this.ghostLayer,
        this.puddleMetaballLayer,
        this.decalGraphics,
        this.iceDecalLayer,
        this.toiletBackGraphics,
        this.toiletSprite,
        this.bowlMaskSprite,
        this.toiletWaterLayer,
        this.charGraphics,
        this.charSprite,
        this.upperArmSprite,
        this.streamGraphics,
        this.handSprite,
        this.forearmSprite,
        this.toiletFrontGraphics,
        this.fxGraphics,
        this.floatLayer
      );
      app.stage.addChild(this.worldLayer);

      // Load PNG/WebP sprites asynchronously and signal readiness when finished
      void loadGameTextures((loadedCount, totalCount) => {
        if (!this.destroyed) {
          this.callbacks.onAssetsProgress?.(loadedCount, totalCount);
        }
      }).then((loaded) => {
        if (this.destroyed) return;
        this.assetsReady = true;
        if (loaded) {
          this.textures = loaded;
          this.toiletSprite.texture = loaded.toiletOpen;
          this.toiletSprite.visible = true;
          this.charSprite.texture = loaded.charNormalTorso;
          this.charSprite.visible = true;
          this.upperArmSprite.texture = loaded.armNormalUpper;
          this.upperArmSprite.visible = true;
          this.forearmSprite.texture = loaded.armNormalForearm;
          this.forearmSprite.visible = true;
          this.handSprite.texture = loaded.flashlightHand;
          this.handSprite.visible = true;
          this.ghostSprite.texture = loaded.ghostWindow;
          this.render();
        }
        this.callbacks.onAssetsReady?.();
      });

      this.handleResize();
      this.render();
      this.pushHudSnapshot();

      app.ticker.add((ticker) => {
        const dt = Math.min(ticker.deltaMS / 1000, 0.05);
        this.frame(dt);
      });
    } catch (err) {
      console.warn('[GoldenArc] PixiJS WebGL init failed, using Canvas2D fallback:', err);
      if (!this.destroyed) {
        this.switchToFallbackCanvas();
      }
    }
  }

  private switchToFallbackCanvas(): void {
    if (!this.containerEl || this.destroyed || this.fallbackCanvas) return;
    if (this.app) {
      try {
        this.app.destroy(true);
      } catch {
        // ignore
      }
      this.app = null;
    }

    const canvas = document.createElement('canvas');
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    this.containerEl.innerHTML = '';
    this.containerEl.appendChild(canvas);
    this.fallbackCanvas = canvas;
    this.fallbackCtx = canvas.getContext('2d');

    void loadFallbackImages((loadedCount, totalCount) => {
      if (!this.destroyed) {
        this.callbacks.onAssetsProgress?.(loadedCount, totalCount);
      }
    }).then((imgs) => {
      if (this.destroyed) return;
      this.assetsReady = true;
      if (imgs) {
        this.fallbackImages = imgs;
      }
      this.callbacks.onAssetsReady?.();
    });

    this.handleResize();
    this.resizeFallbackCanvas();
    this.lastFallbackTime = performance.now();
    this.pushHudSnapshot();

    const loop = (now: number) => {
      if (this.destroyed || !this.fallbackCanvas) return;
      const dt = Math.min((now - this.lastFallbackTime) / 1000, 0.05);
      this.lastFallbackTime = now;
      this.frame(dt);
      this.fallbackRafId = requestAnimationFrame(loop);
    };
    this.fallbackRafId = requestAnimationFrame(loop);
  }

  private resizeFallbackCanvas(): void {
    if (!this.fallbackCanvas || !this.containerEl) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = this.containerEl.clientWidth || window.innerWidth;
    const h = this.containerEl.clientHeight || window.innerHeight;
    this.fallbackCanvas.width = Math.max(1, Math.round(w * dpr));
    this.fallbackCanvas.height = Math.max(1, Math.round(h * dpr));
    if (this.fallbackCtx) {
      this.fallbackCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
  }

  public destroy(): void {
    this.destroyed = true;
    window.removeEventListener('resize', this.onResizeBound);
    window.removeEventListener('keydown', this.onKeyDownBound);
    window.removeEventListener('keyup', this.onKeyUpBound);
    window.removeEventListener('pointerdown', this.onPointerDownBound);
    if (this.fallbackRafId !== null) {
      cancelAnimationFrame(this.fallbackRafId);
      this.fallbackRafId = null;
    }
    if (this.app) {
      try {
        this.app.destroy(true);
      } catch {
        // ignore
      }
      this.app = null;
    }
    this.fallbackCanvas = null;
    this.fallbackCtx = null;
    this.sound.destroy();
  }

  // ---- Public control API ----

  public startGame(level?: LevelConfig): void {
    this.sound.unlock();
    this.sound.playStart();
    this.level = level ?? this.level;
    this.resetRoundState();
    this.phase = 'aiming';
    this.pushHudSnapshot();
  }

  public setPrepFuseActive(active: boolean): void {
    const wasActive = this.prepFuseActive;
    this.prepFuseActive = active;
    if (
      active &&
      !wasActive &&
      this.phase === 'aiming' &&
      this.fireCountdown >= 1.5
    ) {
      this.sound.playStart();
    }
  }

  private getPrepStatusMeta(): {
    label: string;
    moveMult: number;
    openingJitterDeg: number;
  } {
    switch (this.prepStatus) {
      case 'URGENT_BLADDER':
        return {
          label: '尿急夹腿 · 移速↓ 开局抖动',
          moveMult: 0.68,
          openingJitterDeg: 6.2,
        };
      case 'LEG_TREMOR':
        return {
          label: '憋得腿抖 · 移速↓ 开局晃动',
          moveMult: 0.78,
          openingJitterDeg: 5.0,
        };
      case 'RUSH_JITTER':
        return {
          label: '心急手抖 · 碎步↑ 开局偏摆',
          moveMult: 1.18,
          openingJitterDeg: 5.6,
        };
      default:
        return { label: '', moveMult: 1.0, openingJitterDeg: 0 };
    }
  }

  public beginFiring(fromTimeout = false): void {
    if (this.phase !== 'aiming' || this.fireCountdown > 0) return;
    this.sound.unlock();
    const elapsed = fromTimeout
      ? this.prepDurationSec
      : Math.max(0, this.prepDurationSec - this.prepTimeLeft);
    if (elapsed <= 2.0) {
      this.prepWaitPenaltyFactor = 0;
      this.openingPenaltyTimer = 0;
    } else {
      this.prepWaitPenaltyFactor = Math.min(
        1,
        (elapsed - 2.0) / Math.max(0.1, this.prepDurationSec - 2.0)
      );
      if (fromTimeout && !this.prepStatus) {
        this.prepStatus = 'URGENT_BLADDER';
      }
      this.openingPenaltyDuration = 3.0;
      this.openingPenaltyTimer = this.openingPenaltyDuration;
    }
    this.launchBannerTimer = 0.65;
    this.sound.playLaunch();
    this.mousePitchTarget = null;
    this.mouseYawTarget = null;
    this.phase = 'playing';
    this.pushHudSnapshot();
  }

  public retrySameLevel(): void {
    this.sound.unlock();
    this.sound.playStart();
    this.resetRoundState();
    this.phase = 'aiming';
    this.pushHudSnapshot();
  }

  public nextRandomLevel(): void {
    this.sound.unlock();
    this.sound.playStart();
    this.level = generateLevel(this.level.levelId + 1);
    this.resetRoundState();
    this.phase = 'aiming';
    this.pushHudSnapshot();
  }

  public replaySeed(levelId: number, seed: string): void {
    this.sound.unlock();
    this.sound.playStart();
    this.level = generateLevel(levelId, seed);
    this.resetRoundState();
    this.phase = 'aiming';
    this.pushHudSnapshot();
  }

  public selectDisease(diseaseId: DiseaseId): void {
    const merged = Array.from(
      new Set<DiseaseId>([...this.level.env.systemDiseases, diseaseId])
    );
    this.level = {
      ...this.level,
      env: {
        ...this.level.env,
        selectedDisease: diseaseId,
        diseases: merged,
      },
    };
    this.pushHudSnapshot();
  }

  public returnToTitle(): void {
    this.phase = 'title';
    this.resetRoundState();
    this.pushHudSnapshot();
  }

  public setLevelPreview(level: LevelConfig): void {
    this.level = level;
    this.phase = 'title';
    this.resetRoundState();
    this.pushHudSnapshot();
  }

  public toggleMute(): void {
    this.sound.unlock();
    this.sound.toggleMute();
    this.pushHudSnapshot();
  }

  public toggleMusic(): void {
    this.sound.unlock();
    this.sound.toggleMusicMuted();
    this.pushHudSnapshot();
  }

  public toggleVibration(): void {
    this.vibrationEnabled = !this.vibrationEnabled;
    try {
      window.localStorage.setItem(
        'golden_arc_vibration',
        this.vibrationEnabled ? '1' : '0'
      );
    } catch {
      // Ignore storage quota / privacy mode errors
    }
    if (this.vibrationEnabled) {
      this.triggerMissVibrate(25, true);
    }
    this.pushHudSnapshot();
  }

  private triggerMissVibrate(ms = 28, force = false): void {
    if (!this.vibrationEnabled) return;
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
      return;
    }
    const now = performance.now();
    if (!force && now - this.lastVibrateAt < 160) return;
    this.lastVibrateAt = now;
    try {
      navigator.vibrate(ms);
    } catch {
      // Ignore if vibration blocked by browser policy
    }
  }

  public setVirtualMove(mx: number, mz: number): void {
    this.joyMoveX = Math.max(-1, Math.min(1, mx));
    this.joyMoveZ = Math.max(-1, Math.min(1, mz));
  }

  public setAimPitchYaw(pitchDeg: number, yawDeg?: number, fromTouch = false): void {
    this.sound.unlock();
    if (fromTouch) this.touchAimActive = true;
    this.playerPitchDeg = Math.max(
      WORLD.minPitchDeg,
      Math.min(WORLD.maxPitchDeg, pitchDeg)
    );
    if (typeof yawDeg === 'number') {
      this.playerYawDeg = Math.max(
        WORLD.minYawDeg,
        Math.min(WORLD.maxYawDeg, yawDeg)
      );
    }
  }

  public releaseTouchAim(): void {
    this.touchAimActive = false;
  }

  public setMouseAim(clientX: number, clientY: number): void {
    if (
      (this.phase !== 'playing' && this.phase !== 'aiming') ||
      !this.containerEl ||
      this.touchAimActive
    ) {
      return;
    }
    const rect = this.containerEl.getBoundingClientRect();
    const nx = (clientX - rect.left) / Math.max(1, rect.width);
    const ny = (clientY - rect.top) / Math.max(1, rect.height);
    // Right-half / whole screen vertical movement maps intuitively to pitch
    const pitch = WORLD.maxPitchDeg - ny * (WORLD.maxPitchDeg - WORLD.minPitchDeg);
    const yaw = (nx - 0.55) * 44;
    this.mousePitchTarget = Math.max(WORLD.minPitchDeg, Math.min(WORLD.maxPitchDeg, pitch));
    this.mouseYawTarget = Math.max(WORLD.minYawDeg, Math.min(WORLD.maxYawDeg, yaw));
  }

  public clearMouseAim(): void {
    this.mousePitchTarget = null;
    this.mouseYawTarget = null;
  }

  public getLevelConfig(): LevelConfig {
    return this.level;
  }

  public isAssetsReady(): boolean {
    return this.assetsReady;
  }

  public isPaused(): boolean {
    return this.paused;
  }

  public setPaused(paused: boolean): void {
    if (paused && this.phase !== 'aiming' && this.phase !== 'playing') {
      return;
    }
    if (this.paused === paused) return;
    this.paused = paused;
    this.sound.playPauseToggle(paused);
    if (paused) {
      this.keys.clear();
      this.joyMoveX = 0;
      this.joyMoveZ = 0;
      this.touchAimActive = false;
    }
    this.callbacks.onPauseChange?.(paused);
    this.render();
  }

  public togglePause(): void {
    this.setPaused(!this.paused);
  }

  // ---- Internal lifecycle ----

  private resetRoundState(): void {
    if (this.paused) {
      this.paused = false;
      this.callbacks.onPauseChange?.(false);
    }
    this.pool.clear();
    this.splashes.clear();
    this.decals = [];
    this.rimStains = [];
    this.surfaceStains = [];
    this.emittedCount = 0;
    this.collectedVolume = 0;
    for (const sp of this.iceSprites.values()) {
      this.iceDecalLayer.removeChild(sp);
      sp.destroy();
    }
    this.iceSprites.clear();
    for (const sp of this.puddleSprites.values()) {
      this.puddleMetaballLayer.removeChild(sp);
      sp.destroy();
    }
    this.puddleSprites.clear();
    for (const lbl of this.floatingLabels) {
      this.floatLayer.removeChild(lbl.text);
      lbl.text.destroy();
    }
    this.floatingLabels = [];

    this.gameOverReason = null;
    this.gameOverInfo = null;
    this.playerX = 0.82;
    this.playerY = 0;
    this.playerZ = 0.6;
    this.orbitVelY = 0;
    this.slipSpin = 0;
    this.slipVx = 0;

    const hasWood = this.level.env.traits.includes('MORNING_WOOD');
    this.playerPitchDeg = hasWood ? 44 : 24;
    this.actualPitchDeg = this.playerPitchDeg;
    this.playerYawDeg = 0;
    this.mousePitchTarget = null;
    this.mouseYawTarget = null;
    this.joyMoveX = 0;
    this.joyMoveZ = 0;
    this.touchAimActive = false;
    this.keys.clear();

    this.volumeRatio = 1.0;
    this.score = 0;
    this.combo = 0;
    this.maxCombo = 0;
    this.styleMeter = 0;
    this.maxStyleMeter = 0;
    this.hitThisStep = false;
    this.missThisStep = false;
    this.missDropTimer = 0;
    this.isForkActive = false;
    this.lastHitTimeSec = -999;
    this.camZoom = 1;
    this.camX = 0;
    this.camY = 0;
    this.cleanliness = 100;
    this.ceilingHits = 0;
    this.hitsPerfect = 0;
    this.hitsGood = 0;
    this.hitsMiss = 0;
    this.elapsedSec = 0;
    this.fireCountdown = 1.55;
    this.launchBannerTimer = 0;
    this.emitAccumulator = 0;
    this.hitTextCooldown = 0;
    this.sparkFlash = 0;
    this.squeezeActiveTimer = 0;
    this.squeezeCooldown = 0;
    this.bullseyeStreak = 0;
    this.silentStreak = 0;
    this.silentZoneTimer = 0;
    this.impactShake = 0;

    // 8s prep fuse & random prep urgency status
    this.prepTimeLeft = this.prepDurationSec;
    this.prepWaitPenaltyFactor = 0;
    this.openingPenaltyTimer = 0;
    this.openingPenaltyDuration = 3.0;
    const urgencyChance = this.level.levelId <= 1 ? 0.72 : 0.86;
    if (Math.random() < urgencyChance) {
      const pool: PrepStatusId[] = ['URGENT_BLADDER', 'LEG_TREMOR', 'RUSH_JITTER'];
      this.prepStatus = pool[Math.floor(Math.random() * pool.length)];
    } else {
      this.prepStatus = null;
    }

    this.shiverActiveTimer = 0;
    this.shiverCooldown = this.level.env.temperature <= 0 ? 2.4 : 4.5;
    // Window ghost scare: L2+, ~34% chance once per round between 30%-72% drained
    this.ghostWillAppear = this.level.levelId >= 2 && Math.random() < 0.34;
    this.ghostTriggerVol = 0.28 + Math.random() * 0.42;
    this.ghostElapsed = -1;
    this.ghostTriggered = false;
    this.earnedPoints = 0;
  }

  private handleResize(): void {
    if (!this.containerEl) return;
    const w = this.containerEl.clientWidth || window.innerWidth;
    const h = this.containerEl.clientHeight || window.innerHeight;
    this.viewW = w;
    this.viewH = h;

    const isPortrait = h > w;
    const aspect = w / Math.max(1, h);
    const isSquareish = aspect >= 0.72 && aspect <= 1.32;
    // Fit 4.4m width x 3.2m height cleanly inside safe viewport
    const scaleX = w / (isPortrait ? 780 : 820);
    const scaleY = h / (isPortrait ? 780 : 630);
    const baseScale = Math.max(0.45, Math.min(1.08, Math.min(scaleX, scaleY)));
    // Reduce character & toilet proportion by 25% on near-square screens
    this.renderScale = isSquareish ? Math.max(0.38, baseScale * 0.75) : baseScale;

    const roomWidthPx = 4.15 * WORLD.pixelsPerMeter * this.renderScale;
    this.originX = Math.max(20, (w - roomWidthPx) * 0.5 + 12 * this.renderScale);
    // In portrait mode, place scene slightly lower (below top HUD) while leaving bottom clear for dual-thumb controls
    this.originY = isPortrait ? h * 0.61 : h * 0.77;
    if (this.fallbackCanvas) {
      this.resizeFallbackCanvas();
    }
  }

  private handleKeyDown(e: KeyboardEvent): void {
    this.sound.unlock();
    const code = e.code;
    if (code === 'Escape' && (this.phase === 'aiming' || this.phase === 'playing')) {
      e.preventDefault();
      this.togglePause();
      return;
    }
    if (this.paused) return;
    if (
      [
        'KeyW',
        'KeyA',
        'KeyS',
        'KeyD',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'Space',
      ].includes(code)
    ) {
      e.preventDefault();
    }
    this.keys.add(code);
    if (code === 'Space' && this.phase === 'aiming') {
      this.beginFiring();
    } else if (code === 'Space' && this.phase === 'playing') {
      this.triggerSqueeze();
    }
  }

  public triggerSqueeze(): void {
    if (this.paused || this.phase !== 'playing' || this.volumeRatio <= 0) return;
    if (this.squeezeCooldown > 0) return;
    this.sound.unlock();
    this.squeezeActiveTimer = this.squeezeDurationSec;
    this.squeezeCooldown = this.squeezeCooldownSec;
    this.sound.playSqueezeBoost();
    const e = this.getEmitterWorldPos();
    this.spawnFloatingText('加压冲刺!', e.x + 0.12, e.y + 0.25, e.z, 0xffe800, true);
    this.pushHudSnapshot();
  }

  private handleKeyUp(e: KeyboardEvent): void {
    this.keys.delete(e.code);
  }

  private handlePointerDown(e: PointerEvent): void {
    this.sound.unlock();
    const target = e.target as Element | null;
    if (target?.closest?.('button, a')) {
      this.sound.playUiClick();
    }
  }

  private frame(dt: number): void {
    if (this.paused) return;
    this.timeSec += dt;
    this.ripplePhase += dt * 4.5;
    this.sparkFlash = Math.max(0, this.sparkFlash - dt * 3.5);
    this.hitTextCooldown = Math.max(0, this.hitTextCooldown - dt);
    this.squeezeActiveTimer = Math.max(0, this.squeezeActiveTimer - dt);
    this.squeezeCooldown = Math.max(0, this.squeezeCooldown - dt);
    this.silentZoneTimer = Math.max(0, this.silentZoneTimer - dt);
    this.impactShake = Math.max(0, this.impactShake - dt * 5.5);
    this.launchBannerTimer = Math.max(0, this.launchBannerTimer - dt);

    if (this.phase === 'aiming') {
      // Allow player to walk to find the optimal sweet-spot distance before firing (bladder stays frozen)
      const prepMeta = this.getPrepStatusMeta();
      const moveSpeed = WORLD.playerMoveSpeed * prepMeta.moveMult;
      let moveX = this.joyMoveX;
      let moveZ = this.joyMoveZ;
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveZ += 1;
      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveZ -= 1;
      const moveMag = Math.hypot(moveX, moveZ);
      if (moveMag > 1) {
        moveX /= moveMag;
        moveZ /= moveMag;
      }
      this.playerX = Math.max(
        WORLD.floorMinX,
        Math.min(WORLD.floorMaxX, this.playerX + moveX * moveSpeed * dt)
      );
      this.playerZ = Math.max(
        WORLD.floorMinZ,
        Math.min(WORLD.floorMaxZ, this.playerZ + moveZ * moveSpeed * dt)
      );

      this.actualPitchDeg = this.playerPitchDeg;

      // Phase A: "准备阶段" (1.55 -> 1.0) then rapid 1s 3-2-1 (1.0 -> 0) upon entering prep stage
      if (this.prepFuseActive && this.fireCountdown > 0) {
        const prevStep =
          this.fireCountdown > 1.0 ? 4 : Math.ceil(this.fireCountdown * 3);
        this.fireCountdown = Math.max(0, this.fireCountdown - dt);
        const nextStep =
          this.fireCountdown > 1.0 ? 4 : Math.ceil(this.fireCountdown * 3);
        if (this.fireCountdown <= 0) {
          this.sound.playStart();
          this.pushHudSnapshot();
        } else if (nextStep !== prevStep) {
          this.sound.playCountdownTick(nextStep <= 1);
          this.pushHudSnapshot();
        }
      } else if (this.prepFuseActive && this.fireCountdown <= 0) {
        // Phase B: 8s burning fuse countdown (can fire early anytime or auto-starts at 0)
        this.prepTimeLeft = Math.max(0, this.prepTimeLeft - dt);
        if (this.prepTimeLeft <= 0) {
          this.beginFiring(true);
        }
      }
    } else if (this.phase === 'playing') {
      this.accumulator += dt;
      while (this.accumulator >= WORLD.fixedDt) {
        this.fixedUpdate(WORLD.fixedDt);
        this.accumulator -= WORLD.fixedDt;
      }
    } else if (this.phase === 'gameover' && this.gameOverReason === 'SLIP_AND_FALL') {
      this.slipSpin += dt * 9.5;
      this.playerX += this.slipVx * dt;
      this.playerY = Math.max(0, this.playerY + 0.35 * dt);
    } else if (this.phase === 'gameover' && this.gameOverReason === 'ORBIT_ESCAPE') {
      this.playerY += dt * 0.85;
      this.playerX -= dt * 0.25;
    }

    // Update floating labels
    for (let i = this.floatingLabels.length - 1; i >= 0; i--) {
      const lbl = this.floatingLabels[i];
      lbl.life += dt;
      lbl.text.y -= lbl.vy * dt;
      lbl.text.alpha = Math.max(0, 1 - lbl.life / lbl.maxLife);
      if (lbl.life >= lbl.maxLife) {
        this.floatLayer.removeChild(lbl.text);
        lbl.text.destroy();
        this.floatingLabels.splice(i, 1);
      }
    }

    this.updateCamera(dt);
    this.render();

    this.hudEmitAccumulator += dt;
    if (this.hudEmitAccumulator >= 0.08) {
      this.hudEmitAccumulator = 0;
      this.pushHudSnapshot();
    }
  }

  private updateCamera(dt: number): void {
    const isPortrait = this.viewH > this.viewW;
    const isActive = this.phase === 'aiming' || this.phase === 'playing';
    let targetZoom = 1;
    let targetX = 0;
    let targetY = 0;

    if (isPortrait && isActive) {
      // Smoothly zoom 1.0x (farthest left) -> 1.6x (closest to toilet)
      const normX = Math.max(
        0,
        Math.min(
          1,
          (this.playerX - WORLD.floorMinX) /
            Math.max(0.1, WORLD.floorMaxX - WORLD.floorMinX)
        )
      );
      targetZoom = 1 + Math.pow(normX, 0.92) * 0.6;

      // Focus midpoint slightly weighted toward player (55% player / 45% toilet)
      const midX = this.playerX * 0.55 + WORLD.toiletCenterX * 0.45;
      const midZ = this.playerZ * 0.55 + WORLD.toiletCenterZ * 0.45;
      const focusPt = this.proj(midX, 0.92, midZ);

      // Move up slightly when player walks toward back wall (-z)
      const upShift = Math.max(0, (0.6 - this.playerZ) / 1.35) * this.viewH * 0.055;
      const screenTargetX = this.viewW * 0.5;
      const screenTargetY = this.viewH * 0.46 - upShift;

      targetX = screenTargetX - focusPt.sx * targetZoom;
      targetY = screenTargetY - focusPt.sy * targetZoom;

      // Clamp to viewport bounds so cover-scaled background never exposes blank edges
      const minX = this.viewW * (1 - targetZoom);
      const minY = this.viewH * (1 - targetZoom);
      targetX = Math.max(minX, Math.min(0, targetX));
      targetY = Math.max(minY, Math.min(0, targetY));
    }

    const blend = Math.min(1, dt * 4.5);
    this.camZoom += (targetZoom - this.camZoom) * blend;
    this.camX += (targetX - this.camX) * blend;
    this.camY += (targetY - this.camY) * blend;

    // Snap cleanly when near rest state
    if (Math.abs(this.camZoom - 1) < 0.001 && !isActive) {
      this.camZoom = 1;
      this.camX = 0;
      this.camY = 0;
    }
  }

  private fixedUpdate(dt: number): void {
    const env = this.level.env;
    const isMorningWood = env.traits.includes('MORNING_WOOD');
    const isOldLegend = env.age >= 75 && isMorningWood;
    const hasBifurcation = env.traits.includes('BIFURCATION') || isOldLegend;
    const isDrunk = env.traits.includes('DRUNK_SWAY');

    this.elapsedSec += dt;
    this.openingPenaltyTimer = Math.max(0, this.openingPenaltyTimer - dt);
    this.styleMeter = Math.max(0, this.styleMeter - GAME_CONFIG.styleDecayPerSec * dt);

    // 2. Player movement (WASD + virtual joystick)
    let moveX = this.joyMoveX;
    let moveZ = this.joyMoveZ;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) moveZ += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) moveZ -= 1;

    // Drunk sway adds gentle unwanted wobble
    if (isDrunk) {
      moveX += Math.sin(this.timeSec * 2.2) * 0.25;
      moveZ += Math.cos(this.timeSec * 1.9) * 0.25;
    }

    const moveMag = Math.hypot(moveX, moveZ);
    if (moveMag > 1) {
      moveX /= moveMag;
      moveZ /= moveMag;
    }

    // Blend prep urgency move speed back to normal as opening penalty fades
    const openingRatio =
      this.openingPenaltyDuration > 0
        ? this.openingPenaltyTimer / this.openingPenaltyDuration
        : 0;
    const prepMeta = this.getPrepStatusMeta();
    const moveSpeedMult = 1 + (prepMeta.moveMult - 1) * openingRatio;
    const moveSpeed = WORLD.playerMoveSpeed * moveSpeedMult;

    this.playerX = Math.max(
      WORLD.floorMinX,
      Math.min(WORLD.floorMaxX, this.playerX + moveX * moveSpeed * dt)
    );
    this.playerZ = Math.max(
      WORLD.floorMinZ,
      Math.min(WORLD.floorMaxZ, this.playerZ + moveZ * moveSpeed * dt)
    );

    // 3. Aiming: mouse target or smooth keyboard assist + morning wood spring pull
    if (this.mousePitchTarget !== null && !this.touchAimActive) {
      const blend = Math.min(1, dt * 12);
      this.playerPitchDeg += (this.mousePitchTarget - this.playerPitchDeg) * blend;
    }
    if (this.mouseYawTarget !== null && !this.touchAimActive) {
      const blend = Math.min(1, dt * 12);
      this.playerYawDeg += (this.mouseYawTarget - this.playerYawDeg) * blend;
    }

    // Morning wood spring force pulling pitch upward (softened for fairer control)
    if (isMorningWood) {
      const pullTarget = isOldLegend ? 50 : 46;
      const pullStrength = this.touchAimActive || this.mousePitchTarget !== null ? 0.9 : 2.1;
      this.playerPitchDeg += (pullTarget - this.playerPitchDeg) * pullStrength * dt;
    }

    this.playerPitchDeg = Math.max(
      WORLD.minPitchDeg,
      Math.min(WORLD.maxPitchDeg, this.playerPitchDeg)
    );

    // 4. Temperature & Shivering logic (GDD L236-L242)
    const isCold = env.temperature <= 14;
    const isFreezing = env.temperature <= 0;
    if (isCold) {
      if (this.shiverActiveTimer > 0) {
        this.shiverActiveTimer -= dt;
      } else {
        this.shiverCooldown -= dt;
        if (this.shiverCooldown <= 0) {
          this.shiverActiveTimer = isFreezing ? 1.0 : 0.8;
          this.shiverCooldown = isFreezing
            ? 2.2 + Math.random() * 2.0
            : 4.0 + Math.random() * 3.0;
        }
      }
    }
    const isShivering = this.shiverActiveTimer > 0;

    // 4b. Window Ghost Scare event (L2+, once per round, brief 0.8s curve shudder)
    if (
      this.ghostWillAppear &&
      !this.ghostTriggered &&
      this.volumeRatio <= this.ghostTriggerVol &&
      this.volumeRatio > 0.12
    ) {
      this.ghostTriggered = true;
      this.ghostElapsed = 0;
      this.sound.playGhostScare();
      this.spawnFloatingText(
        '! 窗外有鬼!',
        this.playerX,
        this.playerY + 2.32,
        this.playerZ,
        PALETTE.coralAlert,
        true
      );
    }
    if (this.ghostElapsed >= 0 && this.ghostElapsed < 1.8) {
      this.ghostElapsed += dt;
    }
    const isGhostScared = this.ghostElapsed >= 0.2 && this.ghostElapsed <= 1.05;

    // 5. Orbit escape check (very low gravity + high pressure recoil)
    if (env.gravityG <= 0.16 && this.volumeRatio > 0.15) {
      const recoil = (isMorningWood ? 0.55 : 0.22) * (0.2 / Math.max(0.05, env.gravityG));
      const sinPitch = Math.sin((this.actualPitchDeg * Math.PI) / 180);
      if (sinPitch > 0.48 || (isMorningWood && env.gravityG <= 0.08)) {
        this.orbitVelY += recoil * 0.28 * dt;
      } else {
        this.orbitVelY -= env.gravity * 0.35 * dt;
      }
      this.playerY = Math.max(0, this.playerY + this.orbitVelY * dt);
      if (this.playerY <= 0 && this.orbitVelY < 0) this.orbitVelY = 0;

      if (this.playerY >= WORLD.orbitEscapeHeight) {
        this.triggerGameOver('ORBIT_ESCAPE');
        return;
      }
    } else {
      this.playerY = Math.max(0, this.playerY - 1.5 * dt);
    }

    // 6. Emit particles (squeeze drains 3x faster and pushes player backward with recoil)
    const isSqueezing = this.squeezeActiveTimer > 0;
    if (isSqueezing) {
      this.playerX = Math.max(WORLD.floorMinX, this.playerX - 0.18 * dt);
    }
    const drainRate = (1 / WORLD.drainDurationSec) * (isSqueezing ? 3.0 : 1.0);
    this.volumeRatio = Math.max(0, this.volumeRatio - drainRate * dt);

    const { x: emitterX, y: emitterY, z: emitterZ } = this.getEmitterWorldPos();

    if (this.volumeRatio > 0) {
      const dMod = evaluateDiseaseModifiers(
        env.diseases,
        this.volumeRatio,
        this.timeSec
      );
      const rate =
        this.volumeRatio > dMod.dripThreshold
          ? WORLD.emitRateNormal
          : WORLD.emitRateDrip;
      this.isForkActive = hasBifurcation || dMod.bifurcate;
      this.emitAccumulator += dt * rate;

      const pressureBoost = this.squeezeActiveTimer > 0 ? 1.26 : 1.0;
      const isHeavyGravity = env.gravityG >= 1.8;
      const isLowGravity = env.gravityG <= 0.25;

      while (this.emitAccumulator >= 1) {
        this.emitAccumulator -= 1;
        const launch = computeLaunchVelocity({
          volumeRatio: this.volumeRatio,
          age: env.age,
          playerPitchDeg: this.playerPitchDeg,
          playerYawDeg: this.playerYawDeg + this.getFacingYawDeg(),
          isMorningWood,
          isShivering,
          isGhostScared,
          hasBifurcation: hasBifurcation || dMod.bifurcate,
          isDrunk,
          diseases: env.diseases,
          pressureBoost,
          openingJitterDeg:
            (prepMeta.openingJitterDeg > 0 ? prepMeta.openingJitterDeg : 4.5) *
              openingRatio *
              this.prepWaitPenaltyFactor +
            (this.squeezeActiveTimer > 0 ? 2.4 : 0),
          timeSec: this.timeSec,
        });

        if (launch) {
          const gravityScale = this.getGravityScale(isMorningWood);
          this.actualPitchDeg = launch.finalPitchDeg;
          this.emittedCount++;
          const planetRadiusMult = isHeavyGravity ? 1.22 : isLowGravity ? 1.12 : 1.0;
          const baseRadius =
            (this.volumeRatio > dMod.dripThreshold ? 4.8 : 3.2) *
            dMod.radiusScale *
            planetRadiusMult *
            (pressureBoost > 1 ? 1.08 : 1);
          this.pool.spawn({
            x: emitterX,
            y: emitterY,
            z: emitterZ,
            vx: launch.vx,
            vy: launch.vy,
            vz: launch.vz,
            radius: baseRadius,
            maxAge: 4.5,
            isMainStream: true,
            gravityScale,
          });

          // Coherent bifurcation secondary stream (smoothly swaying fork instead of noisy spray)
          if (hasBifurcation || dMod.bifurcate) {
            const sideSign = Math.sin(this.timeSec * 1.35) >= 0 ? 1 : -1;
            const forkAngle = 11.5 + Math.sin(this.timeSec * 3.1) * 3.2 + (Math.random() - 0.5) * 1.4;
            const spreadRad = (forkAngle * sideSign * Math.PI) / 180;
            const pitchRad =
              ((launch.finalPitchDeg + Math.cos(this.timeSec * 2.7) * 2.4 + (Math.random() - 0.5) * 1.6) *
                Math.PI) /
              180;
            const yawRad = (launch.finalYawDeg * Math.PI) / 180 + spreadRad;
            const secSpeed = launch.speed * 0.78;
            this.pool.spawn({
              x: emitterX,
              y: emitterY,
              z: emitterZ,
              vx: secSpeed * Math.cos(pitchRad) * Math.cos(yawRad),
              vy: secSpeed * Math.sin(pitchRad),
              vz: secSpeed * Math.cos(pitchRad) * Math.sin(yawRad),
              radius: 3.1 * dMod.radiusScale * planetRadiusMult,
              maxAge: 4.2,
              isMainStream: false,
              gravityScale,
            });
          }
        }
      }
    }

    // 7. Step physics & anti-tunneling segment-plane collisions
    stepPhysics(this.pool, dt, env.gravity, env.windSpeed);
    stepSplashes(this.splashes, dt, env.gravity);
    this.hitThisStep = false;
    this.missThisStep = false;
    this.resolveCollisions();

    // Time-based DMC rank drop: while missing out of bounds (no hit in step), drop 1 tier every 0.3s
    if (this.hitThisStep) {
      this.missDropTimer = 0;
    } else if (this.missThisStep) {
      this.missDropTimer += dt;
      while (this.missDropTimer >= 0.3) {
        this.missDropTimer -= 0.3;
        this.dropStyleRankOneTier();
      }
    }

    // 8. Dynamic ice freezing evolution & slip detection (GDD L225)
    if (isFreezing) {
      for (const d of this.decals) {
        if (d.state === 'liquid') {
          d.freezeProgress += dt / WORLD.freezeDurationSec;
          if (d.freezeProgress >= 1) {
            d.freezeProgress = 1;
            d.state = 'ice';
            this.sound.playFreeze();
          }
        }
      }
    }

    // Player foot vs ice collision (only if standing near floor)
    if (this.playerY < 0.12) {
      for (const d of this.decals) {
        if (d.state !== 'ice') continue;
        const dist = Math.hypot(this.playerX - d.x, this.playerZ - d.z);
        if (dist < d.radius + WORLD.playerFootRadius * 0.72) {
          this.slipVx = moveX !== 0 ? Math.sign(moveX) * 2.2 : -1.8;
          this.triggerGameOver('SLIP_AND_FALL');
          return;
        }
      }
    }

    // 9. Cleanliness & ceiling breach checks
    if (this.cleanliness <= 0) {
      this.cleanliness = 0;
      this.triggerGameOver('FLOOD_ALERT');
      return;
    }

    const breachLimit = isMorningWood
      ? WORLD.ceilingBreachThreshold * 2
      : WORLD.ceilingBreachThreshold;
    if (this.ceilingHits >= breachLimit) {
      this.triggerGameOver('CEILING_BREACH');
      return;
    }

    // 10. Check stage clear when bladder emptied and particles settled
    if (this.volumeRatio <= 0) {
      let activeCount = 0;
      for (const p of this.pool.pool) {
        if (p.active) activeCount++;
      }
      if (activeCount === 0) {
        this.triggerClear();
      }
    }
  }

  private getToiletFillRatio(): number {
    if (this.emittedCount <= 0) return 0;
    const drained = Math.max(0, 1 - this.volumeRatio);
    const ratio = (this.collectedVolume / this.emittedCount) * drained;
    return Math.max(0, Math.min(1, ratio));
  }

  private resolveCollisions(): void {
    const cx = WORLD.toiletCenterX;
    const cz = WORLD.toiletCenterZ;
    const fill = this.getToiletFillRatio();
    const currentWaterY =
      WORLD.toiletWaterY + (WORLD.toiletWaterMaxY - WORLD.toiletWaterY) * fill;
    const waterExpand = 1 + fill * 0.14;

    for (const p of this.pool.pool) {
      if (!p.active) continue;

      // 1. Ceiling & hanging lamp check
      if (p.prevY <= WORLD.ceilingY && p.y > WORLD.ceilingY) {
        p.active = false;
        this.handleCeilingHit(p.x, WORLD.ceilingY, p.z, true);
        continue;
      }

      const distLamp = Math.hypot(p.x - WORLD.lampX, p.y - WORLD.lampY, p.z - WORLD.lampZ);
      if (distLamp < WORLD.lampRadius) {
        p.active = false;
        this.handleCeilingHit(WORLD.lampX, WORLD.lampY, WORLD.lampZ, true);
        continue;
      }

      // 2. Upright toilet lid / tank front face (overshooting slightly high hits lid!)
      if (p.prevX <= WORLD.toiletLidX && p.x > WORLD.toiletLidX) {
        const denom = p.x - p.prevX;
        const t = denom > 0.0001 ? (WORLD.toiletLidX - p.prevX) / denom : 0;
        const hitY = p.prevY + (p.y - p.prevY) * t;
        const hitZ = p.prevZ + (p.z - p.prevZ) * t;
        if (
          hitY >= WORLD.toiletRimY &&
          hitY <= WORLD.toiletLidMaxY &&
          Math.abs(hitZ - cz) <= WORLD.toiletLidHalfZ
        ) {
          p.active = false;
          this.handleLidHit(WORLD.toiletLidX, hitY, hitZ);
          continue;
        }
      }

      // 3. Back wall (z <= backWallZ) or Right wall (x >= rightWallX) — super high shots hit wall!
      if (p.prevZ >= WORLD.backWallZ && p.z < WORLD.backWallZ && p.y > 0) {
        const denom = p.prevZ - p.z;
        const t = denom > 0.0001 ? (p.prevZ - WORLD.backWallZ) / denom : 0;
        const hitX = p.prevX + (p.x - p.prevX) * t;
        const hitY = p.prevY + (p.y - p.prevY) * t;
        p.active = false;
        this.handleWallHit(hitX, hitY, WORLD.backWallZ);
        continue;
      }
      if (p.prevX <= WORLD.rightWallX && p.x > WORLD.rightWallX && p.y > 0) {
        const denom = p.x - p.prevX;
        const t = denom > 0.0001 ? (WORLD.rightWallX - p.prevX) / denom : 0;
        const hitY = p.prevY + (p.y - p.prevY) * t;
        const hitZ = p.prevZ + (p.z - p.prevZ) * t;
        p.active = false;
        this.handleWallHit(WORLD.rightWallX, hitY, hitZ);
        continue;
      }

      // 4. Toilet Rim plane (prevY >= rimY && y < rimY)
      if (p.prevY >= WORLD.toiletRimY && p.y < WORLD.toiletRimY) {
        const denom = p.prevY - p.y;
        const t = denom > 0.0001 ? (p.prevY - WORLD.toiletRimY) / denom : 0;
        const hitX = p.prevX + (p.x - p.prevX) * t;
        const hitZ = p.prevZ + (p.z - p.prevZ) * t;

        const waterScale = (this.level.env.traits.includes('SEAT_DOWN') ? 0.80 : 0.98) * waterExpand;
        const inWaterZone = isInsideEllipse(
          hitX,
          hitZ,
          cx,
          cz,
          WORLD.toiletWaterRx * waterScale,
          WORLD.toiletWaterRz * waterScale
        );
        const inRimZone = isInsideEllipse(
          hitX,
          hitZ,
          cx,
          cz,
          WORLD.toiletRimRx,
          WORLD.toiletRimRz
        );

        if (inRimZone && !inWaterZone) {
          const distRatio = Math.hypot(
            (hitX - cx) / WORLD.toiletRimRx,
            (hitZ - cz) / WORLD.toiletRimRz
          );
          if (distRatio < 0.86) {
            // Inner ceramic wall -> Silent Zone (+70), slides down into water!
            p.active = false;
            this.handleInnerWallHit(hitX, WORLD.toiletRimY - 0.02, hitZ, p.isMainStream);
            continue;
          } else {
            // Outer rim / seat ring -> Miss stain
            p.active = false;
            this.handleRimHit(hitX, WORLD.toiletRimY, hitZ);
            continue;
          }
        }
      }

      // 5. Rising Toilet Water plane (prevY >= currentWaterY && y < currentWaterY)
      if (p.prevY >= currentWaterY && p.y < currentWaterY) {
        const denom = p.prevY - p.y;
        const t = denom > 0.0001 ? (p.prevY - currentWaterY) / denom : 0;
        const hitX = p.prevX + (p.x - p.prevX) * t;
        const hitZ = p.prevZ + (p.z - p.prevZ) * t;
        const waterScale = (this.level.env.traits.includes('SEAT_DOWN') ? 0.86 : 1.04) * waterExpand;

        if (
          isInsideEllipse(
            hitX,
            hitZ,
            cx,
            cz,
            WORLD.toiletWaterRx * waterScale,
            WORLD.toiletWaterRz * waterScale
          )
        ) {
          const isBullseye = isInsideEllipse(
            hitX,
            hitZ,
            cx,
            cz,
            WORLD.toiletWaterRx * 0.56,
            WORLD.toiletWaterRz * 0.56
          );
          p.active = false;
          this.handleWaterHit(hitX, currentWaterY, hitZ, p.isMainStream, isBullseye);
          continue;
        }
      }

      // 6. Floor plane (too close / short shots hit floor)
      if (p.prevY >= 0 && p.y < 0) {
        const denom = p.prevY - p.y;
        const t = denom > 0.0001 ? p.prevY / denom : 0;
        const hitX = p.prevX + (p.x - p.prevX) * t;
        const hitZ = p.prevZ + (p.z - p.prevZ) * t;
        p.active = false;
        this.handleFloorHit(hitX, hitZ);
      }
    }
  }

  private getStyleRank(meter: number): StyleRank {
    for (let i = STYLE_RANKS.length - 1; i >= 0; i--) {
      if (meter >= STYLE_RANKS[i].min) {
        return STYLE_RANKS[i].rank;
      }
    }
    return 'NONE';
  }

  private dropStyleRankOneTier(): void {
    if (this.styleMeter >= 500) {
      this.styleMeter = 450;
    } else if (this.styleMeter >= 400) {
      this.styleMeter = 350;
    } else if (this.styleMeter >= 300) {
      this.styleMeter = 250;
    } else if (this.styleMeter >= 200) {
      this.styleMeter = 150;
    } else if (this.styleMeter >= 100) {
      this.styleMeter = 50;
    } else {
      this.styleMeter = 0;
    }
  }

  private getFinalRankByAccuracy(accuracy: number, total: number): StyleRank {
    if (this.phase === 'gameover') return 'F';
    if (total === 0) return 'NONE';
    if (accuracy >= 97) return 'SSS';
    if (accuracy >= 93) return 'SS';
    if (accuracy >= 86) return 'S';
    if (accuracy >= 76) return 'A';
    if (accuracy >= 64) return 'B';
    return 'C';
  }

  private addStyle(delta: number): void {
    const prevRank = this.getStyleRank(this.styleMeter);
    this.styleMeter = Math.max(0, Math.min(599.9, this.styleMeter + delta));
    if (this.styleMeter > this.maxStyleMeter) {
      this.maxStyleMeter = this.styleMeter;
    }
    const nextRank = this.getStyleRank(this.styleMeter);
    if (nextRank !== prevRank) {
      const prevIdx = STYLE_RANKS.findIndex((r) => r.rank === prevRank);
      const nextIdx = STYLE_RANKS.findIndex((r) => r.rank === nextRank);
      if (nextIdx > prevIdx) {
        this.sound.playRankUp();
      }
    }
  }

  private handleWaterHit(
    x: number,
    y: number,
    z: number,
    isMain = true,
    isBullseye = false
  ): void {
    this.hitsPerfect++;
    this.hitThisStep = true;
    this.lastHitTimeSec = this.timeSec;
    this.silentStreak = 0;
    if (isMain) this.collectedVolume += 1.0;
    this.combo++;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    if (isBullseye) {
      this.bullseyeStreak++;
    } else {
      this.bullseyeStreak = Math.max(0, this.bullseyeStreak - 1);
    }
    this.cleanliness = Math.min(100, this.cleanliness + WORLD.cleanlinessGainWater);
    const bullseyeMult = isBullseye
      ? Math.min(2.5, 1 + Math.floor(this.bullseyeStreak / 15) * 0.25)
      : 1;
    this.addStyle(GAME_CONFIG.styleGainWater + (isBullseye ? 1.1 : 0));
    const bonus = Math.min(2, 1 + Math.floor(this.combo / 25) * 0.25) * bullseyeMult;
    const pts = Math.round(100 * bonus);
    this.score += pts;

    const isHeavyGravity = this.level.env.gravityG >= 1.8;
    const isLowGravity = this.level.env.gravityG <= 0.25;
    if (isHeavyGravity) {
      this.sound.playHeavySplash();
      this.impactShake = Math.min(1, this.impactShake + 0.35);
      // Jupiter heavy impact creates dramatic foam burst even on water hit
      if (Math.random() < 0.35) {
        this.spawnSplashBurst(x, y + 0.03, z, 0xfff3bf, 3, 2.35);
      }
    } else {
      this.sound.playWaterHit(this.combo);
      if (isLowGravity && Math.random() < 0.18) {
        // Moon/Asteroid floating pearl micro-droplet
        this.spawnSplashBurst(x, y + 0.03, z, 0xfff3bf, 1, 0.75);
      }
    }

    if (this.hitTextCooldown <= 0) {
      if (isBullseye && this.bullseyeStreak >= 15) {
        this.spawnFloatingText(
          `+${pts} 靶心连击 x${bullseyeMult.toFixed(2)}!`,
          x,
          y + 0.36,
          z,
          0xffe800,
          true
        );
      } else {
        this.spawnFloatingText(`+${pts} PERFECT!`, x, y + 0.34, z, 0xffd43b, true);
      }
      this.hitTextCooldown = 0.42;
    }
  }

  private handleInnerWallHit(x: number, y: number, z: number, isMain = true): void {
    this.hitsGood++;
    this.hitThisStep = true;
    this.lastHitTimeSec = this.timeSec;
    this.bullseyeStreak = 0;
    this.silentStreak++;
    this.silentZoneTimer = 0.75;
    if (isMain) this.collectedVolume += 0.88;
    this.combo++;
    if (this.combo > this.maxCombo) this.maxCombo = this.combo;
    this.cleanliness = Math.min(
      100,
      this.cleanliness + WORLD.cleanlinessGainInnerWall
    );
    const isStealthMood =
      this.level.env.temperature <= 8 ||
      (this.ghostElapsed >= 0 && this.ghostElapsed < 1.8);
    const silentBonus =
      (this.silentStreak >= 6 ? 25 : 0) + (isStealthMood ? 30 : 0);
    const pts = 70 + silentBonus;
    this.addStyle(
      GAME_CONFIG.styleGainInnerWall + (this.silentStreak >= 6 ? 1.0 : 0.4)
    );
    this.score += pts;
    this.sound.playSilentCeramicHit(this.silentStreak);
    // Clean silent hit: NO splash burst
    if (this.hitTextCooldown <= 0) {
      const label =
        isStealthMood
          ? `+${pts} 潜行消音!`
          : this.silentStreak >= 6
          ? `+${pts} 静音大师`
          : `+${pts} 静音内壁`;
      this.spawnFloatingText(label, x, y + 0.28, z, 0x20c997, this.silentStreak >= 6);
      this.hitTextCooldown = 0.5;
    }
  }

  private getUrinePal(): UrinePalette {
    const env = this.level.env;
    const isDark = env.diseases.includes('DEHYDRATION');
    const isMars = env.gravityG > 0.25 && env.gravityG < 0.6;
    return getUrinePalette(isDark, isMars);
  }

  private getCleanLossFactor(): number {
    return this.level.env.traits.includes('MORNING_WOOD') ? 0.55 : 1.0;
  }

  private isProtectedByFork(): boolean {
    return this.isForkActive && this.timeSec - this.lastHitTimeSec <= 0.28;
  }

  private handleLidHit(x: number, y: number, z: number): void {
    const protectedFork = this.isProtectedByFork();
    if (!protectedFork) {
      this.hitsMiss++;
      this.missThisStep = true;
      this.combo = 0;
      this.bullseyeStreak = 0;
      this.silentStreak = 0;
      this.cleanliness = Math.max(
        0,
        this.cleanliness - WORLD.cleanlinessLossRim * this.getCleanLossFactor()
      );
      this.triggerMissVibrate(32);
    } else {
      this.hitThisStep = true;
    }
    this.sound.playRimHit();
    const isHeavy = this.level.env.gravityG >= 1.8;
    if (isHeavy && !protectedFork) this.impactShake = Math.min(1, this.impactShake + 0.45);
    this.spawnSplashBurst(
      x - 0.02,
      y,
      z,
      this.getUrinePal().splash,
      isHeavy ? 6 : 3,
      isHeavy ? 1.9 : 1.2
    );
    if (this.surfaceStains.length < 45) {
      const nearby = this.surfaceStains.find(
        (st) => st.surface === 'lid' && Math.hypot(st.y - y, st.z - z) < 0.06
      );
      if (nearby) {
        nearby.radius = Math.min(0.044, nearby.radius + 0.004);
      } else {
        this.surfaceStains.push({
          id: this.nextDecalId++,
          x,
          y,
          z,
          radius: 0.022,
          surface: 'lid',
        });
      }
    }
    if (!protectedFork && this.hitTextCooldown <= 0) {
      this.spawnFloatingText('滋到马桶盖!', x, y + 0.16, z, PALETTE.coralAlert, false);
      this.hitTextCooldown = 0.55;
    }
  }

  private handleWallHit(x: number, y: number, z: number): void {
    const protectedFork = this.isProtectedByFork();
    if (!protectedFork) {
      this.hitsMiss++;
      this.missThisStep = true;
      this.combo = 0;
      this.bullseyeStreak = 0;
      this.silentStreak = 0;
      this.cleanliness = Math.max(
        0,
        this.cleanliness - WORLD.cleanlinessLossCeiling * 0.7 * this.getCleanLossFactor()
      );
      this.triggerMissVibrate(28);
    } else {
      this.hitThisStep = true;
    }
    this.sound.playWallHit();
    const isHeavy = this.level.env.gravityG >= 1.8;
    if (isHeavy && !protectedFork) this.impactShake = Math.min(1, this.impactShake + 0.4);
    this.spawnSplashBurst(
      x - 0.02,
      y,
      z,
      this.getUrinePal().splash,
      isHeavy ? 6 : 3,
      isHeavy ? 1.85 : 1.15
    );
    if (this.surfaceStains.length < 55) {
      const nearby = this.surfaceStains.find(
        (st) => st.surface === 'wall' && Math.hypot(st.x - x, st.y - y) < 0.10
      );
      if (nearby) {
        nearby.radius = Math.min(0.052, nearby.radius + 0.005);
      } else {
        this.surfaceStains.push({
          id: this.nextDecalId++,
          x,
          y,
          z,
          radius: 0.024,
          surface: 'wall',
        });
      }
    }
    if (!protectedFork && this.hitTextCooldown <= 0) {
      this.spawnFloatingText('滋到墙上了!', x - 0.1, y + 0.12, z, PALETTE.coralAlert, false);
      this.hitTextCooldown = 0.55;
    }
  }

  private handleRimHit(x: number, y: number, z: number): void {
    const protectedFork = this.isProtectedByFork();
    if (!protectedFork) {
      this.hitsMiss++;
      this.missThisStep = true;
      this.combo = 0;
      this.bullseyeStreak = 0;
      this.silentStreak = 0;
      this.cleanliness = Math.max(
        0,
        this.cleanliness - WORLD.cleanlinessLossRim * this.getCleanLossFactor()
      );
      this.triggerMissVibrate(30);
    } else {
      this.hitThisStep = true;
    }
    this.sound.playRimHit();
    const isHeavy = this.level.env.gravityG >= 1.8;
    if (isHeavy && !protectedFork) this.impactShake = Math.min(1, this.impactShake + 0.45);
    this.spawnSplashBurst(
      x,
      y,
      z,
      this.getUrinePal().splash,
      isHeavy ? 5 : 3,
      isHeavy ? 1.75 : 1.0
    );

    const nearby = this.rimStains.find((s) => Math.hypot(s.x - x, s.z - z) < 0.08);
    if (nearby) {
      nearby.radius = Math.min(0.075, nearby.radius + 0.006);
    } else if (this.rimStains.length < WORLD.maxRimStains) {
      this.rimStains.push({ id: this.nextDecalId++, x, z, radius: 0.032 });
    }
    if (!protectedFork && this.hitTextCooldown <= 0) {
      this.spawnFloatingText('滋到马桶圈!', x, y + 0.18, z, PALETTE.coralAlert, false);
      this.hitTextCooldown = 0.55;
    }
  }

  private handleFloorHit(x: number, z: number): void {
    const protectedFork = this.isProtectedByFork();
    if (!protectedFork) {
      this.hitsMiss++;
      this.missThisStep = true;
      this.combo = 0;
      this.bullseyeStreak = 0;
      this.silentStreak = 0;
      this.cleanliness = Math.max(
        0,
        this.cleanliness - WORLD.cleanlinessLossFloor * this.getCleanLossFactor()
      );
      this.triggerMissVibrate(26);
    } else {
      this.hitThisStep = true;
    }
    this.sound.playFloorHit();
    const isHeavy = this.level.env.gravityG >= 1.8;
    if (isHeavy && !protectedFork) this.impactShake = Math.min(1, this.impactShake + 0.5);
    this.spawnSplashBurst(
      x,
      0.02,
      z,
      this.getUrinePal().splash,
      isHeavy ? 6 : 3,
      isHeavy ? 1.8 : 1.0
    );

    // Clamp decals inside room area for nice incident map rendering
    const dx = Math.max(0.15, Math.min(3.75, x));
    const dz = Math.max(-0.95, Math.min(0.95, z));

    const nearby = this.decals.find(
      (d) => d.state === 'liquid' && Math.hypot(d.x - dx, d.z - dz) < 0.22
    );
    if (nearby) {
      nearby.radius = Math.min(0.32, nearby.radius + 0.018);
    } else if (this.decals.length < WORLD.maxFloorDecals) {
      this.decals.push({
        id: this.nextDecalId++,
        x: dx,
        z: dz,
        radius: 0.14,
        state: 'liquid',
        freezeProgress: 0,
      });
    }
  }

  private handleCeilingHit(x: number, y: number, z: number, spark: boolean): void {
    this.hitsMiss++;
    this.missThisStep = true;
    this.combo = 0;
    this.ceilingHits++;
    this.cleanliness = Math.max(
      0,
      this.cleanliness - WORLD.cleanlinessLossCeiling * this.getCleanLossFactor()
    );
    if (spark) {
      this.sparkFlash = 1;
      this.sound.playElectricZap();
      this.spawnSplashBurst(x, y, z, PALETTE.acidYellow, 6, 2.0);
      if (this.hitTextCooldown <= 0) {
        this.spawnFloatingText('⚡ 漏电警告!', x, y - 0.15, z, PALETTE.coralAlert, true);
        this.hitTextCooldown = 0.45;
      }
    }
  }

  private spawnSplashBurst(
    x: number,
    y: number,
    z: number,
    color: number,
    count: number,
    speed: number
  ): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const size =
        GAME_CONFIG.splashSizeMin +
        Math.random() * (GAME_CONFIG.splashSizeMax - GAME_CONFIG.splashSizeMin);
      this.splashes.spawn(
        x,
        y,
        z,
        Math.cos(a) * speed * (0.4 + Math.random() * 0.7),
        speed * (0.85 + Math.random() * 0.95),
        Math.sin(a) * speed * 0.5,
        color,
        size,
        0.42 + Math.random() * 0.25
      );
    }
  }

  private spawnFloatingText(
    label: string,
    x: number,
    y: number,
    z: number,
    color: number,
    big: boolean
  ): void {
    if (!this.app) return;
    const pos = project3D(x, y, z, this.originX, this.originY, this.renderScale);
    const style = new TextStyle({
      fontSize: Math.round((big ? 19 : 14) * Math.max(0.75, this.renderScale)),
      fontWeight: '900',
      fill: color,
      stroke: { color: PALETTE.navyDenim, width: big ? 4 : 3 },
      fontFamily: '-apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif',
    });
    const text = new Text({ text: label, style });
    text.anchor.set(0.5);
    text.x = pos.sx;
    text.y = pos.sy;
    this.floatLayer.addChild(text);
    this.floatingLabels.push({ text, life: 0, maxLife: 0.72, vy: 52 });
  }

  private buildGameOverInfo(reason: GameOverReason): GameOverInfo {
    if (reason !== 'FLOOD_ALERT') {
      return GAME_OVER_META[reason];
    }

    const wallCount = this.surfaceStains.filter((s) => s.surface === 'wall').length;
    const lidCount = this.surfaceStains.filter((s) => s.surface === 'lid').length;
    const rimCount = this.rimStains.length;
    const iceCount = this.decals.filter((d) => d.state === 'ice').length;
    const liquidCount = this.decals.filter((d) => d.state === 'liquid').length;

    const totalSpots = wallCount + lidCount + rimCount + iceCount + liquidCount;
    const maxCategory = Math.max(wallCount, lidCount, rimCount, iceCount * 2, liquidCount);

    if (iceCount >= 3 && iceCount * 2 >= maxCategory) {
      return {
        reason: 'FLOOD_ALERT',
        title: '卫生间冰雕馆',
        subtitle: '零下环境配合惊人失误，地板已铺满黄金滑冰道，保洁阿姨进门当场来了个一字马。',
        sfxLabel: '“哇哦——溜冰场开张！”',
      };
    }
    if (wallCount >= 6 && wallCount >= maxCategory * 0.7) {
      return {
        reason: 'FLOOD_ALERT',
        title: '现代壁画大师',
        subtitle: '墙壁已被你的黄金抽象派涂鸦彻底淹没，保洁阿姨含泪拍照发了朋友圈。',
        sfxLabel: '“这是行为艺术？！”',
      };
    }
    if (lidCount >= 6 && lidCount >= maxCategory * 0.7) {
      return {
        reason: 'FLOOD_ALERT',
        title: '盖上画家',
        subtitle: '大半泡全滋马桶盖上了，下一位推门的人沉默了足足十秒。',
        sfxLabel: '“谁瞄的盖子啊！”',
      };
    }
    if (rimCount >= 6 && rimCount >= maxCategory * 0.7) {
      return {
        reason: 'FLOOD_ALERT',
        title: '描边艺术家',
        subtitle: '完美避开了水池，把马桶圈精准均匀地刷了一层黄金釉。',
        sfxLabel: '“滴水不漏（全漏圈上）”',
      };
    }
    if (wallCount >= 3 && lidCount >= 3 && (liquidCount + iceCount) >= 3 && totalSpots >= 14) {
      return {
        reason: 'FLOOD_ALERT',
        title: '无差别覆盖',
        subtitle: '墙上、盖上、圈上、地上一个没落，堪称卫生间全景式立体打击！',
        sfxLabel: '“全方位无死角！”',
      };
    }
    if (liquidCount >= 8) {
      return {
        reason: 'FLOOD_ALERT',
        title: '黄金水帘洞',
        subtitle: '地面已汇成金色海洋，门缝开始向外渗水，整个楼层都响起了警报。',
        sfxLabel: '“谁干的！站住！”',
      };
    }
    return GAME_OVER_META.FLOOD_ALERT;
  }

  private triggerGameOver(reason: GameOverReason): void {
    this.phase = 'gameover';
    this.gameOverReason = reason;
    this.gameOverInfo = this.buildGameOverInfo(reason);
    this.earnedPoints = computeGoldenPoints('F', this.level.levelId);
    this.callbacks.onPointsEarned?.(this.earnedPoints);
    if (reason === 'SLIP_AND_FALL') {
      this.sound.playSlip();
    } else if (reason === 'CEILING_BREACH') {
      this.sound.playElectricZap();
    } else {
      this.sound.playGameOver();
    }
    this.saveCurrentRecord(reason);
    this.pushHudSnapshot();
  }

  private triggerClear(): void {
    this.phase = 'cleared';
    this.gameOverReason = null;
    this.gameOverInfo = null;
    const total = this.hitsPerfect + this.hitsGood + this.hitsMiss;
    const accuracy =
      total > 0 ? Math.round(((this.hitsPerfect + this.hitsGood) / total) * 100) : 100;
    const finalRank = this.getFinalRankByAccuracy(accuracy, total);
    this.earnedPoints = computeGoldenPoints(finalRank, this.level.levelId);
    this.callbacks.onPointsEarned?.(this.earnedPoints);
    this.sound.playClearFanfare();
    this.saveCurrentRecord('cleared');
    this.pushHudSnapshot();
  }

  private saveCurrentRecord(outcome: 'cleared' | GameOverReason): void {
    const total = this.hitsPerfect + this.hitsGood + this.hitsMiss;
    const accuracy =
      total > 0 ? Math.round(((this.hitsPerfect + this.hitsGood) / total) * 100) : 0;

    this.callbacks.onRecordSave({
      levelId: this.level.levelId,
      seed: this.level.seed,
      highScore: this.score,
      accuracy,
      achievedAt: new Date().toISOString(),
      envSnapshot: {
        planet: this.level.env.planet,
        gravity: this.level.env.gravity,
        temperature: this.level.env.temperature,
        windSpeed: this.level.env.windSpeed,
        age: this.level.env.age,
        traits: [...this.level.env.traits],
      },
      outcome,
    });
  }

  private pushHudSnapshot(): void {
    const env = this.level.env;
    const isMorningWood = env.traits.includes('MORNING_WOOD');
    const isOldLegend = env.age >= 75 && isMorningWood;
    const total = this.hitsPerfect + this.hitsGood + this.hitsMiss;
    const accuracy =
      total > 0 ? Math.round(((this.hitsPerfect + this.hitsGood) / total) * 100) : 100;

    this.callbacks.onHudUpdate({
      phase: this.phase,
      levelId: this.level.levelId,
      seed: this.level.seed,
      env,
      volumeRatio: this.volumeRatio,
      toiletFillRatio: this.getToiletFillRatio(),
      score: this.score,
      combo: this.combo,
      maxCombo: this.maxCombo,
      styleMeter: Math.round(this.styleMeter),
      styleRank: this.getStyleRank(this.styleMeter),
      maxStyleRank:
        this.phase === 'cleared' || this.phase === 'gameover'
          ? this.getFinalRankByAccuracy(accuracy, total)
          : this.getStyleRank(this.maxStyleMeter),
      cleanliness: Math.round(this.cleanliness),
      elapsedSec: this.elapsedSec,
      timeLimitSec: WORLD.timeLimitSec,
      fireCountdown: this.fireCountdown,
      playerPitchDeg: Math.round(this.playerPitchDeg),
      actualPitchDeg: Math.round(this.actualPitchDeg),
      playerYawDeg: Math.round(this.playerYawDeg),
      isMorningWood,
      isOldLegend,
      isShivering: this.shiverActiveTimer > 0,
      isGhostScare: this.ghostElapsed >= 0 && this.ghostElapsed < 1.8,
      isFreezingEnv: env.temperature <= 0,
      isColdEnv: env.temperature <= 14,
      aimDistanceStatus: this.getAimDistanceInfo().status,
      prepTimeLeft: Number(this.prepTimeLeft.toFixed(1)),
      prepDuration: this.prepDurationSec,
      prepStatus: this.prepStatus,
      prepStatusLabel: this.getPrepStatusMeta().label,
      openingPenaltyRatio:
        this.phase === 'playing' && this.openingPenaltyDuration > 0
          ? Math.max(0, Math.min(1, this.openingPenaltyTimer / this.openingPenaltyDuration))
          : 0,
      launchBannerActive: this.phase === 'playing' && this.launchBannerTimer > 0,
      squeezeCooldownRatio: Math.max(
        0,
        Math.min(1, this.squeezeCooldown / this.squeezeCooldownSec)
      ),
      squeezeActive: this.squeezeActiveTimer > 0,
      needStepForward:
        this.phase === 'playing' &&
        this.volumeRatio > 0 &&
        this.volumeRatio < 0.36 &&
        this.getDistanceToToilet() > 1.72,
      isSilentZone: this.silentZoneTimer > 0,
      bullseyeStreak: this.bullseyeStreak,
      ceilingWarnRatio: Math.min(
        1,
        this.ceilingHits /
          (isMorningWood
            ? WORLD.ceilingBreachThreshold * 2
            : WORLD.ceilingBreachThreshold)
      ),
      orbitHeight: Number(this.playerY.toFixed(2)),
      hitsPerfect: this.hitsPerfect,
      hitsGood: this.hitsGood,
      hitsMiss: this.hitsMiss,
      accuracy,
      earnedPoints: this.earnedPoints,
      gameOver: this.gameOverInfo,
      incident: {
        playerX: this.playerX,
        playerZ: this.playerZ,
        decals: this.decals.map((d) => ({ ...d })),
        rimStains: this.rimStains.map((s) => ({ ...s })),
        ceilingHits: this.ceilingHits,
      },
      muted: this.sound.isMuted(),
      musicMuted: this.sound.isMusicMuted(),
      vibrationEnabled: this.vibrationEnabled,
    });
  }

  // ---- 2.5D Minimalist Vector Rendering (PixiJS v8) ----

  private proj(x: number, y: number, z: number): { sx: number; sy: number } {
    return project3D(x, y, z, this.originX, this.originY, this.renderScale);
  }

  private render(): void {
    if (this.fallbackCtx) {
      this.renderFallbackCanvas2D(this.fallbackCtx);
      return;
    }
    if (!this.app) return;
    this.renderBackground();
    this.renderDecals();
    this.renderToilet();
    this.renderCharacter();
    this.renderStreamAndPreview();
    this.renderEffects();
  }

  private renderFallbackCanvas2D(ctx: CanvasRenderingContext2D): void {
    const s = this.renderScale;
    const env = this.level.env;
    const planet = PLANETS[env.planet];
    const hex = (n: number) => `#${n.toString(16).padStart(6, '0')}`;

    ctx.clearRect(0, 0, this.viewW, this.viewH);
    ctx.fillStyle = '#e4f1ec';
    ctx.fillRect(0, 0, this.viewW, this.viewH);

    ctx.save();
    ctx.translate(this.camX, this.camY);
    ctx.scale(this.camZoom, this.camZoom);

    // Back wall / WebP planet scene
    const bgImg = this.fallbackImages
      ? env.planet === 'Mars'
        ? this.fallbackImages.bgMars
        : env.planet === 'Jupiter'
        ? this.fallbackImages.bgJupiter
        : this.fallbackImages.bgEarth
      : null;

    if (bgImg && bgImg.width > 0 && bgImg.height > 0) {
      const scale = Math.max(this.viewW / bgImg.width, this.viewH / bgImg.height);
      const drawW = bgImg.width * scale;
      const drawH = bgImg.height * scale;
      const drawX = (this.viewW - drawW) * 0.5;
      const drawY = (this.viewH - drawH) * 0.5;
      ctx.drawImage(bgImg, drawX, drawY, drawW, drawH);

      const guideA = this.proj(WORLD.floorMinX, 0.005, 0);
      const guideB = this.proj(WORLD.floorMaxX, 0.005, 0);
      ctx.beginPath();
      ctx.moveTo(guideA.sx, guideA.sy);
      ctx.lineTo(guideB.sx, guideB.sy);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.48)';
      ctx.lineWidth = 2.5 * s;
      ctx.stroke();
    } else {
      // Back wall fallback
      const wTL = this.proj(-0.15, WORLD.ceilingY + 0.1, -1.05);
      const wBR = this.proj(4.15, 0, -1.05);
      ctx.fillStyle = hex(PALETTE.mintWall);
      ctx.fillRect(wTL.sx, wTL.sy, wBR.sx - wTL.sx, wBR.sy - wTL.sy);

      // Window
      const winTL = this.proj(0.85, 2.02, -1.05);
      const winBR = this.proj(2.15, 1.24, -1.05);
      ctx.fillStyle = hex(planet.skyTop);
      ctx.fillRect(winTL.sx, winTL.sy, winBR.sx - winTL.sx, winBR.sy - winTL.sy);
      ctx.strokeStyle = hex(PALETTE.navyDenim);
      ctx.lineWidth = 3 * s;
      ctx.strokeRect(winTL.sx, winTL.sy, winBR.sx - winTL.sx, winBR.sy - winTL.sy);

      // Floor slab
      const fTL = this.proj(-0.15, 0, -1.05);
      const fTR = this.proj(4.15, 0, -1.05);
      const fBR = this.proj(4.15, 0, 1.05);
      const fBL = this.proj(-0.15, 0, 1.05);
      ctx.beginPath();
      ctx.moveTo(fTL.sx, fTL.sy);
      ctx.lineTo(fTR.sx, fTR.sy);
      ctx.lineTo(fBR.sx, fBR.sy);
      ctx.lineTo(fBL.sx, fBL.sy);
      ctx.closePath();
      ctx.fillStyle = hex(PALETTE.mintTile);
      ctx.fill();
      ctx.strokeStyle = hex(PALETTE.navyDenim);
      ctx.lineWidth = 3 * s;
      ctx.stroke();
    }

    // Decals (with ice_decal.png sprite when loaded)
    for (const d of this.decals) {
      const pt = this.proj(d.x, 0, d.z);
      const rx = d.radius * WORLD.pixelsPerMeter * s;
      const ry = rx * WORLD.depthTilt * 0.72;
      if (d.state === 'ice' && this.fallbackImages) {
        ctx.drawImage(
          this.fallbackImages.iceDecal,
          pt.sx - rx * 1.12,
          pt.sy - ry * 1.12,
          rx * 2.25,
          ry * 2.25
        );
      } else {
        const urinePal = this.getUrinePal();
        const poly = getOrganicBlobPoints(pt.sx, pt.sy, rx, ry, d.id, 18);
        ctx.beginPath();
        ctx.moveTo(poly[0], poly[1]);
        for (let i = 2; i < poly.length; i += 2) {
          ctx.lineTo(poly[i], poly[i + 1]);
        }
        ctx.closePath();
        ctx.fillStyle = d.state === 'ice' ? '#eef9ff' : urinePal.cssFill;
        ctx.fill();
        ctx.strokeStyle = d.state === 'ice' ? '#a5d8ff' : urinePal.cssOutline;
        ctx.lineWidth = 1.8 * s;
        ctx.lineJoin = 'round';
        ctx.stroke();

        if (d.state !== 'ice') {
          for (const sat of getSatelliteOffsets(d.id)) {
            ctx.beginPath();
            ctx.ellipse(
              pt.sx + sat.ox * rx,
              pt.sy + sat.oy * ry,
              rx * sat.rScale,
              ry * sat.rScale,
              0,
              0,
              Math.PI * 2
            );
            ctx.fillStyle = urinePal.cssFill;
            ctx.fill();
            ctx.strokeStyle = urinePal.cssOutline;
            ctx.lineWidth = 1.2 * s;
            ctx.stroke();
          }
          // Glossy wet crescent
          ctx.beginPath();
          ctx.moveTo(pt.sx - rx * 0.42, pt.sy - ry * 0.22);
          ctx.quadraticCurveTo(
            pt.sx - rx * 0.08,
            pt.sy - ry * 0.56,
            pt.sx + rx * 0.32,
            pt.sy - ry * 0.26
          );
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
          ctx.lineWidth = Math.max(1.4, 2.0 * s);
          ctx.lineCap = 'round';
          ctx.stroke();
        }
      }
    }

    // Toilet ground shadow + PNG sprite
    const sh = this.proj(WORLD.toiletCenterX + 0.14, 0, WORLD.toiletCenterZ + 0.02);
    ctx.beginPath();
    ctx.ellipse(sh.sx, sh.sy + 6 * s, 128 * s, 44 * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(43, 58, 66, 0.13)';
    ctx.fill();

    if (this.fallbackImages) {
      const hasSeatDown = env.traits.includes('SEAT_DOWN');
      const tImg = hasSeatDown
        ? this.fallbackImages.toiletSeatDown
        : this.fallbackImages.toiletOpen;
      const tAnchor = this.proj(WORLD.toiletCenterX + 0.205, 0, WORLD.toiletCenterZ);
      const tH = 290 * s;
      const tW = tH * (tImg.width / Math.max(1, tImg.height));
      ctx.drawImage(tImg, tAnchor.sx - tW * 0.5, tAnchor.sy + 6 * s - tH * 0.85, tW, tH);
    } else {
      const rim = this.proj(WORLD.toiletCenterX, WORLD.toiletRimY, WORLD.toiletCenterZ);
      const water = this.proj(WORLD.toiletCenterX, WORLD.toiletWaterY, WORLD.toiletCenterZ);
      const rimRx = WORLD.toiletRimRx * WORLD.pixelsPerMeter * s;
      const rimRy = WORLD.toiletRimRz * WORLD.pixelsPerMeter * WORLD.depthTilt * s;
      ctx.beginPath();
      ctx.ellipse(rim.sx, rim.sy, rimRx, rimRy, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = hex(PALETTE.navyDenim);
      ctx.lineWidth = 3 * s;
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(water.sx, water.sy, rimRx * 0.68, rimRy * 0.68, 0, 0, Math.PI * 2);
      ctx.fillStyle = hex(PALETTE.waterBlue);
      ctx.fill();
    }

    // Character ground shadow + PNG sprite
    const base = this.proj(this.playerX, this.playerY, this.playerZ);
    const px = base.sx;
    const py = base.sy;
    const cShadow = this.proj(this.playerX, 0, this.playerZ);
    ctx.beginPath();
    ctx.ellipse(cShadow.sx, cShadow.sy, 57 * s, 24 * s, 0, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(43, 58, 66, 0.18)';
    ctx.fill();

    if (this.fallbackImages) {
      const isSlipping =
        this.phase === 'gameover' && this.gameOverReason === 'SLIP_AND_FALL';
      const isMorningWood = env.traits.includes('MORNING_WOOD');
      const isElder = env.age >= 65;

      const cImg = isSlipping
        ? this.fallbackImages.charSlip
        : isElder
        ? this.fallbackImages.charElderTorso
        : this.fallbackImages.charNormalTorso;
      const cH = (isSlipping ? 322.5 : isElder ? 382.5 : 408) * s;
      const cW = cH * (cImg.width / Math.max(1, cImg.height));
      const anchorY = isSlipping ? 0.72 : 0.94;
      ctx.save();
      ctx.translate(px, py + (isSlipping ? -36 * s : 6 * s));
      if (isMorningWood && !isSlipping) ctx.rotate(-0.06);
      ctx.drawImage(cImg, -cW * 0.5, -cH * anchorY, cW, cH);
      ctx.restore();

      if (!isSlipping) {
        const rig = this.getArmRigWorld();
        const shPt = this.proj(rig.shoulder.x, rig.shoulder.y, rig.shoulder.z);
        const elPt = this.proj(rig.elbow.x, rig.elbow.y, rig.elbow.z);
        const wrPt = this.proj(rig.wrist.x, rig.wrist.y, rig.wrist.z);

        // 1. Upper arm
        const uImg = isElder
          ? this.fallbackImages.armElderUpper
          : this.fallbackImages.armNormalUpper;
        const uW = (isElder ? 90 : 95) * s;
        const uH = uW * (uImg.height / Math.max(1, uImg.width));
        ctx.save();
        ctx.translate(shPt.sx, shPt.sy);
        ctx.rotate(-rig.upperAngleRad);
        ctx.drawImage(uImg, -uW * 0.219, -uH * 0.5, uW, uH);
        ctx.restore();

        // 2. Hand + flashlight (behind forearm cuff)
        const hImg = this.fallbackImages.flashlightHand;
        const hW = 87 * s;
        const hH = hW * (hImg.height / Math.max(1, hImg.width));
        ctx.save();
        ctx.translate(wrPt.sx, wrPt.sy);
        ctx.rotate(-rig.handAngleRad);
        ctx.drawImage(hImg, -hW * 0.16, -hH * 0.37, hW, hH);
        ctx.restore();

        // 3. Forearm (covers elbow cap & wrist cuff)
        const fImg = isElder
          ? this.fallbackImages.armElderForearm
          : this.fallbackImages.armNormalForearm;
        const fW = (isElder ? 76 : 82) * s;
        const fH = fW * (fImg.height / Math.max(1, fImg.width));
        ctx.save();
        ctx.translate(elPt.sx, elPt.sy);
        ctx.rotate(-rig.forearmAngleRad);
        ctx.drawImage(fImg, -fW * 0.181, -fH * 0.5, fW, fH);
        ctx.restore();
      }
    } else {
      ctx.fillStyle = hex(PALETTE.navyDenim);
      ctx.fillRect(px - 20 * s, py - 110 * s, 40 * s, 102 * s);
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = hex(PALETTE.navyDenim);
      ctx.lineWidth = 3 * s;
      ctx.beginPath();
      ctx.roundRect(px - 26 * s, py - 196 * s, 52 * s, 90 * s, 12 * s);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = hex(PALETTE.skin);
      ctx.beginPath();
      ctx.arc(px, py - 226 * s, 27 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Simulated drifting dashed preview arc ONLY during aiming (hidden once firing starts)
    if (this.phase === 'aiming' && this.fireCountdown <= 0 && this.volumeRatio > 0) {
      const isAiming = this.phase === 'aiming';
      const isMorningWood = env.traits.includes('MORNING_WOOD');
      const isOldLegend = env.age >= 75 && isMorningWood;
      const emitPos = this.getEmitterWorldPos();
      const distInfo = this.getAimDistanceInfo();
      const wobbleFactor = isAiming ? distInfo.wobbleFactor : 0;
      const wobblePitch = isAiming
        ? (Math.sin(this.timeSec * 2.5) * 6.8 + Math.sin(this.timeSec * 4.7 + 1.1) * 4.1) *
          wobbleFactor
        : 0;
      const wobbleGravity = isAiming
        ? env.gravity *
          (1 + Math.sin(this.timeSec * 1.9 + 0.5) * 0.22 * wobbleFactor)
        : env.gravity;
      const points = predictTrajectory(
        emitPos.x,
        emitPos.y,
        emitPos.z,
        {
          volumeRatio: this.volumeRatio,
          age: env.age,
          playerPitchDeg: this.playerPitchDeg + wobblePitch,
          playerYawDeg: this.playerYawDeg + this.getFacingYawDeg(),
          isMorningWood,
          isShivering: this.shiverActiveTimer > 0,
          hasBifurcation: env.traits.includes('BIFURCATION') || isOldLegend,
          isDrunk: env.traits.includes('DRUNK_SWAY'),
          diseases: env.diseases,
          timeSec: this.timeSec,
        },
        wobbleGravity,
        env.windSpeed,
        isAiming ? 26 : 20,
        0.042,
        this.getGravityScale(isMorningWood)
      );
      const outOfSweet = isAiming && distInfo.status !== 'optimal';
      const fade = isAiming
        ? this.getAimPreviewFade(points.length)
        : { alphaMult: 1, tailPow: 1, visibleDots: points.length };
      const dotLimit = Math.min(points.length, fade.visibleDots);
      for (let i = 0; i < dotLimit; i++) {
        const pt = this.proj(points[i].x, points[i].y, points[i].z);
        const tailT = Math.max(0, 1 - i / Math.max(1, dotLimit));
        const alpha =
          Math.pow(tailT, fade.tailPow) * fade.alphaMult * (isAiming ? 0.88 : 0.65);
        if (alpha <= 0.015) continue;
        ctx.beginPath();
        ctx.arc(pt.sx, pt.sy, (isAiming ? 4.6 : 3.2) * s, 0, Math.PI * 2);
        ctx.fillStyle = outOfSweet
          ? `rgba(255, 94, 58, ${alpha})`
          : isAiming
          ? `rgba(255, 212, 59, ${alpha})`
          : `rgba(255, 255, 255, ${alpha})`;
        ctx.fill();
        if (isAiming) {
          ctx.strokeStyle = `rgba(43, 58, 66, ${alpha * 0.65})`;
          ctx.lineWidth = 1.4 * s;
          ctx.stroke();
        }
      }
    }

    // Rising yellow urine + organic rim/lid/wall stains in Canvas2D fallback
    const urinePal = this.getUrinePal();
    const drawPoly2D = (poly: number[], fill: string, stroke?: string, lw = 1) => {
      if (poly.length < 6) return;
      ctx.beginPath();
      ctx.moveTo(poly[0], poly[1]);
      for (let i = 2; i < poly.length; i += 2) {
        ctx.lineTo(poly[i], poly[i + 1]);
      }
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = lw;
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
    };

    const fill = this.getToiletFillRatio();
    const waterY =
      WORLD.toiletWaterY + (WORLD.toiletWaterMaxY - WORLD.toiletWaterY) * fill;
    const waterPos = this.proj(WORLD.toiletCenterX, waterY, WORLD.toiletCenterZ);
    const waterRx = WORLD.toiletWaterRx * (1 + fill * 0.28) * WORLD.pixelsPerMeter * s;
    const waterRy =
      WORLD.toiletWaterRz * (1 + fill * 0.28) * WORLD.pixelsPerMeter * WORLD.depthTilt * 0.62 * s;
    if (fill > 0.01) {
      const blend = Math.min(1, fill * 1.45);
      const r = Math.round(0x74 + (urinePal.waterR - 0x74) * blend);
      const gCh = Math.round(0xc0 + (urinePal.waterG - 0xc0) * blend);
      const b = Math.round(0xfc + (urinePal.waterB - 0xfc) * blend);
      ctx.beginPath();
      ctx.ellipse(waterPos.sx, waterPos.sy, waterRx, waterRy, 0, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${r},${gCh},${b},${0.8 + blend * 0.16})`;
      ctx.fill();
    }
    for (const st of this.rimStains) {
      const sp = this.proj(st.x, WORLD.toiletRimY + 0.005, st.z);
      const rx = st.radius * WORLD.pixelsPerMeter * s;
      const poly = getOrganicBlobPoints(sp.sx, sp.sy, rx, rx * 0.55, st.id, 14);
      drawPoly2D(poly, urinePal.cssFill, urinePal.cssOutline, 1.1 * s);
    }
    for (const st of this.surfaceStains) {
      const sp = this.proj(st.x, st.y, st.z);
      const radPx = st.radius * WORLD.pixelsPerMeter * s;
      const rx = radPx * 0.65;
      const ry = radPx * 0.92;
      const dripPoly = getWallDripPoints(sp.sx, sp.sy, rx, ry, st.id, 16);
      drawPoly2D(dripPoly, urinePal.cssStain, urinePal.cssStainOutline, 0.7 * s);
      for (const sat of getSatelliteOffsets(st.id).slice(0, 2)) {
        ctx.beginPath();
        ctx.ellipse(
          sp.sx + sat.ox * rx * 0.85,
          sp.sy + sat.oy * ry * 0.7,
          Math.max(0.9, rx * sat.rScale * 0.95),
          Math.max(1.1, ry * sat.rScale * 1.1),
          0,
          0,
          Math.PI * 2
        );
        ctx.fillStyle = urinePal.cssStain;
        ctx.fill();
      }
    }

    // Stream fluid ribbons (continuous tapered arc in Canvas2D fallback)
    const fbMain: UrineParticle[] = [];
    const fbSec: UrineParticle[] = [];
    for (const p of this.pool.pool) {
      if (!p.active) continue;
      if (p.isMainStream) fbMain.push(p);
      else fbSec.push(p);
    }
    const projFb = (x: number, y: number, z: number) => this.proj(x, y, z);
    const hexCss = (n: number) => `#${n.toString(16).padStart(6, '0')}`;
    for (const [list, col, wm] of [
      [fbSec, hexCss(urinePal.secondary), 0.42],
      [fbMain, hexCss(urinePal.main), 0.54],
    ] as const) {
      const rbs = buildStreamRibbons(list, projFb, s, wm);
      for (const rb of rbs) {
        drawPoly2D(rb.outlinePoly, urinePal.cssOutline);
        drawPoly2D(rb.bodyPoly, col);
        drawPoly2D(rb.highlightPoly, 'rgba(255, 255, 255, 0.42)');
      }
    }

    // Velocity-aligned teardrop splash droplets in Canvas2D fallback
    const ppmFb = WORLD.pixelsPerMeter * s;
    const shiftXFb = WORLD.depthShiftX * s;
    for (const sp of this.splashes.pool) {
      if (!sp.active) continue;
      const pt = this.proj(sp.x, sp.y, sp.z);
      const svx = sp.vx * ppmFb + sp.vz * shiftXFb;
      const svy = -sp.vy * ppmFb + sp.vz * ppmFb * WORLD.depthTilt;
      const alpha = Math.max(0, 1 - sp.age / sp.maxAge);
      const poly = getTeardropPoints(pt.sx, pt.sy, svx, svy, sp.size * s * (0.65 + 0.35 * alpha));
      drawPoly2D(poly, urinePal.cssSplash(alpha), `rgba(43, 58, 66, ${alpha * 0.42})`, 1.15 * s);
    }

    ctx.restore();
  }

  private renderWindowGhost(
    wx: number,
    wy: number,
    ww: number,
    wh: number,
    s: number
  ): void {
    this.ghostMaskGraphics.clear();
    if (
      !this.textures?.ghostWindow ||
      this.ghostElapsed < 0 ||
      this.ghostElapsed >= 1.8
    ) {
      this.ghostSprite.visible = false;
      return;
    }

    const t = this.ghostElapsed;
    // 0..0.35: rise up into window; 0.35..1.25: spooky playful wiggle; 1.25..1.8: drop & fade
    let peek = 1;
    let alpha = 0.94;
    if (t < 0.35) {
      const p = t / 0.35;
      peek = 1 - Math.pow(1 - p, 3);
      alpha = 0.3 + p * 0.64;
    } else if (t > 1.25) {
      const p = (t - 1.25) / 0.55;
      peek = Math.max(0, 1 - p * p);
      alpha = Math.max(0, 0.94 * (1 - p));
    }

    this.ghostMaskGraphics.beginPath().rect(wx, wy, ww, wh).fill({ color: 0xffffff });
    this.ghostSprite.texture = this.textures.ghostWindow;
    const targetH = Math.min(wh * 0.88, 128 * s);
    const scale = targetH / Math.max(1, this.ghostSprite.texture.height);
    this.ghostSprite.scale.set(scale);
    this.ghostSprite.anchor.set(0.5, 1.0);
    const swayX = Math.sin(t * 14) * 8 * s;
    const bobY = Math.sin(t * 11) * 4 * s;
    this.ghostSprite.x = wx + ww * 0.62 + swayX;
    this.ghostSprite.y = wy + wh + (1 - peek) * targetH * 0.95 + bobY;
    this.ghostSprite.rotation = Math.sin(t * 12) * 0.09;
    this.ghostSprite.alpha = alpha;
    this.ghostSprite.visible = true;
  }

  private renderBackground(): void {
    const g = this.bgGraphics;
    g.clear();
    const env = this.level.env;
    const planet = PLANETS[env.planet];
    const s = this.renderScale;

    if (this.app) {
      this.app.renderer.background.color = planet.bgCss;
    }

    // Use AI-generated 2.5D WebP bathroom interior scene for Earth, Mars, and Jupiter
    const bgTex = this.textures
      ? env.planet === 'Mars'
        ? this.textures.bgMars
        : env.planet === 'Jupiter'
        ? this.textures.bgJupiter
        : this.textures.bgEarth
      : null;

    if (bgTex) {
      this.bgSprite.texture = bgTex;
      this.bgSprite.visible = true;
      const scale = Math.max(
        this.viewW / Math.max(1, bgTex.width),
        this.viewH / Math.max(1, bgTex.height)
      );
      const drawW = bgTex.width * scale;
      const drawH = bgTex.height * scale;
      const drawX = (this.viewW - drawW) * 0.5;
      const drawY = (this.viewH - drawH) * 0.5;
      this.bgSprite.scale.set(scale);
      this.bgSprite.x = drawX;
      this.bgSprite.y = drawY;

      // Project normalized window rect from image_2 bathroom layout through cover transform
      const winNorm = { x0: 0.365, y0: 0.184, x1: 0.456, y1: 0.392 };
      const wx = drawX + winNorm.x0 * drawW;
      const wy = drawY + winNorm.y0 * drawH;
      const ww = (winNorm.x1 - winNorm.x0) * drawW;
      const wh = (winNorm.y1 - winNorm.y0) * drawH;
      this.renderWindowGhost(wx, wy, ww, wh, s);

      // Subtle floor distance guide line so player still reads sweet spot cleanly
      const guideA = this.proj(WORLD.floorMinX, 0.005, 0);
      const guideB = this.proj(WORLD.floorMaxX, 0.005, 0);
      g.beginPath()
        .moveTo(guideA.sx, guideA.sy)
        .lineTo(guideB.sx, guideB.sy)
        .stroke({ color: 0xffffff, width: 2.5 * s, alpha: 0.45 });
      return;
    }

    this.bgSprite.visible = false;

    // Room back wall with cohesive planet-matched color palette
    const wTL = this.proj(-0.15, WORLD.ceilingY + 0.1, -1.05);
    const wTR = this.proj(4.15, WORLD.ceilingY + 0.1, -1.05);
    const wBR = this.proj(4.15, 0, -1.05);
    const wBL = this.proj(-0.15, 0, -1.05);

    g.beginPath()
      .poly([wTL.sx, wTL.sy, wTR.sx, wTR.sy, wBR.sx, wBR.sy, wBL.sx, wBL.sy])
      .fill({ color: planet.wallColor });

    // Subtle tile lines on back wall
    for (let x = 0.25; x <= 4.0; x += 0.5) {
      const a = this.proj(x, 0, -1.05);
      const b = this.proj(x, WORLD.ceilingY, -1.05);
      g.beginPath()
        .moveTo(a.sx, a.sy)
        .lineTo(b.sx, b.sy)
        .stroke({ color: planet.tileLineColor, width: 1.5, alpha: 0.45 });
    }
    for (let y = 0.4; y <= WORLD.ceilingY; y += 0.45) {
      const a = this.proj(-0.15, y, -1.05);
      const b = this.proj(4.15, y, -1.05);
      g.beginPath()
        .moveTo(a.sx, a.sy)
        .lineTo(b.sx, b.sy)
        .stroke({ color: planet.tileLineColor, width: 1.5, alpha: 0.45 });
    }

    // Window showing planet environment outside
    const winTL = this.proj(0.85, 2.02, -1.05);
    const winTR = this.proj(2.15, 2.02, -1.05);
    const winBR = this.proj(2.15, 1.24, -1.05);
    const winBL = this.proj(0.85, 1.24, -1.05);

    g.beginPath()
      .poly([winTL.sx, winTL.sy, winTR.sx, winTR.sy, winBR.sx, winBR.sy, winBL.sx, winBL.sy])
      .fill({ color: planet.skyTop })
      .stroke({ color: PALETTE.navyDenim, width: 3 * s });

    // Lower sky band & planet horizon
    const midL = this.proj(0.85, 1.58, -1.05);
    const midR = this.proj(2.15, 1.58, -1.05);
    g.beginPath()
      .poly([midL.sx, midL.sy, midR.sx, midR.sy, winBR.sx, winBR.sy, winBL.sx, winBL.sy])
      .fill({ color: planet.skyBottom, alpha: 0.72 });

    // Planet-specific horizon & sky details
    const hL = this.proj(0.85, 1.40, -1.05);
    const hM = this.proj(1.45, 1.52, -1.05);
    const hR = this.proj(2.15, 1.38, -1.05);
    g.beginPath()
      .poly([hL.sx, hL.sy, hM.sx, hM.sy, hR.sx, hR.sy, winBR.sx, winBR.sy, winBL.sx, winBL.sy])
      .fill({ color: planet.horizonColor });

    if (env.planet === 'Moon') {
      const starPositions = [
        [1.05, 1.88], [1.32, 1.76], [1.68, 1.91], [1.95, 1.80], [1.52, 1.70],
      ];
      for (const [sx, sy] of starPositions) {
        const pt = this.proj(sx, sy, -1.05);
        g.beginPath().circle(pt.sx, pt.sy, 2.2 * s).fill({ color: 0xffffff, alpha: 0.9 });
      }
      // Small glowing blue Earth visible from lunar outpost window
      const earth = this.proj(1.86, 1.82, -1.05);
      g.beginPath().circle(earth.sx, earth.sy, 16 * s).fill({ color: 0x4dabf7 });
      g.beginPath().circle(earth.sx - 4 * s, earth.sy - 2 * s, 6 * s).fill({ color: 0x69db7c, alpha: 0.85 });
    } else if (env.planet === 'Asteroid') {
      const starPositions = [
        [1.05, 1.88], [1.32, 1.76], [1.68, 1.91], [1.95, 1.80], [1.22, 1.66], [1.80, 1.68],
      ];
      for (const [sx, sy] of starPositions) {
        const pt = this.proj(sx, sy, -1.05);
        g.beginPath().circle(pt.sx, pt.sy, 2.2 * s).fill({ color: 0xffffff, alpha: 0.92 });
      }
      const rock = this.proj(1.32, 1.78, -1.05);
      g.beginPath().circle(rock.sx, rock.sy, 11 * s).fill({ color: 0x868e96 }).stroke({ color: PALETTE.navyDenim, width: 1.5 * s });
    } else if (env.planet === 'Jupiter') {
      const band1L = this.proj(0.85, 1.84, -1.05);
      const band1R = this.proj(2.15, 1.84, -1.05);
      const band2L = this.proj(0.85, 1.66, -1.05);
      const band2R = this.proj(2.15, 1.66, -1.05);
      g.beginPath().moveTo(band1L.sx, band1L.sy).lineTo(band1R.sx, band1R.sy)
        .stroke({ color: 0xe9c46a, width: 8 * s, alpha: 0.6 });
      g.beginPath().moveTo(band2L.sx, band2L.sy).lineTo(band2R.sx, band2R.sy)
        .stroke({ color: 0xc26d38, width: 6 * s, alpha: 0.5 });
      const spot = this.proj(1.75, 1.66, -1.05);
      g.beginPath().ellipse(spot.sx, spot.sy, 16 * s, 9 * s).fill({ color: 0xd9683d, alpha: 0.8 });
    } else if (env.planet === 'Earth') {
      const sun = this.proj(1.88, 1.82, -1.05);
      g.beginPath().circle(sun.sx, sun.sy, 14 * s).fill({ color: 0xffe885, alpha: 0.92 });
      const cloud = this.proj(1.18, 1.78, -1.05);
      g.beginPath().ellipse(cloud.sx, cloud.sy, 18 * s, 8 * s).fill({ color: 0xffffff, alpha: 0.85 });
    }

    // Window cross mullions
    const mTop = this.proj(1.5, 2.02, -1.05);
    const mBot = this.proj(1.5, 1.24, -1.05);
    g.beginPath().moveTo(mTop.sx, mTop.sy).lineTo(mBot.sx, mBot.sy)
      .stroke({ color: PALETTE.ceramicWhite, width: 3.5 * s });
    g.beginPath().moveTo(midL.sx, midL.sy).lineTo(midR.sx, midR.sy)
      .stroke({ color: PALETTE.ceramicWhite, width: 3 * s });

    // Window Ghost Scare sprite (masked cleanly inside window bounds)
    this.renderWindowGhost(winTL.sx, winTL.sy, winBR.sx - winTL.sx, winBR.sy - winTL.sy, s);

    // Oblique floor slab with cohesive planet palette
    const fTL = this.proj(-0.15, 0, -1.05);
    const fTR = this.proj(4.15, 0, -1.05);
    const fBR = this.proj(4.15, 0, 1.05);
    const fBL = this.proj(-0.15, 0, 1.05);
    g.beginPath()
      .poly([fTL.sx, fTL.sy, fTR.sx, fTR.sy, fBR.sx, fBR.sy, fBL.sx, fBL.sy])
      .fill({ color: planet.floorColor })
      .stroke({ color: PALETTE.navyDenim, width: 3 * s });

    // Diagonal / checkerboard tiles matching planet tone
    const stepX = 0.45;
    const stepZ = 0.42;
    let ix = 0;
    for (let x = -0.15; x < 4.0; x += stepX) {
      let iz = 0;
      for (let z = -1.05; z < 1.0; z += stepZ) {
        if ((ix + iz) % 2 === 0) {
          const x2 = Math.min(4.15, x + stepX);
          const z2 = Math.min(1.05, z + stepZ);
          const p1 = this.proj(x, 0, z);
          const p2 = this.proj(x2, 0, z);
          const p3 = this.proj(x2, 0, z2);
          const p4 = this.proj(x, 0, z2);
          g.beginPath()
            .poly([p1.sx, p1.sy, p2.sx, p2.sy, p3.sx, p3.sy, p4.sx, p4.sy])
            .fill({ color: planet.floorAltColor, alpha: 0.7 });
        }
        iz++;
      }
      ix++;
    }

    // Ceiling line + hanging lamp
    const cL = this.proj(-0.15, WORLD.ceilingY, -0.15);
    const cR = this.proj(4.15, WORLD.ceilingY, -0.15);
    g.moveTo(cL.sx, cL.sy).lineTo(cR.sx, cR.sy)
      .stroke({ color: PALETTE.navyDenim, width: 2.5 * s, alpha: 0.25 });

    const lampTop = this.proj(WORLD.lampX, WORLD.ceilingY, WORLD.lampZ);
    const lampPos = this.proj(WORLD.lampX, WORLD.lampY, WORLD.lampZ);
    g.moveTo(lampTop.sx, lampTop.sy).lineTo(lampPos.sx, lampPos.sy)
      .stroke({ color: PALETTE.navyDenim, width: 3 * s });

    // Lamp shade
    g.poly([
      lampPos.sx - 28 * s, lampPos.sy + 14 * s,
      lampPos.sx + 28 * s, lampPos.sy + 14 * s,
      lampPos.sx + 10 * s, lampPos.sy - 8 * s,
      lampPos.sx - 10 * s, lampPos.sy - 8 * s,
    ])
      .fill({ color: this.sparkFlash > 0.2 ? PALETTE.coralAlert : PALETTE.ceramicWhite })
      .stroke({ color: PALETTE.navyDenim, width: 2.8 * s });

    // Bulb
    g.circle(lampPos.sx, lampPos.sy + 16 * s, 9 * s)
      .fill({ color: this.sparkFlash > 0.2 ? PALETTE.acidYellow : 0xfff3bf })
      .stroke({ color: PALETTE.navyDenim, width: 2 * s });

    // Soft light cone
    g.poly([
      lampPos.sx - 26 * s, lampPos.sy + 16 * s,
      lampPos.sx + 26 * s, lampPos.sy + 16 * s,
      lampPos.sx + 110 * s, lampPos.sy + 260 * s,
      lampPos.sx - 110 * s, lampPos.sy + 260 * s,
    ]).fill({ color: 0xffffff, alpha: 0.08 });

    // Subtle distance guide line on floor from player feet toward toilet center
    const guideDx = WORLD.toiletCenterX - this.playerX;
    const guideDz = WORLD.toiletCenterZ - this.playerZ;
    const guideLen = Math.hypot(guideDx, guideDz);
    if (guideLen > 0.45) {
      const endFrac = (guideLen - 0.36) / guideLen;
      const guideA = this.proj(this.playerX, 0.005, this.playerZ);
      const guideB = this.proj(
        this.playerX + guideDx * endFrac,
        0.005,
        this.playerZ + guideDz * endFrac
      );
      g.moveTo(guideA.sx, guideA.sy).lineTo(guideB.sx, guideB.sy)
        .stroke({ color: PALETTE.ceramicWhite, width: 2 * s, alpha: 0.45 });
    }

    // Pulsing floor target ring when pressure drops late-round and player should step closer
    if (
      this.phase === 'playing' &&
      this.volumeRatio > 0 &&
      this.volumeRatio < 0.36 &&
      this.getDistanceToToilet() > 1.72
    ) {
      const pulse = 0.55 + 0.45 * Math.sin(this.timeSec * 7.5);
      const stepPt = this.proj(1.52, 0.008, 0.34);
      const rx = (28 + pulse * 10) * s;
      const ry = rx * WORLD.depthTilt * 0.72;
      g.ellipse(stepPt.sx, stepPt.sy, rx, ry)
        .fill({ color: PALETTE.goldenStream, alpha: 0.14 + pulse * 0.12 })
        .stroke({ color: PALETTE.goldenStream, width: 2.5 * s, alpha: 0.55 + pulse * 0.4 });
      g.ellipse(stepPt.sx, stepPt.sy, rx * 0.52, ry * 0.52)
        .stroke({ color: PALETTE.navyDenim, width: 1.8 * s, alpha: 0.45 + pulse * 0.3 });
    }
  }

  private getGravityScale(isMorningWood: boolean): number {
    // Only during MORNING_WOOD:
    // - first 5% drained (volumeRatio > 0.95): straight jet (gravityScale = 0)
    // - 5%..10% drained (0.90 < volumeRatio <= 0.95): smoothly ease to normal parabola (0 -> 1)
    // - after 10% drained (volumeRatio <= 0.90): full parabola (gravityScale = 1)
    if (!isMorningWood) return 1;
    if (this.volumeRatio > 0.95) return 0;
    if (this.volumeRatio > 0.90) return (0.95 - this.volumeRatio) / 0.05;
    return 1;
  }

  private getDistanceToToilet(): number {
    return Math.hypot(
      WORLD.toiletCenterX - this.playerX,
      WORLD.toiletCenterZ - this.playerZ
    );
  }

  private getAimDistanceInfo(): {
    status: 'optimal' | 'too_close' | 'too_far';
    wobbleFactor: number;
  } {
    // True horizontal distance sweet spot (equivalent to old x=[0.74, 1.22] at z=0.60)
    const dist = this.getDistanceToToilet();
    const sweetMinDist = 1.86;
    const sweetMaxDist = 2.32;
    if (dist > sweetMaxDist) {
      const err = Math.min(1, (dist - sweetMaxDist) / 0.55);
      return { status: 'too_far', wobbleFactor: 0.9 + err * 1.65 };
    }
    if (dist < sweetMinDist) {
      const err = Math.min(1, (sweetMinDist - dist) / 0.55);
      return { status: 'too_close', wobbleFactor: 0.9 + err * 1.65 };
    }
    return { status: 'optimal', wobbleFactor: 0.14 };
  }

  /**
   * During aiming, the closer the player stands to the toilet,
   * the fainter the preview line & tail become (showing only 2-3 faint dots near the nozzle, disappearing at closest).
   */
  private getAimPreviewFade(totalDots: number): {
    alphaMult: number;
    tailPow: number;
    visibleDots: number;
  } {
    const startDist = 2.05;
    const endDist = 0.72;
    const dist = this.getDistanceToToilet();
    const t = Math.max(0, Math.min(1, (startDist - dist) / (startDist - endDist)));
    if (t >= 0.96) {
      return { alphaMult: 0, tailPow: 6, visibleDots: 0 };
    }
    const alphaMult = Math.pow(1 - t, 1.4);
    const tailPow = 1 + t * 5.0;
    const visibleDots =
      t < 0.15
        ? totalDots
        : Math.max(2, Math.round(totalDots * Math.pow(1 - t, 1.55)));
    return { alphaMult, tailPow, visibleDots };
  }

  private getArmRigWorld(): {
    shoulder: { x: number; y: number; z: number };
    elbow: { x: number; y: number; z: number };
    wrist: { x: number; y: number; z: number };
    upperAngleRad: number;
    forearmAngleRad: number;
    handAngleRad: number;
  } {
    const isElder = this.level.env.age >= 65;
    const isMorningWood = this.level.env.traits.includes('MORNING_WOOD');
    // Shoulder socket in world meters (aligned flush with 1.5x scaled charNormalTorso / charElderTorso)
    const leanX = isMorningWood ? -0.07 : 0;
    const shoulder = {
      x: this.playerX + (isElder ? 0.135 : 0.125) + leanX,
      y: this.playerY + (isElder ? 1.445 : 1.545),
      z: this.playerZ,
    };

    const t = Math.max(
      0,
      Math.min(
        1,
        (this.actualPitchDeg - WORLD.minPitchDeg) /
          (WORLD.maxPitchDeg - WORLD.minPitchDeg)
      )
    );

    // Hip-level stance with natural wrist continuity:
    // elbow stays tucked backward while forearm tracks pitch enough to avoid harsh wrist kinks
    const upperAngleDeg = -114 - t * 6;
    const forearmAngleDeg = -46 + t * 62;
    const handAngleDeg = this.actualPitchDeg;

    const upperAngleRad = (upperAngleDeg * Math.PI) / 180;
    const forearmAngleRad = (forearmAngleDeg * Math.PI) / 180;
    const handAngleRad = (handAngleDeg * Math.PI) / 180;

    const upperLen = isElder ? 0.275 : 0.29;
    const forearmLen = isElder ? 0.262 : 0.275;

    const elbow = {
      x: shoulder.x + Math.cos(upperAngleRad) * upperLen,
      y: shoulder.y + Math.sin(upperAngleRad) * upperLen,
      z: shoulder.z,
    };
    const wrist = {
      x: elbow.x + Math.cos(forearmAngleRad) * forearmLen,
      y: elbow.y + Math.sin(forearmAngleRad) * forearmLen,
      z: elbow.z,
    };

    return {
      shoulder,
      elbow,
      wrist,
      upperAngleRad,
      forearmAngleRad,
      handAngleRad,
    };
  }

  private getFlashlightPivotWorldPos(): { x: number; y: number; z: number } {
    return this.getArmRigWorld().wrist;
  }

  private getFacingYawDeg(): number {
    const e = this.getEmitterWorldPos();
    const exactYawDeg =
      (Math.atan2(WORLD.toiletCenterZ - e.z, WORLD.toiletCenterX - e.x) * 180) / Math.PI;
    // Base natural isometric facing from ideal lower-left stance + gentle 35% assist
    // (reduces center magnetism so drifting too low/high genuinely misses right/lower-right)
    const baseIsoYawDeg = -15.6;
    return baseIsoYawDeg + (exactYawDeg - baseIsoYawDeg) * 0.35;
  }

  private getEmitterWorldPos(): { x: number; y: number; z: number } {
    const rig = this.getArmRigWorld();
    const hasSprite = Boolean(this.textures || this.fallbackImages);
    if (!hasSprite) {
      return {
        x: rig.wrist.x + Math.cos(rig.handAngleRad) * 0.24,
        y: rig.wrist.y + Math.sin(rig.handAngleRad) * 0.24,
        z: rig.wrist.z,
      };
    }
    // Exact pixel-measured offset from handSprite anchor (0.16, 0.37) to flashlight lens center (0.975, 0.503)
    // handSprite is rendered at width=87*s px, height=28.27*s px, rotated by -handAngleRad in screen space
    // -> Keep z = rig.wrist.z so project3D(emitter) lands dead-center on the flashlight lens!
    const alongM = 0.3939;
    const perpM = 0.0209;
    const c = Math.cos(rig.handAngleRad);
    const s = Math.sin(rig.handAngleRad);
    return {
      x: rig.wrist.x + alongM * c + perpM * s,
      y: rig.wrist.y + alongM * s - perpM * c,
      z: rig.wrist.z,
    };
  }

  private renderDecals(): void {
    const g = this.decalGraphics;
    g.clear();
    const s = this.renderScale;
    const activeIceIds = new Set<number>();
    const activePuddleKeys = new Set<string>();
    const useMetaball = Boolean(this.metaballFilter && this.puddleBlobTexture);
    const isDark = this.level.env.diseases.includes('DEHYDRATION');
    const urinePal = this.getUrinePal();

    if (this.metaballFilter) {
      const group = this.metaballFilter.resources?.metaballUniforms as
        | { uniforms?: { uDarkMix?: number } }
        | undefined;
      if (group?.uniforms) {
        group.uniforms.uDarkMix = isDark ? 1.0 : 0.0;
      }
    }

    const ensureBlobSprite = (
      key: string,
      cx: number,
      cy: number,
      rx: number,
      ry: number,
      alpha: number
    ) => {
      activePuddleKeys.add(key);
      let sp = this.puddleSprites.get(key);
      if (!sp && this.puddleBlobTexture) {
        sp = new Sprite(this.puddleBlobTexture);
        sp.anchor.set(0.5, 0.5);
        this.puddleMetaballLayer.addChild(sp);
        this.puddleSprites.set(key, sp);
      }
      if (sp) {
        sp.x = cx;
        sp.y = cy;
        sp.width = rx * 2.55;
        sp.height = ry * 2.55;
        sp.alpha = alpha;
      }
    };

    for (const d of this.decals) {
      const pt = this.proj(d.x, 0, d.z);
      const rx = d.radius * WORLD.pixelsPerMeter * s;
      const ry = rx * WORLD.depthTilt * 0.72;

      if (d.state === 'ice' && this.textures) {
        activeIceIds.add(d.id);
        let sp = this.iceSprites.get(d.id);
        if (!sp) {
          sp = new Sprite(this.textures.iceDecal);
          sp.anchor.set(0.5, 0.5);
          this.iceDecalLayer.addChild(sp);
          this.iceSprites.set(d.id, sp);
        }
        sp.x = pt.sx;
        sp.y = pt.sy;
        sp.width = rx * 2.25;
        sp.height = ry * 2.25;
      } else if (d.state === 'ice') {
        const icePoly = getOrganicBlobPoints(pt.sx, pt.sy, rx * 1.06, ry * 1.06, d.id, 18);
        g.poly(icePoly)
          .fill({ color: PALETTE.iceWhite, alpha: 0.94 })
          .stroke({ color: PALETTE.iceRim, width: 2.5 * s, join: 'round' });
        g.moveTo(pt.sx - rx * 0.45, pt.sy + ry * 0.2)
          .lineTo(pt.sx + rx * 0.15, pt.sy - ry * 0.45)
          .stroke({ color: 0xffffff, width: 3.5 * s, alpha: 0.95, cap: 'round' });
      } else {
        const freezeAlpha = d.freezeProgress;
        const liquidAlpha = Math.max(0.25, 1 - freezeAlpha * 0.65);
        const sats = getSatelliteOffsets(d.id);

        if (useMetaball) {
          // Stamp soft radial density blobs into the Metaball layer so nearby puddles seamlessly fuse!
          ensureBlobSprite(`m-${d.id}`, pt.sx, pt.sy, rx, ry, liquidAlpha);
          for (let i = 0; i < sats.length; i++) {
            const sat = sats[i];
            ensureBlobSprite(
              `s-${d.id}-${i}`,
              pt.sx + sat.ox * rx,
              pt.sy + sat.oy * ry,
              rx * Math.max(0.32, sat.rScale * 1.6),
              ry * Math.max(0.32, sat.rScale * 1.6),
              liquidAlpha * 0.92
            );
          }
        } else {
          // Organic polar-harmonic polygon fallback
          const poly = getOrganicBlobPoints(pt.sx, pt.sy, rx, ry, d.id, 20);
          g.poly(poly)
            .fill({ color: urinePal.main, alpha: 0.78 - freezeAlpha * 0.3 })
            .stroke({ color: urinePal.outline, width: 1.6 * s, alpha: 0.76, join: 'round' });
          for (const sat of sats) {
            g.ellipse(
              pt.sx + sat.ox * rx,
              pt.sy + sat.oy * ry,
              rx * sat.rScale,
              ry * sat.rScale
            )
              .fill({ color: urinePal.main, alpha: 0.74 - freezeAlpha * 0.28 })
              .stroke({ color: urinePal.outline, width: 1.2 * s, alpha: 0.7 });
          }
        }

        // Crisp glossy wet reflection crescent on each puddle
        g.moveTo(pt.sx - rx * 0.42, pt.sy - ry * 0.22)
          .quadraticCurveTo(
            pt.sx - rx * 0.08,
            pt.sy - ry * 0.56,
            pt.sx + rx * 0.32,
            pt.sy - ry * 0.26
          )
          .stroke({
            color: 0xffffff,
            width: Math.max(1.4, 2.2 * s),
            alpha: 0.48 * liquidAlpha,
            cap: 'round',
          });

        if (freezeAlpha > 0.05) {
          const fPoly = getOrganicBlobPoints(
            pt.sx,
            pt.sy,
            rx * freezeAlpha,
            ry * freezeAlpha,
            d.id + 17,
            16
          );
          g.poly(fPoly).fill({ color: PALETTE.iceWhite, alpha: 0.62 });
        }
      }
    }

    // Remove unused ice sprites
    for (const [id, sp] of this.iceSprites.entries()) {
      if (!activeIceIds.has(id)) {
        this.iceDecalLayer.removeChild(sp);
        sp.destroy();
        this.iceSprites.delete(id);
      }
    }

    // Remove unused Metaball puddle sprites
    for (const [key, sp] of this.puddleSprites.entries()) {
      if (!activePuddleKeys.has(key)) {
        this.puddleMetaballLayer.removeChild(sp);
        sp.destroy();
        this.puddleSprites.delete(key);
      }
    }
  }

  private renderToilet(): void {
    const back = this.toiletBackGraphics;
    const front = this.toiletFrontGraphics;
    const waterGfx = this.toiletWaterGraphics;
    back.clear();
    front.clear();
    waterGfx.clear();

    const s = this.renderScale;
    const cx = WORLD.toiletCenterX;
    const cz = WORLD.toiletCenterZ;

    // 1. Soft ground contact shadow under whole toilet assembly
    const sh = this.proj(cx + 0.14, 0, cz + 0.02);
    back.beginPath()
      .ellipse(sh.sx, sh.sy + 6 * s, 128 * s, 44 * s)
      .fill({ color: PALETTE.navyDenim, alpha: 0.13 });

    // Use high-quality AI-generated transparent PNG toilet sprite when loaded
    if (this.textures) {
      const hasSeatDown = this.level.env.traits.includes('SEAT_DOWN');
      this.toiletSprite.texture = hasSeatDown
        ? this.textures.toiletSeatDown
        : this.textures.toiletOpen;
      this.toiletSprite.visible = true;

      const floorAnchor = this.proj(cx + 0.205, 0, cz);
      const targetHeight = 290 * s;
      const texScale = targetHeight / Math.max(1, this.toiletSprite.texture.height);
      this.toiletSprite.scale.set(texScale);
      this.toiletSprite.anchor.set(0.5, 0.85);
      this.toiletSprite.x = floorAnchor.sx;
      this.toiletSprite.y = floorAnchor.sy + 6 * s;

      // Sync exact inner-bowl mask sprite with toiletSprite so rising urine is occluded by the front rim
      this.bowlMaskSprite.texture = hasSeatDown
        ? this.textures.toiletSeatDownBowlMask
        : this.textures.toiletOpenBowlMask;
      this.bowlMaskSprite.scale.set(texScale);
      this.bowlMaskSprite.anchor.set(0.5, 0.85);
      this.bowlMaskSprite.x = floorAnchor.sx;
      this.bowlMaskSprite.y = floorAnchor.sy + 6 * s;
      this.bowlMaskSprite.visible = true;

      // Live rising yellow urine inside the toilet bowl (clipped by bowlMaskSprite)
      const fill = this.getToiletFillRatio();
      const waterY =
        WORLD.toiletWaterY + (WORLD.toiletWaterMaxY - WORLD.toiletWaterY) * fill;
      const waterPos = this.proj(cx, waterY, cz);
      const expand = 1.25 + fill * 0.65;
      const baseScale = hasSeatDown ? 0.92 : 1.05;
      const waterRx = WORLD.toiletWaterRx * baseScale * expand * WORLD.pixelsPerMeter * s;
      const waterRy =
        WORLD.toiletWaterRz * baseScale * expand * WORLD.pixelsPerMeter * WORLD.depthTilt * 0.72 * s;

      const urinePal = this.getUrinePal();
      if (fill > 0.01) {
        // Smooth blend from pale blue water -> yellow-amber -> rich golden (or dark dehydrated amber)
        const blend = Math.min(1, fill * 1.45);
        const r = Math.round(0x74 + (urinePal.waterR - 0x74) * blend);
        const gCh = Math.round(0xc0 + (urinePal.waterG - 0xc0) * blend);
        const b = Math.round(0xfc + (urinePal.waterB - 0xfc) * blend);
        const waterHex = (r << 16) | (gCh << 8) | b;

        // Fill slightly wider/deeper so mask edges cleanly bound the liquid surface up to the inner wall
        waterGfx.beginPath()
          .ellipse(waterPos.sx, waterPos.sy + 8 * s, waterRx * 1.15, waterRy * 1.35)
          .fill({ color: waterHex, alpha: 0.86 + blend * 0.12 });

        // Top meniscus ellipse
        waterGfx.beginPath()
          .ellipse(waterPos.sx, waterPos.sy, waterRx, waterRy)
          .fill({ color: waterHex, alpha: 0.92 })
          .stroke({ color: urinePal.outline, width: 1.4 * s, alpha: 0.45 * blend });

        // Soft glossy yellow glint near upper edge
        waterGfx.beginPath()
          .ellipse(waterPos.sx - waterRx * 0.2, waterPos.sy - waterRy * 0.18, waterRx * 0.34, waterRy * 0.2)
          .fill({ color: urinePal.highlight, alpha: 0.38 * blend });
      }

      // Animated ripple ring inside bowl (also clipped inside cavity)
      const ripScale = 0.28 + (Math.sin(this.ripplePhase) * 0.5 + 0.5) * 0.28;
      waterGfx.beginPath()
        .ellipse(waterPos.sx, waterPos.sy, waterRx * ripScale, waterRy * ripScale)
        .stroke({
          color: fill > 0.08 ? urinePal.secondary : 0xffffff,
          width: (fill > 0.08 ? 2.1 : 1.7) * s,
          alpha: fill > 0.08 ? 0.78 : 0.55,
        });

      // Organic rim stains accumulated on misses
      for (const st of this.rimStains) {
        const sp = this.proj(st.x, WORLD.toiletRimY + 0.005, st.z);
        const rx = st.radius * WORLD.pixelsPerMeter * s;
        const ry = rx * 0.55;
        const poly = getOrganicBlobPoints(sp.sx, sp.sy, rx, ry, st.id, 14);
        front
          .poly(poly)
          .fill({ color: urinePal.stain, alpha: 0.88 })
          .stroke({ color: urinePal.outline, width: 1.1 * s, alpha: 0.65, join: 'round' });
        front
          .circle(sp.sx - rx * 0.22, sp.sy - ry * 0.22, Math.max(1, rx * 0.18))
          .fill({ color: urinePal.highlight, alpha: 0.45 });
      }

      // Subtle natural wet stains on upright toilet lid & back/right walls
      for (const st of this.surfaceStains) {
        const sp = this.proj(st.x, st.y, st.z);
        const radPx = st.radius * WORLD.pixelsPerMeter * s;
        const rx = radPx * 0.65;
        const ry = radPx * 0.92;
        const dripPoly = getWallDripPoints(sp.sx, sp.sy, rx, ry, st.id, 16);
        front
          .poly(dripPoly)
          .fill({ color: urinePal.stain, alpha: 0.44 })
          .stroke({ color: urinePal.outline, width: 0.7 * s, alpha: 0.24, join: 'round' });
        // Tiny satellite wet specks
        for (const sat of getSatelliteOffsets(st.id).slice(0, 2)) {
          front
            .ellipse(
              sp.sx + sat.ox * rx * 0.85,
              sp.sy + sat.oy * ry * 0.7,
              Math.max(0.9, rx * sat.rScale * 0.95),
              Math.max(1.1, ry * sat.rScale * 1.1)
            )
            .fill({ color: urinePal.stain, alpha: 0.36 });
        }
        // Faint thin vertical sheen
        front
          .moveTo(sp.sx - rx * 0.22, sp.sy - ry * 0.36)
          .lineTo(sp.sx - rx * 0.16, sp.sy + ry * 0.34)
          .stroke({
            color: urinePal.highlight,
            width: Math.max(0.8, 1.1 * s),
            alpha: 0.26,
            cap: 'round',
          });
      }
      return;
    }

    this.toiletSprite.visible = false;
    this.bowlMaskSprite.visible = false;

    // 2. Complete sculpted 2.5D ceramic cistern (water tank) behind/right of bowl
    const tankBackX = WORLD.toiletTankX + 0.16;
    const tankFrontX = WORLD.toiletTankX - 0.14;
    const tankTopY = WORLD.toiletTankTopY;
    const tankBotY = 0.36;
    const tankZ = 0.27;

    const pBackL = this.proj(tankFrontX, tankTopY, cz - tankZ);
    const pBackR = this.proj(tankBackX, tankTopY, cz - tankZ);
    const pFrontR = this.proj(tankBackX, tankTopY, cz + tankZ);
    const pFrontL = this.proj(tankFrontX, tankTopY, cz + tankZ);

    const bBackL = this.proj(tankFrontX, tankBotY, cz - tankZ);
    const bBackR = this.proj(tankBackX, tankBotY, cz - tankZ);
    const bFrontR = this.proj(tankBackX, tankBotY, cz + tankZ);
    const bFrontL = this.proj(tankFrontX, tankBotY, cz + tankZ);

    // Tank left/front face (light ceramic facing player)
    back.beginPath()
      .moveTo(pBackL.sx, pBackL.sy)
      .lineTo(pFrontL.sx, pFrontL.sy)
      .lineTo(bFrontL.sx, bFrontL.sy)
      .quadraticCurveTo(bFrontL.sx + 2 * s, bFrontL.sy + 10 * s, bFrontL.sx + 10 * s, bFrontL.sy + 10 * s)
      .lineTo(bBackL.sx + 10 * s, bBackL.sy + 10 * s)
      .closePath()
      .fill({ color: 0xeaf2f5 })
      .stroke({ color: PALETTE.navyDenim, width: 2.8 * s, join: 'round' });

    // Tank right face (shaded bevel)
    back.beginPath()
      .moveTo(pFrontL.sx, pFrontL.sy)
      .lineTo(pFrontR.sx, pFrontR.sy)
      .lineTo(bFrontR.sx, bFrontR.sy)
      .lineTo(bFrontL.sx, bFrontL.sy)
      .closePath()
      .fill({ color: PALETTE.ceramicShade })
      .stroke({ color: PALETTE.navyDenim, width: 2.8 * s, join: 'round' });

    // Tank back-right face
    back.beginPath()
      .moveTo(pBackR.sx, pBackR.sy)
      .lineTo(pFrontR.sx, pFrontR.sy)
      .lineTo(bFrontR.sx, bFrontR.sy)
      .lineTo(bBackR.sx, bBackR.sy)
      .closePath()
      .fill({ color: 0xd6e3e8 })
      .stroke({ color: PALETTE.navyDenim, width: 2.8 * s, join: 'round' });

    // Overhanging cistern lid with subtle thickness lip
    const lipH = 11 * s;
    back.beginPath()
      .moveTo(pBackL.sx - 4 * s, pBackL.sy)
      .lineTo(pFrontL.sx - 4 * s, pFrontL.sy + 2 * s)
      .lineTo(pFrontR.sx + 5 * s, pFrontR.sy + 2 * s)
      .lineTo(pBackR.sx + 5 * s, pBackR.sy)
      .lineTo(pBackR.sx + 5 * s, pBackR.sy - lipH)
      .lineTo(pFrontR.sx + 5 * s, pFrontR.sy - lipH + 2 * s)
      .lineTo(pFrontL.sx - 4 * s, pFrontL.sy - lipH + 2 * s)
      .lineTo(pBackL.sx - 4 * s, pBackL.sy - lipH)
      .closePath()
      .fill({ color: 0xe6eff2 })
      .stroke({ color: PALETTE.navyDenim, width: 2.4 * s, join: 'round' });

    // Cistern lid top surface
    back.beginPath()
      .moveTo(pBackL.sx - 4 * s, pBackL.sy - lipH)
      .lineTo(pBackR.sx + 5 * s, pBackR.sy - lipH)
      .lineTo(pFrontR.sx + 5 * s, pFrontR.sy - lipH + 2 * s)
      .lineTo(pFrontL.sx - 4 * s, pFrontL.sy - lipH + 2 * s)
      .closePath()
      .fill({ color: PALETTE.ceramicWhite })
      .stroke({ color: PALETTE.navyDenim, width: 2.8 * s, join: 'round' });

    // Chrome dual-flush oval button on tank lid
    const btn = this.proj((tankFrontX + tankBackX) * 0.5, tankTopY + 0.055, cz);
    back.beginPath()
      .ellipse(btn.sx, btn.sy, 14 * s, 7 * s)
      .fill({ color: PALETTE.flashlightSilver })
      .stroke({ color: PALETTE.navyDenim, width: 2 * s });
    back.beginPath()
      .moveTo(btn.sx, btn.sy - 6 * s)
      .lineTo(btn.sx, btn.sy + 6 * s)
      .stroke({ color: PALETTE.navyDenim, width: 1.5 * s });

    // 3. Sculpted bridge/base connecting cistern down to pedestal
    const bridgeL = this.proj(cx + 0.25, 0.38, cz);
    const bridgeR = this.proj(tankBackX + 0.02, 0.38, cz);
    const baseBot = this.proj(cx + 0.06, 0.02, cz);
    const baseRear = this.proj(tankBackX - 0.06, 0.02, cz);

    back.beginPath()
      .moveTo(bridgeL.sx, bridgeL.sy)
      .lineTo(bridgeR.sx, bridgeR.sy)
      .lineTo(baseRear.sx, baseRear.sy)
      .lineTo(baseBot.sx, baseBot.sy)
      .closePath()
      .fill({ color: 0xe3edf0 })
      .stroke({ color: PALETTE.navyDenim, width: 2.8 * s, join: 'round' });

    // 4. Rounded ceramic pedestal foot resting on the floor
    back.beginPath()
      .ellipse(baseBot.sx + 20 * s, baseBot.sy + 2 * s, 74 * s, 27 * s)
      .fill({ color: 0xdce8ec })
      .stroke({ color: PALETTE.navyDenim, width: 3 * s });

    // 5. Sculpted curved ceramic bowl belly (bezier silhouette, no flat trapezoid!)
    const rimPos = this.proj(cx, WORLD.toiletRimY, cz);
    const rimRx = WORLD.toiletRimRx * WORLD.pixelsPerMeter * s;
    const rimRy = WORLD.toiletRimRz * WORLD.pixelsPerMeter * WORLD.depthTilt * s;

    back.beginPath()
      .moveTo(rimPos.sx - rimRx, rimPos.sy + 2 * s)
      .bezierCurveTo(
        rimPos.sx - rimRx * 0.96, rimPos.sy + 48 * s,
        baseBot.sx - 66 * s, baseBot.sy - 28 * s,
        baseBot.sx - 50 * s, baseBot.sy + 2 * s
      )
      .quadraticCurveTo(baseBot.sx + 16 * s, baseBot.sy + 26 * s, baseBot.sx + 80 * s, baseBot.sy - 2 * s)
      .bezierCurveTo(
        baseBot.sx + 92 * s, baseBot.sy - 30 * s,
        rimPos.sx + rimRx * 0.98, rimPos.sy + 42 * s,
        rimPos.sx + rimRx, rimPos.sy + 2 * s
      )
      .closePath()
      .fill({ color: PALETTE.ceramicWhite })
      .stroke({ color: PALETTE.navyDenim, width: 3.2 * s, join: 'round' });

    // Subtle shaded lower belly crescent for crisp 2.5D volume
    back.beginPath()
      .moveTo(rimPos.sx - rimRx * 0.2, rimPos.sy + rimRy + 8 * s)
      .quadraticCurveTo(rimPos.sx + rimRx * 0.65, rimPos.sy + rimRy + 18 * s, rimPos.sx + rimRx * 0.92, rimPos.sy + 14 * s)
      .bezierCurveTo(
        baseBot.sx + 86 * s, baseBot.sy - 26 * s,
        baseBot.sx + 78 * s, baseBot.sy - 6 * s,
        baseBot.sx + 74 * s, baseBot.sy - 2 * s
      )
      .quadraticCurveTo(baseBot.sx + 18 * s, baseBot.sy + 22 * s, baseBot.sx - 30 * s, baseBot.sy + 6 * s)
      .closePath()
      .fill({ color: 0xdce8ec, alpha: 0.72 });

    // Bolt cap detail on pedestal side
    back.beginPath()
      .circle(baseBot.sx + 8 * s, baseBot.sy - 10 * s, 4 * s)
      .fill({ color: PALETTE.ceramicWhite })
      .stroke({ color: PALETTE.navyDenim, width: 1.5 * s });

    // 6. Propped-up open toilet lid leaning against cistern front
    const lidPivot = this.proj(tankFrontX - 0.04, WORLD.toiletRimY + 0.02, cz);
    back.beginPath()
      .ellipse(lidPivot.sx + 12 * s, lidPivot.sy - 46 * s, 18 * s, 48 * s)
      .fill({ color: PALETTE.ceramicWhite })
      .stroke({ color: PALETTE.navyDenim, width: 3 * s });
    back.beginPath()
      .ellipse(lidPivot.sx + 7 * s, lidPivot.sy - 46 * s, 11 * s, 38 * s)
      .fill({ color: 0xebf3f6 });

    // 7. Outer sculpted thick toilet seat ring
    back.beginPath()
      .ellipse(rimPos.sx, rimPos.sy + 4 * s, rimRx * 1.03, rimRy * 1.04)
      .fill({ color: 0xe6eff2 })
      .stroke({ color: PALETTE.navyDenim, width: 3 * s });

    back.beginPath()
      .ellipse(rimPos.sx, rimPos.sy, rimRx, rimRy)
      .fill({ color: PALETTE.ceramicWhite })
      .stroke({ color: PALETTE.navyDenim, width: 3.2 * s });

    // 8. Deep inner ceramic bowl cavity with subtle wall gradient bands
    back.beginPath()
      .ellipse(rimPos.sx, rimPos.sy + 2 * s, rimRx * 0.76, rimRy * 0.74)
      .fill({ color: PALETTE.ceramicInner })
      .stroke({ color: PALETTE.navyDenim, width: 2.2 * s });

    back.beginPath()
      .ellipse(rimPos.sx + 2 * s, rimPos.sy + 8 * s, rimRx * 0.62, rimRy * 0.56)
      .fill({ color: 0xc5dbe3 });

    // 9. Clean blue water surface inside bowl (Perfect target!)
    const waterPos = this.proj(cx, WORLD.toiletWaterY, cz);
    const waterRx = WORLD.toiletWaterRx * WORLD.pixelsPerMeter * s;
    const waterRy = WORLD.toiletWaterRz * WORLD.pixelsPerMeter * WORLD.depthTilt * s;
    back.beginPath()
      .ellipse(waterPos.sx, waterPos.sy, waterRx, waterRy)
      .fill({ color: PALETTE.waterBlue })
      .stroke({ color: PALETTE.waterDeep, width: 1.8 * s });

    // Animated water ripple ring + glossy white glint
    const ripScale = 0.40 + (Math.sin(this.ripplePhase) * 0.5 + 0.5) * 0.28;
    back.beginPath()
      .ellipse(waterPos.sx, waterPos.sy, waterRx * ripScale, waterRy * ripScale)
      .stroke({ color: 0xffffff, width: 2 * s, alpha: 0.72 });

    // 10. Yellow rim stains accumulated on misses (rendered on front layer above stream edge)
    const fallbackUrinePal = this.getUrinePal();
    for (const st of this.rimStains) {
      const sp = this.proj(st.x, WORLD.toiletRimY + 0.005, st.z);
      const rx = st.radius * WORLD.pixelsPerMeter * s;
      const poly = getOrganicBlobPoints(sp.sx, sp.sy, rx, rx * 0.55, st.id, 14);
      front
        .poly(poly)
        .fill({ color: fallbackUrinePal.stain, alpha: 0.88 })
        .stroke({ color: fallbackUrinePal.outline, width: 1.1 * s, alpha: 0.65, join: 'round' });
    }
  }

  private renderCharacter(): void {
    const g = this.charGraphics;
    g.clear();
    const s = this.renderScale;
    const env = this.level.env;
    const isMorningWood = env.traits.includes('MORNING_WOOD');
    const isOldLegend = env.age >= 75 && isMorningWood;
    const isShivering = this.shiverActiveTimer > 0;

    // Ground shadow stays on floor even when floating in orbit escape
    const shadowPos = this.proj(this.playerX, 0, this.playerZ);
    const shadowShrink = Math.max(0.35, 1 - this.playerY * 0.5);
    g.ellipse(shadowPos.sx, shadowPos.sy, 38 * s * shadowShrink, 16 * s * shadowShrink)
      .fill({ color: PALETTE.navyDenim, alpha: 0.18 * shadowShrink });

    const isGhostScared = this.ghostElapsed >= 0.2 && this.ghostElapsed <= 1.05;
    const jitterX = isGhostScared
      ? Math.sin(this.timeSec * 78) * 7.5 * s
      : isShivering
      ? Math.sin(this.timeSec * 65) * 5.5 * s
      : 0;
    const base = this.proj(this.playerX, this.playerY, this.playerZ);
    const px = base.sx + jitterX;
    const py = base.sy;

    // Use decoupled torso + articulated upper arm + forearm + hand/flashlight PNG rig when loaded
    if (this.textures) {
      const isSlipping =
        this.phase === 'gameover' && this.gameOverReason === 'SLIP_AND_FALL';
      const isElder = env.age >= 65;
      if (isSlipping) {
        this.charSprite.texture = this.textures.charSlip;
        this.upperArmSprite.visible = false;
        this.forearmSprite.visible = false;
        this.handSprite.visible = false;
      } else {
        this.charSprite.texture = isElder
          ? this.textures.charElderTorso
          : this.textures.charNormalTorso;
        this.upperArmSprite.texture = isElder
          ? this.textures.armElderUpper
          : this.textures.armNormalUpper;
        this.forearmSprite.texture = isElder
          ? this.textures.armElderForearm
          : this.textures.armNormalForearm;
        this.handSprite.texture = this.textures.flashlightHand;
        this.upperArmSprite.visible = true;
        this.forearmSprite.visible = true;
        this.handSprite.visible = true;
      }
      this.charSprite.visible = true;

      const targetHeight = isSlipping ? 322.5 * s : isElder ? 382.5 * s : 408 * s;
      const texScale = targetHeight / Math.max(1, this.charSprite.texture.height);
      this.charSprite.scale.set(texScale);
      this.charSprite.anchor.set(0.5, isSlipping ? 0.72 : 0.94);
      this.charSprite.x = px;
      this.charSprite.y = py + (isSlipping ? -36 * s : 6 * s);
      // Slight backward lean for Morning Wood, spin when slipping
      this.charSprite.rotation = isSlipping
        ? this.slipSpin * 0.25
        : isMorningWood
        ? -0.06
        : 0;

      // Articulated 3-segment right arm: shoulder -> upper arm -> elbow -> forearm -> wrist -> hand+flashlight
      if (!isSlipping) {
        const rig = this.getArmRigWorld();
        const shPt = this.proj(rig.shoulder.x, rig.shoulder.y, rig.shoulder.z);
        const elPt = this.proj(rig.elbow.x, rig.elbow.y, rig.elbow.z);
        const wrPt = this.proj(rig.wrist.x, rig.wrist.y, rig.wrist.z);

        const upperScale =
          ((isElder ? 90 : 95) * s) / Math.max(1, this.upperArmSprite.texture.width);
        this.upperArmSprite.scale.set(upperScale);
        this.upperArmSprite.anchor.set(0.219, 0.5);
        this.upperArmSprite.x = shPt.sx + jitterX;
        this.upperArmSprite.y = shPt.sy;
        this.upperArmSprite.rotation = -rig.upperAngleRad;

        const forearmScale =
          ((isElder ? 76 : 82) * s) / Math.max(1, this.forearmSprite.texture.width);
        this.forearmSprite.scale.set(forearmScale);
        this.forearmSprite.anchor.set(0.181, 0.5);
        this.forearmSprite.x = elPt.sx + jitterX;
        this.forearmSprite.y = elPt.sy;
        this.forearmSprite.rotation = -rig.forearmAngleRad;

        const handScale = (87 * s) / Math.max(1, this.handSprite.texture.width);
        this.handSprite.scale.set(handScale);
        this.handSprite.anchor.set(0.16, 0.37);
        this.handSprite.x = wrPt.sx + jitterX;
        this.handSprite.y = wrPt.sy;
        this.handSprite.rotation = -rig.handAngleRad;
      }

      // Sweat drop for Morning Wood
      if (isMorningWood && !isSlipping) {
        const dropY = py - 368 * s + Math.sin(this.timeSec * 8) * 3 * s;
        g.beginPath()
          .circle(px - 22 * s, dropY, 4.5 * s)
          .fill({ color: PALETTE.waterBlue });
      }
      return;
    }

    this.charSprite.visible = false;
    this.upperArmSprite.visible = false;
    this.forearmSprite.visible = false;
    this.handSprite.visible = false;

    // Feet
    const footSpread = this.phase === 'gameover' && this.gameOverReason === 'SLIP_AND_FALL' ? 18 : 11;
    g.roundRect(px - (footSpread + 12) * s, py - 10 * s, 22 * s, 12 * s, 5 * s)
      .fill({ color: PALETTE.navyDenim });
    g.roundRect(px + (footSpread - 10) * s, py - 10 * s, 22 * s, 12 * s, 5 * s)
      .fill({ color: PALETTE.navyDenim });

    // Lean posture (morning wood leans back; old legend leans forward hard)
    const leanPx = isOldLegend ? 22 * s : isMorningWood ? -10 * s : 0;
    const slipOffsetY = this.phase === 'gameover' && this.gameOverReason === 'SLIP_AND_FALL' ? Math.sin(this.slipSpin) * 14 * s : 0;

    // Legs (Navy Denim)
    g.poly([
      px - 20 * s, py - 10 * s,
      px + 20 * s, py - 10 * s,
      px + 22 * s + leanPx * 0.4, py - 110 * s + slipOffsetY,
      px - 22 * s + leanPx * 0.4, py - 110 * s + slipOffsetY,
    ])
      .fill({ color: PALETTE.navyDenim })
      .stroke({ color: 0x1b262c, width: 2.5 * s });

    // Torso (Clean White Tee)
    g.roundRect(
      px - 26 * s + leanPx * 0.7,
      py - 196 * s + slipOffsetY,
      52 * s,
      90 * s,
      14 * s
    )
      .fill({ color: PALETTE.shirtWhite })
      .stroke({ color: PALETTE.navyDenim, width: 3 * s });

    // Head
    const headX = px + leanPx;
    const headY = py - 226 * s + slipOffsetY;
    g.circle(headX, headY, 27 * s)
      .fill({ color: PALETTE.skin })
      .stroke({ color: PALETTE.navyDenim, width: 3 * s });

    // Hair color reflects age (use beginPath so PixiJS v8 never connects from previous subpath)
    const hairColor =
      env.age >= 65
        ? PALETTE.hairGray
        : env.age >= 48
        ? 0x6b7280
        : PALETTE.hairDark;
    g.beginPath()
      .arc(headX - 1 * s, headY - 3 * s, 27.5 * s, Math.PI * 1.02, Math.PI * 1.98)
      .closePath()
      .fill({ color: hairColor })
      .stroke({ color: PALETTE.navyDenim, width: 2.5 * s });

    // Eyes
    g.beginPath()
      .circle(headX + 10 * s, headY - 2 * s, 3 * s)
      .fill({ color: PALETTE.navyDenim });
    // Expression line
    if (isMorningWood || isShivering) {
      g.beginPath()
        .moveTo(headX + 5 * s, headY + 10 * s)
        .lineTo(headX + 16 * s, headY + 8 * s)
        .stroke({ color: PALETTE.navyDenim, width: 2.5 * s });
    } else {
      g.beginPath()
        .arc(headX + 9 * s, headY + 7 * s, 5 * s, 0.25, Math.PI * 0.78)
        .stroke({ color: PALETTE.navyDenim, width: 2.2 * s });
    }

    // Sweat drops & tension lines during Morning Wood
    if (isMorningWood) {
      const dropY = headY - 12 * s + Math.sin(this.timeSec * 8) * 3 * s;
      g.beginPath().circle(headX - 28 * s, dropY, 4.5 * s).fill({ color: PALETTE.waterBlue });
      g.beginPath()
        .moveTo(headX - 38 * s, headY - 16 * s)
        .lineTo(headX - 48 * s, headY - 22 * s)
        .moveTo(headX - 38 * s, headY - 4 * s)
        .lineTo(headX - 50 * s, headY - 4 * s)
        .stroke({ color: PALETTE.coralAlert, width: 2.5 * s });
    }

    // Tactical Flashlight Emitter positioned at hip/groin height (silver-grey & yellow accent)
    const emitOrigin = this.proj(
      this.playerX + WORLD.emitterOffsetX - 0.14,
      this.playerY + WORLD.emitterOffsetY,
      this.playerZ
    );
    const angleRad = (-this.actualPitchDeg * Math.PI) / 180;
    const len = 34 * s;
    const tipX = emitOrigin.sx + Math.cos(angleRad) * len;
    const tipY = emitOrigin.sy + Math.sin(angleRad) * len;

    // Arm angled naturally down from shoulder to hip holding the flashlight
    g.beginPath()
      .moveTo(px + leanPx * 0.65 + 8 * s, py - 168 * s + slipOffsetY)
      .lineTo(emitOrigin.sx + 2 * s, emitOrigin.sy - 6 * s)
      .stroke({ color: PALETTE.skin, width: 10 * s, cap: 'round' });

    // Flashlight barrel
    g.beginPath()
      .moveTo(emitOrigin.sx, emitOrigin.sy)
      .lineTo(tipX, tipY)
      .stroke({ color: PALETTE.navyDenim, width: 15 * s, cap: 'round' });
    g.beginPath()
      .moveTo(emitOrigin.sx, emitOrigin.sy)
      .lineTo(tipX, tipY)
      .stroke({ color: PALETTE.flashlightSilver, width: 10 * s, cap: 'round' });

    // Yellow tactical collar & glowing lens
    const midX = emitOrigin.sx + Math.cos(angleRad) * (len * 0.72);
    const midY = emitOrigin.sy + Math.sin(angleRad) * (len * 0.72);
    g.beginPath()
      .moveTo(midX, midY)
      .lineTo(tipX, tipY)
      .stroke({ color: PALETTE.goldenStream, width: 12 * s, cap: 'butt' });
  }

  private renderStreamAndPreview(): void {
    const g = this.streamGraphics;
    g.clear();
    const s = this.renderScale;

    // 1. Simulated trajectory preview dotted arc ONLY during aiming (hidden once firing starts)
    if (this.phase === 'aiming' && this.fireCountdown <= 0 && this.volumeRatio > 0) {
      const env = this.level.env;
      const isMorningWood = env.traits.includes('MORNING_WOOD');
      const isOldLegend = env.age >= 75 && isMorningWood;
      const isAiming = this.phase === 'aiming';
      const emitPos = this.getEmitterWorldPos();

      // Distance-based wobble: steady inside sweet spot, wild height swings when too close or too far
      const distInfo = this.getAimDistanceInfo();
      const wobbleFactor = isAiming ? distInfo.wobbleFactor : 0;
      const wobblePitch = isAiming
        ? (Math.sin(this.timeSec * 2.5) * 6.8 + Math.sin(this.timeSec * 4.7 + 1.1) * 4.1) *
          wobbleFactor
        : 0;
      const wobbleGravity = isAiming
        ? env.gravity *
          (1 + Math.sin(this.timeSec * 1.9 + 0.5) * 0.22 * wobbleFactor)
        : env.gravity;

      const points = predictTrajectory(
        emitPos.x,
        emitPos.y,
        emitPos.z,
        {
          volumeRatio: this.volumeRatio,
          age: env.age,
          playerPitchDeg: this.playerPitchDeg + wobblePitch,
          playerYawDeg: this.playerYawDeg + this.getFacingYawDeg(),
          isMorningWood,
          isShivering: this.shiverActiveTimer > 0,
          hasBifurcation: env.traits.includes('BIFURCATION') || isOldLegend,
          isDrunk: env.traits.includes('DRUNK_SWAY'),
          diseases: env.diseases,
          timeSec: this.timeSec,
        },
        wobbleGravity,
        env.windSpeed,
        isAiming ? 28 : 22,
        0.042,
        this.getGravityScale(isMorningWood)
      );

      const outOfSweet = isAiming && distInfo.status !== 'optimal';
      const fade = isAiming
        ? this.getAimPreviewFade(points.length)
        : { alphaMult: 1, tailPow: 1, visibleDots: points.length };
      const dotLimit = Math.min(points.length, fade.visibleDots);
      for (let i = 0; i < dotLimit; i++) {
        const pt = this.proj(points[i].x, points[i].y, points[i].z);
        const tailT = Math.max(0, 1 - i / Math.max(1, dotLimit));
        const alpha =
          Math.pow(tailT, fade.tailPow) * fade.alphaMult * (isAiming ? 0.92 : 0.72);
        if (alpha <= 0.015) continue;
        const dotR = (isAiming ? 4.8 : isMorningWood ? 4 : 3.2) * s;
        g.beginPath()
          .circle(pt.sx, pt.sy, dotR)
          .fill({
            color:
              outOfSweet || isMorningWood
                ? PALETTE.coralAlert
                : isAiming
                ? PALETTE.goldenStream
                : PALETTE.ceramicWhite,
            alpha,
          });
        if (isAiming) {
          g.stroke({ color: PALETTE.navyDenim, width: 1.4 * s, alpha: alpha * 0.65 });
        }
      }
    }

    // 2. Active fluid stream (continuous tapered comic ribbon + specular band)
    const env = this.level.env;
    const isLowGravity = env.gravityG <= 0.25;
    const isHeavyGravity = env.gravityG >= 1.8;
    const urinePal = this.getUrinePal();
    const mainStreamColor = urinePal.main;
    const secStreamColor = urinePal.secondary;
    const outlineColor = urinePal.outline;
    const highlightColor = urinePal.highlight;
    const widthMult = isHeavyGravity ? 0.62 : 0.54;

    const mainParticles: UrineParticle[] = [];
    const secParticles: UrineParticle[] = [];
    for (const p of this.pool.pool) {
      if (!p.active) continue;
      if (p.isMainStream) mainParticles.push(p);
      else secParticles.push(p);
    }

    const projFn = (x: number, y: number, z: number) => this.proj(x, y, z);

    if (isLowGravity) {
      // Moon / Asteroid: slow-motion luminous pearl-chain droplets with delicate connecting shimmer
      const lowRibbons = buildStreamRibbons(mainParticles, projFn, s, 0.24);
      for (const rb of lowRibbons) {
        g.poly(rb.bodyPoly).fill({ color: highlightColor, alpha: 0.22 });
      }
      for (const p of this.pool.pool) {
        if (!p.active) continue;
        const curr = this.proj(p.x, p.y, p.z);
        const rad = p.radius * s * 0.58;
        g.beginPath()
          .circle(curr.sx, curr.sy, rad * 1.15)
          .fill({ color: p.isMainStream ? mainStreamColor : secStreamColor, alpha: 0.92 })
          .stroke({ color: highlightColor, width: Math.max(0.9, rad * 0.34), alpha: 0.72 });
        g.beginPath()
          .circle(curr.sx - rad * 0.28, curr.sy - rad * 0.28, Math.max(0.8, rad * 0.35))
          .fill({ color: 0xffffff, alpha: 0.7 });
      }
    } else {
      const drawRibbonList = (list: UrineParticle[], fillCol: number, wMult: number) => {
        const ribbons = buildStreamRibbons(list, projFn, s, wMult);
        for (const rb of ribbons) {
          // Outer warm amber comic outline ribbon
          g.poly(rb.outlinePoly).fill({ color: outlineColor, alpha: 0.65 });
          g.circle(rb.headX, rb.headY, rb.headR + 0.75 * s).fill({ color: outlineColor, alpha: 0.65 });
          g.circle(rb.tailX, rb.tailY, rb.tailR + 0.65 * s).fill({ color: outlineColor, alpha: 0.6 });
          // Continuous tapered golden liquid body
          g.poly(rb.bodyPoly).fill({ color: fillCol, alpha: 0.92 });
          g.circle(rb.headX, rb.headY, rb.headR).fill({ color: fillCol, alpha: 0.92 });
          g.circle(rb.tailX, rb.tailY, rb.tailR).fill({ color: fillCol, alpha: 0.88 });
          // Continuous glossy highlight ribbon along upper arc edge
          g.poly(rb.highlightPoly).fill({
            color: highlightColor,
            alpha: isHeavyGravity ? 0.5 : 0.4,
          });
        }
        // Single isolated drops (when stream breaks up during drip cutoff)
        if (list.length === 1) {
          const p = list[0];
          const prev = this.proj(p.prevX, p.prevY, p.prevZ);
          const curr = this.proj(p.x, p.y, p.z);
          const dropPoly = getTeardropPoints(
            curr.sx,
            curr.sy,
            (curr.sx - prev.sx) * 28,
            (curr.sy - prev.sy) * 28,
            p.radius * s * 0.52
          );
          g.poly(dropPoly)
            .fill({ color: fillCol, alpha: 0.92 })
            .stroke({ color: outlineColor, width: Math.max(0.8, 0.9 * s), alpha: 0.65 });
        }
      };

      // Draw secondary fork stream behind main stream for crisp layering
      if (secParticles.length > 0) {
        drawRibbonList(secParticles, secStreamColor, widthMult * 0.82);
      }
      if (mainParticles.length > 0) {
        drawRibbonList(mainParticles, mainStreamColor, widthMult);
      }
    }

    // 3. Velocity-aligned teardrop splash droplets (never stiff uniform circles)
    const ppm = WORLD.pixelsPerMeter * s;
    const shiftX = WORLD.depthShiftX * s;
    for (const sp of this.splashes.pool) {
      if (!sp.active) continue;
      const pt = this.proj(sp.x, sp.y, sp.z);
      const svx = sp.vx * ppm + sp.vz * shiftX;
      const svy = -sp.vy * ppm + sp.vz * ppm * WORLD.depthTilt;
      const alpha = Math.max(0, 1 - sp.age / sp.maxAge);
      const dropR = sp.size * s * (0.65 + 0.35 * alpha);
      const dropPoly = getTeardropPoints(pt.sx, pt.sy, svx, svy, dropR);
      g.poly(dropPoly)
        .fill({ color: sp.color, alpha })
        .stroke({ color: PALETTE.navyDenim, width: 1.15 * s, alpha: alpha * 0.42, join: 'round' });
      // Tiny white specular glint on larger drops
      if (dropR >= 2.8 * s) {
        g.circle(pt.sx, pt.sy - dropR * 0.22, Math.max(1, dropR * 0.28)).fill({
          color: 0xffffff,
          alpha: alpha * 0.72,
        });
      }
    }
  }

  private renderEffects(): void {
    const g = this.fxGraphics;
    g.clear();
    const env = this.level.env;
    const s = this.renderScale;

    // Apply dynamic portrait camera transform + Jupiter high-gravity impact shake
    let shakeX = 0;
    let shakeY = 0;
    if (this.impactShake > 0.02) {
      const mag = this.impactShake * 3.2 * s;
      shakeX = (Math.random() - 0.5) * mag;
      shakeY = (Math.random() - 0.5) * mag;
    }
    this.worldLayer.scale.set(this.camZoom);
    this.worldLayer.x = this.camX + shakeX;
    this.worldLayer.y = this.camY + shakeY;

    // Electric sparks when ceiling lamp hit
    if (this.sparkFlash > 0.05) {
      const lp = this.proj(WORLD.lampX, WORLD.lampY, WORLD.lampZ);
      for (let i = 0; i < 6; i++) {
        const ang = (Math.PI * 2 * i) / 6 + this.timeSec * 12;
        const r1 = 18 * s;
        const r2 = (38 + Math.random() * 28) * s;
        g.moveTo(lp.sx + Math.cos(ang) * r1, lp.sy + Math.sin(ang) * r1)
          .lineTo(lp.sx + Math.cos(ang) * r2, lp.sy + Math.sin(ang) * r2)
          .stroke({ color: PALETTE.acidYellow, width: 3.5 * s, alpha: this.sparkFlash });
      }
    }

    // Visual wind-gust ribbons whenever windSpeed is non-trivial
    const absWind = Math.abs(env.windSpeed);
    if (absWind >= 0.3) {
      const dir = Math.sign(env.windSpeed);
      const count = Math.max(4, Math.min(12, Math.round(absWind * 3.2)));
      const speed = 0.75 + absWind * 0.42;
      const streakLen = (0.18 + Math.min(0.28, absWind * 0.07)) * dir;
      const baseAlpha = Math.min(0.58, 0.2 + absWind * 0.11);
      for (let i = 0; i < count; i++) {
        const phase = (this.timeSec * speed + i * 0.29) % 1;
        // Sweep cleanly across visible room depth [-0.8, 1.0] in the actual wind direction
        const z = dir > 0 ? -0.8 + phase * 1.8 : 1.0 - phase * 1.8;
        const x = 0.55 + ((i * 0.67) % 2.65);
        const y = 0.45 + ((i * 0.47) % 1.45) + Math.sin(this.timeSec * 4 + i) * 0.05;
        const a = this.proj(x, y, z);
        const b = this.proj(x, y, z + streakLen);
        const fade = Math.sin(phase * Math.PI);
        g.moveTo(a.sx, a.sy)
          .lineTo(b.sx, b.sy)
          .stroke({
            color: 0xffffff,
            width: (1.6 + Math.min(1.6, absWind * 0.35)) * s,
            alpha: baseAlpha * fade,
            cap: 'round',
          });
      }
    }

    // Frost vignette mapped back into screen viewport coordinates so zoom never clips it
    const invZ = 1 / Math.max(0.1, this.camZoom);
    const vx = -this.camX * invZ;
    const vy = -this.camY * invZ;
    const vw = this.viewW * invZ;
    const vh = this.viewH * invZ;
    if (env.temperature <= 0) {
      g.rect(vx, vy, vw, vh)
        .stroke({ color: 0xd0ebff, width: 24 * invZ, alpha: 0.42 });
    } else if (env.temperature <= 14) {
      g.rect(vx, vy, vw, vh)
        .stroke({ color: 0xe7f5ff, width: 12 * invZ, alpha: 0.26 });
    }
  }
}
