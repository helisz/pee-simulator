import { Assets, type Texture } from 'pixi.js';

export interface GameTextures {
  charNormal: Texture;
  charNormalBody: Texture;
  charMorningWood: Texture;
  charElder: Texture;
  charElderBody: Texture;
  charSlip: Texture;
  flashlightHand: Texture;
  toiletOpen: Texture;
  toiletOpenBowlMask: Texture;
  toiletSeatDown: Texture;
  toiletSeatDownBowlMask: Texture;
  toiletLidClosed: Texture;
  iceDecal: Texture;
  bgMars: Texture;
}

const BASE = import.meta.env.BASE_URL || '/';

export const ASSET_URLS = {
  charNormal: `${BASE}assets/char_normal.png`,
  charNormalBody: `${BASE}assets/char_normal_body.png`,
  charMorningWood: `${BASE}assets/char_morning_wood.png`,
  charElder: `${BASE}assets/char_elder.png`,
  charElderBody: `${BASE}assets/char_elder_body.png`,
  charSlip: `${BASE}assets/char_slip.png`,
  flashlightHand: `${BASE}assets/flashlight_hand.png`,
  toiletOpen: `${BASE}assets/toilet_open.png`,
  toiletOpenBowlMask: `${BASE}assets/toilet_open_bowl_mask.png`,
  toiletSeatDown: `${BASE}assets/toilet_seat_down.png`,
  toiletSeatDownBowlMask: `${BASE}assets/toilet_seat_down_bowl_mask.png`,
  toiletLidClosed: `${BASE}assets/toilet_lid_closed.png`,
  iceDecal: `${BASE}assets/ice_decal.png`,
  bgMars: `${BASE}assets/bg_mars.jpg`,
} as const;

export interface FallbackImages {
  charNormal: HTMLImageElement;
  charNormalBody: HTMLImageElement;
  charMorningWood: HTMLImageElement;
  charElder: HTMLImageElement;
  charElderBody: HTMLImageElement;
  charSlip: HTMLImageElement;
  flashlightHand: HTMLImageElement;
  toiletOpen: HTMLImageElement;
  toiletSeatDown: HTMLImageElement;
  toiletLidClosed: HTMLImageElement;
  iceDecal: HTMLImageElement;
  bgMars: HTMLImageElement;
}

function loadImg(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

export async function loadFallbackImages(): Promise<FallbackImages | null> {
  try {
    const [
      charNormal,
      charNormalBody,
      charMorningWood,
      charElder,
      charElderBody,
      charSlip,
      flashlightHand,
      toiletOpen,
      toiletSeatDown,
      toiletLidClosed,
      iceDecal,
      bgMars,
    ] = await Promise.all([
      loadImg(ASSET_URLS.charNormal),
      loadImg(ASSET_URLS.charNormalBody),
      loadImg(ASSET_URLS.charMorningWood),
      loadImg(ASSET_URLS.charElder),
      loadImg(ASSET_URLS.charElderBody),
      loadImg(ASSET_URLS.charSlip),
      loadImg(ASSET_URLS.flashlightHand),
      loadImg(ASSET_URLS.toiletOpen),
      loadImg(ASSET_URLS.toiletSeatDown),
      loadImg(ASSET_URLS.toiletLidClosed),
      loadImg(ASSET_URLS.iceDecal),
      loadImg(ASSET_URLS.bgMars),
    ]);
    return {
      charNormal,
      charNormalBody,
      charMorningWood,
      charElder,
      charElderBody,
      charSlip,
      flashlightHand,
      toiletOpen,
      toiletSeatDown,
      toiletLidClosed,
      iceDecal,
      bgMars,
    };
  } catch (err) {
    console.warn('[GoldenArc] Failed to load fallback images:', err);
    return null;
  }
}

export async function loadGameTextures(): Promise<GameTextures | null> {
  try {
    const [
      charNormal,
      charNormalBody,
      charMorningWood,
      charElder,
      charElderBody,
      charSlip,
      flashlightHand,
      toiletOpen,
      toiletOpenBowlMask,
      toiletSeatDown,
      toiletSeatDownBowlMask,
      toiletLidClosed,
      iceDecal,
      bgMars,
    ] = await Promise.all([
      Assets.load<Texture>(ASSET_URLS.charNormal),
      Assets.load<Texture>(ASSET_URLS.charNormalBody),
      Assets.load<Texture>(ASSET_URLS.charMorningWood),
      Assets.load<Texture>(ASSET_URLS.charElder),
      Assets.load<Texture>(ASSET_URLS.charElderBody),
      Assets.load<Texture>(ASSET_URLS.charSlip),
      Assets.load<Texture>(ASSET_URLS.flashlightHand),
      Assets.load<Texture>(ASSET_URLS.toiletOpen),
      Assets.load<Texture>(ASSET_URLS.toiletOpenBowlMask),
      Assets.load<Texture>(ASSET_URLS.toiletSeatDown),
      Assets.load<Texture>(ASSET_URLS.toiletSeatDownBowlMask),
      Assets.load<Texture>(ASSET_URLS.toiletLidClosed),
      Assets.load<Texture>(ASSET_URLS.iceDecal),
      Assets.load<Texture>(ASSET_URLS.bgMars),
    ]);

    return {
      charNormal,
      charNormalBody,
      charMorningWood,
      charElder,
      charElderBody,
      charSlip,
      flashlightHand,
      toiletOpen,
      toiletOpenBowlMask,
      toiletSeatDown,
      toiletSeatDownBowlMask,
      toiletLidClosed,
      iceDecal,
      bgMars,
    };
  } catch (err) {
    console.warn('[GoldenArc] Failed to load sprite textures, using vector fallback:', err);
    return null;
  }
}
