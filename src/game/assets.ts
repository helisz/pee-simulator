import { Assets, type Texture } from 'pixi.js';

export interface GameTextures {
  charNormal: Texture;
  charNormalBody: Texture;
  charNormalTorso: Texture;
  charMorningWood: Texture;
  charElder: Texture;
  charElderBody: Texture;
  charElderTorso: Texture;
  charSlip: Texture;
  armNormalUpper: Texture;
  armNormalForearm: Texture;
  armElderUpper: Texture;
  armElderForearm: Texture;
  flashlightHand: Texture;
  toiletOpen: Texture;
  toiletOpenBowlMask: Texture;
  toiletSeatDown: Texture;
  toiletSeatDownBowlMask: Texture;
  toiletLidClosed: Texture;
  iceDecal: Texture;
  bgEarth: Texture;
  bgMars: Texture;
  bgJupiter: Texture;
  ghostWindow: Texture;
}

const BASE = import.meta.env.BASE_URL || '/';

export const ASSET_URLS = {
  charNormal: `${BASE}assets/char_normal.png`,
  charNormalBody: `${BASE}assets/char_normal_body.png`,
  charNormalTorso: `${BASE}assets/char_normal_torso.png`,
  charMorningWood: `${BASE}assets/char_morning_wood.png`,
  charElder: `${BASE}assets/char_elder.png`,
  charElderBody: `${BASE}assets/char_elder_body.png`,
  charElderTorso: `${BASE}assets/char_elder_torso.png`,
  charSlip: `${BASE}assets/char_slip.png`,
  armNormalUpper: `${BASE}assets/arm_normal_upper.png`,
  armNormalForearm: `${BASE}assets/arm_normal_forearm.png`,
  armElderUpper: `${BASE}assets/arm_elder_upper.png`,
  armElderForearm: `${BASE}assets/arm_elder_forearm.png`,
  flashlightHand: `${BASE}assets/flashlight_hand.png`,
  toiletOpen: `${BASE}assets/toilet_open.png`,
  toiletOpenBowlMask: `${BASE}assets/toilet_open_bowl_mask.png`,
  toiletSeatDown: `${BASE}assets/toilet_seat_down.png`,
  toiletSeatDownBowlMask: `${BASE}assets/toilet_seat_down_bowl_mask.png`,
  toiletLidClosed: `${BASE}assets/toilet_lid_closed.png`,
  iceDecal: `${BASE}assets/ice_decal.png`,
  bgEarth: `${BASE}assets/bg_earth.webp`,
  bgMars: `${BASE}assets/bg_mars.webp`,
  bgJupiter: `${BASE}assets/bg_jupiter.webp`,
  ghostWindow: `${BASE}assets/ghost_window.png`,
} as const;

export const UI_ASSET_URLS = [
  `${BASE}assets/home_hero.webp`,
  `${BASE}assets/gender_male.jpg`,
  `${BASE}assets/gender_female.jpg`,
  `${BASE}assets/map_earth.jpg`,
  `${BASE}assets/map_mars.jpg`,
  `${BASE}assets/map_jupiter.jpg`,
] as const;

export function preloadUiImages(
  onProgress?: (loaded: number, total: number) => void
): Promise<void> {
  const total = UI_ASSET_URLS.length;
  let loaded = 0;
  onProgress?.(0, total);
  return Promise.all(
    UI_ASSET_URLS.map(
      (src) =>
        new Promise<void>((resolve) => {
          const img = new Image();
          const done = () => {
            loaded++;
            onProgress?.(loaded, total);
            resolve();
          };
          img.onload = done;
          img.onerror = done;
          img.src = src;
        })
    )
  ).then(() => undefined);
}

