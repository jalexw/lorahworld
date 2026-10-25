// cloud-shading.ts
//
// What colour the clouds are this frame: their sunlit tops and their
// undersides (the sides are shaded between in the shader), from the
// atmosphere frame. Bright white with pale blue-grey undersides on a clear
// day, greying as the weather overcasts — a dull deck under cloud, slate and
// near-black underneath in a storm — and a dim blue-grey at night, silvered
// by moonlight. The shader adds what depends on where a cloud is in the sky:
// the dusk glow toward the sun, the lightning flash, the fade into the
// horizon and the haze. Pure: colours in three's linear working space.

import { Color } from "three";

export interface IRgb {
  r: number;
  g: number;
  b: number;
}

export interface ICloudShadingInputs {
  /** Daylight factor in [0, 1]. */
  daylight: number;
  /** The weather's (eased) overcast blend in [0, 1]. */
  overcast: number;
  /** Moonlight in [0, 1] (a clear night under a full moon is 1). */
  moon_light: number;
}

export interface ICloudShading {
  readonly top: IRgb;
  readonly bottom: IRgb;
}

/** Overcast at which the clouds are a plain grey deck; beyond it they darken to storm. */
export const CLOUD_OVERCAST_GREY = 0.65 as const satisfies number;

const DAY = {
  clear: { top: new Color("#ffffff"), bottom: new Color("#c4cfdd") },
  grey: { top: new Color("#aab0ba"), bottom: new Color("#6e7684") },
  storm: { top: new Color("#5b616b"), bottom: new Color("#2a2e36") },
} as const;
const NIGHT = { top: new Color("#151a25"), bottom: new Color("#0d1017") } as const;
/** The night clouds under a full moon in a clear sky: the night colours plus the moonlight. */
const MOONLIT = {
  top: NIGHT.top.clone().add(new Color("#556079")),
  bottom: NIGHT.bottom.clone().add(new Color("#2b3242")),
} as const;

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t: number = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
}

/** Write a + (b - a) · t into out. */
function mixInto(out: IRgb, a: IRgb, b: IRgb, t: number): void {
  out.r = a.r + (b.r - a.r) * t;
  out.g = a.g + (b.g - a.g) * t;
  out.b = a.b + (b.b - a.b) * t;
}

const dayTop: IRgb = { r: 0, g: 0, b: 0 };
const dayBottom: IRgb = { r: 0, g: 0, b: 0 };
const nightTop: IRgb = { r: 0, g: 0, b: 0 };
const nightBottom: IRgb = { r: 0, g: 0, b: 0 };

/** How far into the day the clouds are lit, in [0, 1] (0 at night). */
export function getCloudDayFactor(daylight: number): number {
  return smoothstep(0.05, 0.7, clamp01(daylight));
}

/** The clouds' top and underside colours for the frame, written into `out`. */
export function resolveCloudShading(inputs: ICloudShadingInputs, out: ICloudShading): ICloudShading {
  const overcast: number = clamp01(inputs.overcast);
  if (overcast <= CLOUD_OVERCAST_GREY) {
    const t: number = overcast / CLOUD_OVERCAST_GREY;
    mixInto(dayTop, DAY.clear.top, DAY.grey.top, t);
    mixInto(dayBottom, DAY.clear.bottom, DAY.grey.bottom, t);
  } else {
    const t: number = (overcast - CLOUD_OVERCAST_GREY) / (1 - CLOUD_OVERCAST_GREY);
    mixInto(dayTop, DAY.grey.top, DAY.storm.top, t);
    mixInto(dayBottom, DAY.grey.bottom, DAY.storm.bottom, t);
  }
  // Moonlight silvers the night clouds, less so under a thick deck
  const moon: number = clamp01(inputs.moon_light) * (1 - 0.6 * overcast);
  mixInto(nightTop, NIGHT.top, MOONLIT.top, moon);
  mixInto(nightBottom, NIGHT.bottom, MOONLIT.bottom, moon);

  const day: number = getCloudDayFactor(inputs.daylight);
  mixInto(out.top, nightTop, dayTop, day);
  mixInto(out.bottom, nightBottom, dayBottom, day);
  return out;
}
