// smoke-shade.ts
//
// The colours of a campfire's smoke and sparks. The smoke is unlit, so it
// is shaded here by the time of day: a pale grey by day, a dark one at
// night — when its lowest puffs also glow warm with the flames under them
// — and a little denser in the rain (damp wood smokes). Embers cool from a
// yellow spark to a dull red as they rise. Pure; writes into a reused
// triple.

import { clamp01, smoothstep } from "../shared/life-math";
import { linearRgb } from "../shared/life-colors";

const SMOKE_DAY = linearRgb("#a9a9a6");
const SMOKE_NIGHT = linearRgb("#2c2b2e");
/** The flames' light on the smoke right above them, at night. */
const SMOKE_FIRELIT = linearRgb("#a8542a");
/** How far up its life a puff still catches the firelight. */
const FIRELIT_SHARE = 0.3;

const EMBER_HOT = linearRgb("#ffd36a");
const EMBER_COOL = linearRgb("#e2401a");

export type TMutableRgb = [number, number, number];

/** The smoke's colour at a daylight factor, `age_share` of the way through a puff's life. */
export function smokeShade(daylight: number, age_share: number, out: TMutableRgb): TMutableRgb {
  const day: number = smoothstep(0.05, 0.6, daylight);
  const firelit: number = (1 - day) * (1 - smoothstep(0, FIRELIT_SHARE, age_share));
  for (let c = 0; c < 3; c++) {
    const base: number = SMOKE_NIGHT[c]! + (SMOKE_DAY[c]! - SMOKE_NIGHT[c]!) * day;
    out[c] = base + (SMOKE_FIRELIT[c]! - base) * firelit * 0.6;
  }
  return out;
}

/** How much thicker the smoke hangs at a precipitation (1 in dry air). */
export function smokeDensity(precipitation: number): number {
  return 1 + 0.35 * clamp01(precipitation);
}

/** An ember's colour, `age_share` of the way through its flight. */
export function emberShade(age_share: number, out: TMutableRgb): TMutableRgb {
  const cool: number = smoothstep(0.15, 0.85, age_share);
  for (let c = 0; c < 3; c++) {
    out[c] = EMBER_HOT[c]! + (EMBER_COOL[c]! - EMBER_HOT[c]!) * cool;
  }
  return out;
}