export interface FallbackImages {
  charNormal: HTMLImageElement;
  charNormalBody: HTMLImageElement;
  charNormalTorso: HTMLImageElement;
  charMorningWood: HTMLImageElement;
  charElder: HTMLImageElement;
  charElderBody: HTMLImageElement;
  charElderTorso: HTMLImageElement;
  charSlip: HTMLImageElement;
  armNormalUpper: HTMLImageElement;
  armNormalForearm: HTMLImageElement;
  armElderUpper: HTMLImageElement;
  armElderForearm: HTMLImageElement;
  flashlightHand: HTMLImageElement;
  toiletOpen: HTMLImageElement;
  toiletSeatDown: HTMLImageElement;
  toiletLidClosed: HTMLImageElement;
  iceDecal: HTMLImageElement;
  bgEarth: HTMLImageElement;
  bgMars: HTMLImageElement;
  bgJupiter: HTMLImageElement;
  ghostWindow: HTMLImageElement;
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

function trackProgress<T>(
  promises: Promise<T>[],
  onProgress?: (loaded: number, total: number) => void
): Promise<T>[] {
  const total = promises.length;
  let loaded = 0;
  onProgress?.(0, total);
  return promises.map((p) =>
    p.finally(() => {
      loaded++;
      onProgress?.(loaded, total);
    })
  );
}

export async function loadFallbackImages(
  onProgress?: (loaded: number, total: number) => void
): Promise<FallbackImages | null> {
  try {
    const [
      charNormal,
      charNormalBody,
      charNormalTorso,
      charMorningWood,
      charElder,
      charElderBody,
      charElderTorso,
      charSlip,
      armNormalUpper,
      armNormalForearm,
      armElderUpper,
      armElderForearm,
      flashlightHand,
      toiletOpen,
      toiletSeatDown,
      toiletLidClosed,
      iceDecal,
      bgEarth,
      bgMars,
      bgJupiter,
      ghostWindow,
    ] = await Promise.all(
      trackProgress(
        [
          loadImg(ASSET_URLS.charNormal),
          loadImg(ASSET_URLS.charNormalBody),
          loadImg(ASSET_URLS.charNormalTorso),
          loadImg(ASSET_URLS.charMorningWood),
          loadImg(ASSET_URLS.charElder),
          loadImg(ASSET_URLS.charElderBody),
          loadImg(ASSET_URLS.charElderTorso),
          loadImg(ASSET_URLS.charSlip),
          loadImg(ASSET_URLS.armNormalUpper),
          loadImg(ASSET_URLS.armNormalForearm),
          loadImg(ASSET_URLS.armElderUpper),
          loadImg(ASSET_URLS.armElderForearm),
          loadImg(ASSET_URLS.flashlightHand),
          loadImg(ASSET_URLS.toiletOpen),
          loadImg(ASSET_URLS.toiletSeatDown),
          loadImg(ASSET_URLS.toiletLidClosed),
          loadImg(ASSET_URLS.iceDecal),
          loadImg(ASSET_URLS.bgEarth),
          loadImg(ASSET_URLS.bgMars),
          loadImg(ASSET_URLS.bgJupiter),
          loadImg(ASSET_URLS.ghostWindow),
        ],
        onProgress
      )
    );
    return {
      charNormal,
      charNormalBody,
      charNormalTorso,
      charMorningWood,
      charElder,
      charElderBody,
      charElderTorso,
      charSlip,
      armNormalUpper,
      armNormalForearm,
      armElderUpper,
      armElderForearm,
      flashlightHand,
      toiletOpen,
      toiletSeatDown,
      toiletLidClosed,
      iceDecal,
      bgEarth,
      bgMars,
      bgJupiter,
      ghostWindow,
    };
  } catch (err) {
    console.warn('[GoldenArc] Failed to load fallback images:', err);
    return null;
  }
}

export async function loadGameTextures(
  onProgress?: (loaded: number, total: number) => void
): Promise<GameTextures | null> {
  try {
    const [
      charNormal,
      charNormalBody,
      charNormalTorso,
      charMorningWood,
      charElder,
      charElderBody,
      charElderTorso,
      charSlip,
      armNormalUpper,
      armNormalForearm,
      armElderUpper,
      armElderForearm,
      flashlightHand,
      toiletOpen,
      toiletOpenBowlMask,
      toiletSeatDown,
      toiletSeatDownBowlMask,
      toiletLidClosed,
      iceDecal,
      bgEarth,
      bgMars,
      bgJupiter,
      ghostWindow,
    ] = await Promise.all(
      trackProgress(
        [
          Assets.load<Texture>(ASSET_URLS.charNormal),
          Assets.load<Texture>(ASSET_URLS.charNormalBody),
          Assets.load<Texture>(ASSET_URLS.charNormalTorso),
          Assets.load<Texture>(ASSET_URLS.charMorningWood),
          Assets.load<Texture>(ASSET_URLS.charElder),
          Assets.load<Texture>(ASSET_URLS.charElderBody),
          Assets.load<Texture>(ASSET_URLS.charElderTorso),
          Assets.load<Texture>(ASSET_URLS.charSlip),
          Assets.load<Texture>(ASSET_URLS.armNormalUpper),
          Assets.load<Texture>(ASSET_URLS.armNormalForearm),
          Assets.load<Texture>(ASSET_URLS.armElderUpper),
          Assets.load<Texture>(ASSET_URLS.armElderForearm),
          Assets.load<Texture>(ASSET_URLS.flashlightHand),
          Assets.load<Texture>(ASSET_URLS.toiletOpen),
          Assets.load<Texture>(ASSET_URLS.toiletOpenBowlMask),
          Assets.load<Texture>(ASSET_URLS.toiletSeatDown),
          Assets.load<Texture>(ASSET_URLS.toiletSeatDownBowlMask),
          Assets.load<Texture>(ASSET_URLS.toiletLidClosed),
          Assets.load<Texture>(ASSET_URLS.iceDecal),
          Assets.load<Texture>(ASSET_URLS.bgEarth),
          Assets.load<Texture>(ASSET_URLS.bgMars),
          Assets.load<Texture>(ASSET_URLS.bgJupiter),
          Assets.load<Texture>(ASSET_URLS.ghostWindow),
        ],
        onProgress
      )
    );

    return {
      charNormal,
      charNormalBody,
      charNormalTorso,
      charMorningWood,
      charElder,
      charElderBody,
      charElderTorso,
      charSlip,
      armNormalUpper,
      armNormalForearm,
      armElderUpper,
      armElderForearm,
      flashlightHand,
      toiletOpen,
      toiletOpenBowlMask,
      toiletSeatDown,
      toiletSeatDownBowlMask,
      toiletLidClosed,
      iceDecal,
      bgEarth,
      bgMars,
      bgJupiter,
      ghostWindow,
    };
  } catch (err) {
    console.warn('[GoldenArc] Failed to load sprite textures, using vector fallback:', err);
    return null;
  }
}
