import { Filter, GlProgram, Texture } from 'pixi.js';
import type { UrineParticle } from './physics';

const METABALL_VERTEX = `
  in vec2 aPosition;
  out vec2 vTextureCoord;

  uniform vec4 uInputSize;
  uniform vec4 uOutputFrame;
  uniform vec4 uOutputTexture;

  vec4 filterVertexPosition( void )
  {
    vec2 position = aPosition * uOutputFrame.zw + uOutputFrame.xy;
    position.x = position.x * (2.0 / uOutputTexture.x) - 1.0;
    position.y = position.y * (2.0 * uOutputTexture.z / uOutputTexture.y) - uOutputTexture.z;
    return vec4(position, 0.0, 1.0);
  }

  vec2 filterTextureCoord( void )
  {
    return aPosition * (uOutputFrame.zw * uInputSize.zw);
  }

  void main(void)
  {
    gl_Position = filterVertexPosition();
    vTextureCoord = filterTextureCoord();
  }
`;

const METABALL_FRAGMENT = `
  in vec2 vTextureCoord;
  out vec4 finalColor;

  uniform sampler2D uTexture;
  uniform float uDarkMix;

  void main(void)
  {
    vec4 src = texture(uTexture, vTextureCoord);
    float d = src.a;

    // Outside puddle threshold -> fully transparent
    if (d < 0.34) {
      finalColor = vec4(0.0);
      return;
    }

    // Crisp anti-aliased edge factor for cel-shaded liquid pool
    float edgeMask = smoothstep(0.34, 0.40, d);
    // Warm amber comic outline ring around the merged puddle contour
    float fillMask = smoothstep(0.42, 0.48, d);
    // Subtle lighter golden inner gloss plateau
    float glossMask = smoothstep(0.76, 0.90, d);

    vec3 normalOutline = vec3(0.85, 0.69, 0.23);  // #D9AF3B soft golden rim
    vec3 normalFill    = vec3(1.00, 0.91, 0.46);  // #FFE875 pale golden liquid
    vec3 normalGloss   = vec3(1.00, 0.97, 0.78);  // #FFF7C7 soft sheen

    vec3 darkOutline   = vec3(0.64, 0.45, 0.09);  // #A37218 lighter amber rim
    vec3 darkFill      = vec3(0.87, 0.65, 0.23);  // #DFA63A softer dehydrated amber
    vec3 darkGloss     = vec3(0.96, 0.81, 0.47);  // #F5CE78 warm sheen

    vec3 outlineColor = mix(normalOutline, darkOutline, uDarkMix);
    vec3 fillColor    = mix(normalFill, darkFill, uDarkMix);
    vec3 glossColor   = mix(normalGloss, darkGloss, uDarkMix);

    vec3 col = mix(outlineColor, fillColor, fillMask);
    col = mix(col, glossColor, glossMask * 0.38);

    // Lighter opacity so floor tiles cleanly show through
    float alpha = edgeMask * mix(0.76, 0.66, fillMask);
    finalColor = vec4(col * alpha, alpha);
  }
`;

export interface UrinePalette {
  main: number;
  secondary: number;
  outline: number;
  stain: number;
  splash: number;
  highlight: number;
  waterR: number;
  waterG: number;
  waterB: number;
  cssFill: string;
  cssOutline: string;
  cssStain: string;
  cssStainOutline: string;
  cssSplash: (alpha: number) => string;
}

