// firefly-conditions.ts
//
// When the fireflies come out: at dusk under an open sky and through the
// night — fading in as the daylight falls below `FIREFLY_DAYLIGHT_START`,
// all out by `FIREFLY_DAYLIGHT_FULL` — on a dry evening. Rain puts them
// out, snow keeps them away, and there are none under water or down in a
// cavern. Pure, read off the atmosphere frame.

import { isOpenSkyAtmosphere } from "@lorahworld/common/Atmosphere";
import type { IAtmosphereFrame } from "@/game/world/atmosphere/atmosphere-frame";
import { clamp01, smoothstep } from "../shared/life-math";

/** Fireflies start to show as the daylight falls below this... */
export const FIREFLY_DAYLIGHT_START = 0.4 as const satisfies number;
/** ...and are all out once it is below this. */
export const FIREFLY_DAYLIGHT_FULL = 0.12 as const satisfies number;
/** Precipitation at (and above) which no firefly shows. */
export const FIREFLY_MAX_PRECIPITATION = 0.25 as const satisfies number;

export type TFireflyConditions = Pick<
  IAtmosphereFrame,
  "atmosphere" | "underwater" | "daylight" | "precipitation" | "snow"
>;

/** How strongly the fireflies show right now, in [0, 1]. */
export function fireflyStrength(frame: TFireflyConditions): number {
  if (!isOpenSkyAtmosphere(frame.atmosphere) || frame.underwater) {
    return 0;
  }
  const night: number = smoothstep(FIREFLY_DAYLIGHT_START, FIREFLY_DAYLIGHT_FULL, frame.daylight);
  const dry: number = clamp01(1 - frame.precipitation / FIREFLY_MAX_PRECIPITATION);
  const warm: number = clamp01(1 - frame.snow * 2);
  return night * dry * warm;
}
