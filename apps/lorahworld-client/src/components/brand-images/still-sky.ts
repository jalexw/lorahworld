import type { BackdropStar } from "@/components/sky-backdrop/star-field";

/** A star of the still sky, in the picture's own pixels. */
export interface StillSkyStar {
  cx: number;
  cy: number;
  r: number;
  opacity: number;
}

/**
 * The title screen's stars (placed in percent of the backdrop) laid out on a
 * `width` × `height` picture. A social card or a home screen icon is seen
 * shrunk, so the radii are scaled by `radiusScale` to keep the stars from
 * vanishing; their brightness is each star's peak, the sky caught mid-twinkle.
 */
export function placeStillSkyStars(
  stars: readonly BackdropStar[],
  width: number,
  height: number,
  radiusScale: number,
): StillSkyStar[] {
  return stars.map(
    ({ x, y, radius, alpha }: BackdropStar): StillSkyStar => ({
      cx: round((x / 100) * width),
      cy: round((y / 100) * height),
      r: round(radius * radiusScale),
      opacity: alpha,
    }),
  );
}

/**
 * The SkyBackdrop's glow layers breathe between 0.3 and 0.9 opacity
 * (`animate-sky-glow`); a still picture catches them at their brightest.
 */
export const STILL_SKY_GLOW_OPACITY = 0.9;

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
