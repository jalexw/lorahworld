// bloom-look.ts
//
// How strongly the bloom glows, by the light of the world. Bloom here
// works on the finished frame — colours as the screen shows them, nothing
// brighter than white — so it cannot tell a lantern from a white wall in
// the sun by brightness alone. The time of day tells them apart instead:
// in daylight only the very brightest things glow, and faintly (the sun,
// its glints on the water, a cloud's lit edge), while in the dark — night,
// a cavern, a dungeon — anything bright *is* a light, so the threshold
// drops and lanterns, campfires, spells, the moon and the stars glow
// freely. Pure.

export interface IBloomLook {
  /** Brightness (the largest colour channel, 0..1) above which a pixel glows. */
  threshold: number;
  /** How far below the threshold the glow starts to ease in. */
  knee: number;
  /** How much of the blurred glow is added back onto the frame. */
  strength: number;
}

/** The glow in full daylight: only highlights, softly. */
export const BLOOM_LOOK_DAY: Readonly<IBloomLook> = { threshold: 0.9, knee: 0.08, strength: 0.45 };
/** The glow in the dark: every light source, fully. */
export const BLOOM_LOOK_DARK: Readonly<IBloomLook> = { threshold: 0.56, knee: 0.22, strength: 1.5 };

/** Daylight (the atmosphere frame's, 0..1) below which the look is the dark one, and above which the day one. */
export const BLOOM_DARK_BELOW_DAYLIGHT = 0.15 as const satisfies number;
export const BLOOM_DAY_ABOVE_DAYLIGHT = 0.7 as const satisfies number;

/** Below this strength the bloom is not worth its passes. */
export const BLOOM_MIN_STRENGTH = 0.01 as const satisfies number;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t: number = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function createBloomLook(): IBloomLook {
  return { ...BLOOM_LOOK_DAY };
}

/** The bloom for a `daylight` in [0, 1] (anything else reads as full day). Written into `out`. */
export function resolveBloomLook(daylight: number, out: IBloomLook): IBloomLook {
  const day: number = Number.isFinite(daylight)
    ? smoothstep(BLOOM_DARK_BELOW_DAYLIGHT, BLOOM_DAY_ABOVE_DAYLIGHT, daylight)
    : 1;
  // Weighted both ways, so each end is its look exactly
  const dark: number = 1 - day;
  out.threshold = BLOOM_LOOK_DARK.threshold * dark + BLOOM_LOOK_DAY.threshold * day;
  out.knee = BLOOM_LOOK_DARK.knee * dark + BLOOM_LOOK_DAY.knee * day;
  out.strength = BLOOM_LOOK_DARK.strength * dark + BLOOM_LOOK_DAY.strength * day;
  return out;
}