export function getUrinePalette(isDark: boolean, isMars = false): UrinePalette {
  if (isDark) {
    return {
      main: 0xdfa63a,
      secondary: 0xd1982e,
      outline: 0xa37218,
      stain: 0xcfa03e,
      splash: 0xdfa63a,
      highlight: 0xf5ce78,
      waterR: 0xdf,
      waterG: 0xa6,
      waterB: 0x3a,
      cssFill: 'rgba(223, 166, 58, 0.66)',
      cssOutline: 'rgba(163, 114, 24, 0.65)',
      cssStain: 'rgba(207, 160, 62, 0.46)',
      cssStainOutline: 'rgba(163, 114, 24, 0.25)',
      cssSplash: (alpha: number) => `rgba(223, 166, 58, ${alpha * 0.85})`,
    };
  }
  return {
    main: isMars ? 0xf5cd58 : 0xffe875,
    secondary: 0xfff099,
    outline: 0xd9af3b,
    stain: 0xf2da6b,
    splash: 0xffe875,
    highlight: isMars ? 0xfff1d6 : 0xffffff,
    waterR: 0xff,
    waterG: 0xe8,
    waterB: 0x75,
    cssFill: 'rgba(255, 232, 117, 0.62)',
    cssOutline: 'rgba(217, 175, 59, 0.58)',
    cssStain: 'rgba(242, 218, 107, 0.42)',
    cssStainOutline: 'rgba(217, 175, 59, 0.22)',
    cssSplash: (alpha: number) => `rgba(255, 232, 117, ${alpha * 0.85})`,
  };
}

/**
 * Creates a lightweight PixiJS v8 WebGL Metaball Filter for merging floor liquid puddles
 * into a single organic cel-shaded silhouette with a unified comic outline.
 * Returns null if shader compilation fails (caller gracefully falls back to organic polygons).
 */
export function createMetaballPuddleFilter(): Filter | null {
  try {
    const glProgram = GlProgram.from({
      vertex: METABALL_VERTEX,
      fragment: METABALL_FRAGMENT,
      name: 'golden-arc-metaball-puddle',
    });
    const filter = new Filter({
      glProgram,
      padding: 18,
      antialias: 'on',
      resources: {
        metaballUniforms: {
          uDarkMix: { value: 0.0, type: 'f32' },
        },
      },
    });
    return filter;
  } catch (err) {
    console.warn('[GoldenArc] Metaball filter unavailable, using organic polygon fallback:', err);
    return null;
  }
}

/**
 * Generates a soft radial alpha falloff blob texture (64x64) for Metaball density stamping.
 */
export function createSoftBlobTexture(): Texture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0.0, 'rgba(255, 255, 255, 1.0)');
    grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.88)');
    grad.addColorStop(0.65, 'rgba(255, 255, 255, 0.36)');
    grad.addColorStop(1.0, 'rgba(255, 255, 255, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  return Texture.from(canvas);
}

/**
 * Deterministic polar-harmonic organic puddle contour (never a stiff plain circle).
 */
export function getOrganicBlobPoints(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  segments = 20
): number[] {
  const pts: number[] = [];
  const p1 = (seed * 1.73) % (Math.PI * 2);
  const p2 = (seed * 3.19 + 1.1) % (Math.PI * 2);
  const p3 = (seed * 0.91 + 2.4) % (Math.PI * 2);
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const wobble =
      1 +
      0.16 * Math.sin(3 * a + p1) +
      0.09 * Math.sin(5 * a + p2) +
      0.11 * Math.cos(2 * a + p3);
    pts.push(cx + Math.cos(a) * rx * wobble, cy + Math.sin(a) * ry * wobble);
  }
  return pts;
}

/**
 * Deterministic vertical gravity-pulled splatter silhouette for wall & upright toilet lid stains.
 */
export function getWallDripPoints(
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  segments = 20
): number[] {
  const pts: number[] = [];
  const p1 = (seed * 2.17) % (Math.PI * 2);
  const p2 = (seed * 4.13 + 0.7) % (Math.PI * 2);
  const dripPhase = (seed % 3 - 1) * 0.25;
  for (let i = 0; i < segments; i++) {
    const a = (i / segments) * Math.PI * 2;
    const downFactor = Math.max(0, Math.sin(a)); // 1 straight down in screen space
    const wobble =
      1 +
      0.14 * Math.sin(3 * a + p1) +
      0.10 * Math.cos(5 * a + p2);
    // Elongate downward with a natural gravity drip lobe
    const dripLobe =
      Math.pow(downFactor, 3.2) *
      (0.55 + 0.35 * Math.cos(a * 4 + dripPhase * 3.0));
    pts.push(
      cx + Math.cos(a) * rx * wobble,
      cy + Math.sin(a) * ry * (wobble + dripLobe)
    );
  }
  return pts;
}

