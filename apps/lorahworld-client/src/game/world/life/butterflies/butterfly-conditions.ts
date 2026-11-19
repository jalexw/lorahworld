// butterfly-conditions.ts
//
// When butterflies are out: by day under an open sky, in clear-ish weather —
// fewer under heavy cloud, none in the rain or the snow, none in a gale,
// none under water. Pure, read off the atmosphere frame.

import { isOpenSkyAtmosphere } from "@lorahworld/common/Atmosphere";
import type { IAtmosphereFrame } from "@/game/world/atmosphere/atmosphere-frame";
import { clamp01, smoothstep } from "../shared/life-math";

/** Butterflies come out as the daylight rises past this... */
export const BUTTERFLY_DAYLIGHT_START = 0.35 as const satisfies number;
/** ...and are all out above this. */
export const BUTTERFLY_DAYLIGHT_FULL = 0.65 as const satisfies number;
/** Precipitation at (and above) which none fly. */
export const BUTTERFLY_MAX_PRECIPITATION = 0.15 as const satisfies number;
/** Wind strengths over which they shelter. */
export const BUTTERFLY_WIND_SHELTER: readonly [number, number] = [0.6, 0.95];

export type TButterflyConditions = Pick<
  IAtmosphereFrame,
  "atmosphere" | "underwater" | "daylight" | "precipitation" | "snow" | "overcast"
> & { wind: { strength: number } };

/** How strongly the butterflies show right now, in [0, 1]. */
export function butterflyStrength(frame: TButterflyConditions): number {
  if (!isOpenSkyAtmosphere(frame.atmosphere) || frame.underwater) {
    return 0;
  }
  const day: number = smoothstep(BUTTERFLY_DAYLIGHT_START, BUTTERFLY_DAYLIGHT_FULL, frame.daylight);
  const dry: number = clamp01(1 - frame.precipitation / BUTTERFLY_MAX_PRECIPITATION);
  const warm: number = clamp01(1 - frame.snow * 2);
  const calm: number = 1 - smoothstep(BUTTERFLY_WIND_SHELTER[0], BUTTERFLY_WIND_SHELTER[1], frame.wind.strength);
  const sunny: number = 1 - 0.5 * clamp01(frame.overcast);
  return day * dry * warm * calm * sunny;
}
