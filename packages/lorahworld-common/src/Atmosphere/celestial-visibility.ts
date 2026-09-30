// celestial-visibility.ts
//
// How much of the sun and the stars a world shows right now. Both are
// properties of the world's atmosphere type (an open sky has them, a cavern
// or dungeon does not — `look.sun` / `look.stars`), both hide behind cloud
// (the weather condition's `celestial_visibility`), and the stars also wait
// for dark: they come out as the daylight fades after sunset and go in again
// at dawn. Where the sun sits in the sky is the client's business (it follows
// the clock's phase); this only says how strongly each should show.

import type { IAtmosphereTypeDefinition } from "./AtmosphereType";
import type { IWeatherConditionDefinition } from "./WeatherCondition";

/**
 * Daylight factor (see `getDaylightFactor` in `WorldTime.ts`) at which the
 * first stars appear; they brighten as it falls to 0 (full night). 0.5 is
 * the daylight exactly at sunset and sunrise, so the stars come out through
 * dusk and fade through dawn.
 */
export const STARS_APPEAR_BELOW_DAYLIGHT = 0.5 as const satisfies number;

export interface ICelestialVisibility {
  /**
   * How strongly the sun shows, in [0, 1], wherever it is in the sky — the
   * client still hides it below the horizon.
   */
  sun: number;
  /** How strongly the stars show, in [0, 1]. */
  stars: number;
}

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}

/**
 * How dark it is for the stars, in [0, 1]: 0 at or above
 * {@link STARS_APPEAR_BELOW_DAYLIGHT}, easing up to 1 at full night.
 */
export function getStarlightFactor(daylight: number): number {
  const t: number = clamp01(1 - daylight / STARS_APPEAR_BELOW_DAYLIGHT);
  return t * t * (3 - 2 * t);
}

/**
 * How much sun and how many stars show in an atmosphere under a weather
 * condition at a daylight factor (already the atmosphere's own: 0 around the
 * clock where it has no daylight cycle).
 *
 * The sun only exists where the atmosphere both has one and follows the
 * clock — a sky that never sees day has no sun to cross it.
 */
export function resolveCelestialVisibility(opts: {
  atmosphere: IAtmosphereTypeDefinition;
  condition: IWeatherConditionDefinition;
  daylight: number;
}): ICelestialVisibility {
  const { atmosphere, condition } = opts;
  const clearness: number = clamp01(condition.celestial_visibility);
  const hasSun: boolean = atmosphere.look.sun && atmosphere.daylight_cycle;
  return {
    sun: hasSun ? clearness : 0,
    stars: atmosphere.look.stars
      ? clearness * getStarlightFactor(clamp01(opts.daylight))
      : 0,
  };
}