/**
 * Deterministic small satellite splatter offsets around a floor decal.
 */
export function getSatelliteOffsets(
  seed: number
): Array<{ ox: number; oy: number; rScale: number }> {
  const count = 2 + (Math.abs(seed) % 3); // 2..4 droplets
  const out: Array<{ ox: number; oy: number; rScale: number }> = [];
  for (let i = 0; i < count; i++) {
    const s = seed * 7.3 + i * 2.9;
    const ang = (s * 1.618) % (Math.PI * 2);
    const dist = 1.05 + ((Math.sin(s * 3.7) * 0.5 + 0.5) * 0.42);
    const rScale = 0.16 + ((Math.cos(s * 5.1) * 0.5 + 0.5) * 0.16);
    out.push({
      ox: Math.cos(ang) * dist,
      oy: Math.sin(ang) * dist,
      rScale,
    });
  }
  return out;
}

export interface StreamRibbon {
  /** Closed polygon vertices [x0,y0,x1,y1,...] for the full tapered ribbon body */
  bodyPoly: number[];
  /** Closed polygon vertices [x0,y0,x1,y1,...] for the continuous inner highlight band */
  highlightPoly: number[];
  /** Outer stroke polygon slightly wider than bodyPoly for comic outline */
  outlinePoly: number[];
  /** Head/tail anchor points for optional rounding caps */
  headX: number;
  headY: number;
  headR: number;
  tailX: number;
  tailY: number;
  tailR: number;
}

/**
 * Groups active stream particles by age into contiguous smooth tapered ribbons
 * (splitting across real breaks like drip cutoff or stone blockages so no phantom bridge appears).
 */
export function buildStreamRibbons(
  particles: UrineParticle[],
  projFn: (x: number, y: number, z: number) => { sx: number; sy: number },
  renderScale: number,
  widthMult = 1.0
): StreamRibbon[] {
  if (particles.length === 0) return [];
  // Sort youngest (closest to nozzle) -> oldest (closest to landing/tail)
  const sorted = particles.slice().sort((a, b) => a.age - b.age);

  const chains: UrineParticle[][] = [];
  let current: UrineParticle[] = [sorted[0]];
  const maxGapSq = 0.44 * 0.44; // break ribbon on true stream cutoffs / teleport jumps

  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    const dx = curr.x - prev.x;
    const dy = curr.y - prev.y;
    const dz = curr.z - prev.z;
    if (dx * dx + dy * dy + dz * dz > maxGapSq) {
      chains.push(current);
      current = [curr];
    } else {
      current.push(curr);
    }
  }
  chains.push(current);

  const ribbons: StreamRibbon[] = [];

  for (const chain of chains) {
    if (chain.length < 2) continue;

    // Sample screen points & smooth gently to eliminate micro-jitter
    const rawPts: Array<{ x: number; y: number; r: number }> = [];
    for (let i = 0; i < chain.length; i++) {
      const p = chain[i];
      const sp = projFn(p.x, p.y, p.z);
      const t = i / Math.max(1, chain.length - 1);
      // Slight hydrodynamic taper: full near nozzle -> sleek mid -> narrower tip
      const taper = 1.12 - t * 0.42;
      rawPts.push({
        x: sp.sx,
        y: sp.sy,
        r: Math.max(1.1, p.radius * renderScale * widthMult * taper),
      });
    }

    // One-pass Laplacian smoothing on interior points keeps arc silky smooth
    const pts = rawPts.map((pt, i) => {
      if (i === 0 || i === rawPts.length - 1) return pt;
      const a = rawPts[i - 1];
      const b = rawPts[i + 1];
      return {
        x: a.x * 0.22 + pt.x * 0.56 + b.x * 0.22,
        y: a.y * 0.22 + pt.y * 0.56 + b.y * 0.22,
        r: pt.r,
      };
    });

    const n = pts.length;
    const leftBody: number[] = [];
    const rightBody: number[] = [];
    const leftOut: number[] = [];
    const rightOut: number[] = [];
    const leftHi: number[] = [];
    const rightHi: number[] = [];

    for (let i = 0; i < n; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[Math.min(n - 1, i + 1)];
      let tx = p1.x - p0.x;
      let ty = p1.y - p0.y;
      const len = Math.hypot(tx, ty) || 1;
      tx /= len;
      ty /= len;
      // Perpendicular normal (pointing roughly upward on left-to-right arc)
      let nx = -ty;
      let ny = tx;
      if (ny > 0) {
        nx = -nx;
        ny = -ny;
      }

      const r = pts[i].r;
      const rOut = r + Math.max(0.65, 0.85 * renderScale);

      leftBody.push(pts[i].x + nx * r, pts[i].y + ny * r);
      rightBody.push(pts[i].x - nx * r, pts[i].y - ny * r);

      leftOut.push(pts[i].x + nx * rOut, pts[i].y + ny * rOut);
      rightOut.push(pts[i].x - nx * rOut, pts[i].y - ny * rOut);

      // Continuous highlight band hugging the upper edge of the liquid ribbon
      const hiOffset = r * 0.36;
      const hiHalf = Math.max(0.8, r * 0.24);
      leftHi.push(
        pts[i].x + nx * (hiOffset + hiHalf),
        pts[i].y + ny * (hiOffset + hiHalf)
      );
      rightHi.push(
        pts[i].x + nx * (hiOffset - hiHalf),
        pts[i].y + ny * (hiOffset - hiHalf)
      );
    }

    const bodyPoly: number[] = [...leftBody];
    const outlinePoly: number[] = [...leftOut];
    const highlightPoly: number[] = [...leftHi];
    for (let i = rightBody.length - 2; i >= 0; i -= 2) {
      bodyPoly.push(rightBody[i], rightBody[i + 1]);
      outlinePoly.push(rightOut[i], rightOut[i + 1]);
      highlightPoly.push(rightHi[i], rightHi[i + 1]);
    }

    ribbons.push({
      bodyPoly,
      outlinePoly,
      highlightPoly,
      headX: pts[0].x,
      headY: pts[0].y,
      headR: pts[0].r,
      tailX: pts[n - 1].x,
      tailY: pts[n - 1].y,
      tailR: pts[n - 1].r,
    });
  }

  return ribbons;
}

/**
 * Computes a velocity-aligned teardrop polygon: rounded head facing forward,
 * tapered tail trailing behind based on screen-space velocity magnitude.
 */
export function getTeardropPoints(
  sx: number,
  sy: number,
  svx: number,
  svy: number,
  baseRadius: number
): number[] {
  const speed = Math.hypot(svx, svy);
  const angle = speed > 1 ? Math.atan2(svy, svx) : -Math.PI / 2;
  const stretch = Math.max(1.0, Math.min(3.1, 1.0 + speed / 260));
  const c = Math.cos(angle);
  const s = Math.sin(angle);

  const rx = baseRadius * stretch;
  const ry = baseRadius * Math.max(0.58, 1.0 / Math.sqrt(stretch * 0.72 + 0.28));

  // Local teardrop contour: blunt rounded tip at +rx, sleek tapered tail at -rx*1.45
  const local: Array<[number, number]> = [
    [rx * 1.0, 0],
    [rx * 0.72, ry * 0.76],
    [rx * 0.15, ry * 1.0],
    [-rx * 0.55, ry * 0.62],
    [-rx * 1.48, 0],
    [-rx * 0.55, -ry * 0.62],
    [rx * 0.15, -ry * 1.0],
    [rx * 0.72, -ry * 0.76],
  ];

  const out: number[] = [];
  for (const [lx, ly] of local) {
    out.push(sx + lx * c - ly * s, sy + lx * s + ly * c);
  }
  return out;
}
