import type { Neckline } from "@/game/equipment/torso-wear-styles";

/** How much of the front's depth a neckline is cut at the back. */
export const NECKLINE_BACK_SHARE: number = 0.5;

function smoothstep(from: number, to: number, value: number): number {
  const t: number = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

/**
 * How far below the neck a bodice is cut at `angle` round the torso (0 at
 * the front, toward +x; the back at ±π): the neckline's shape across the
 * front, a gentle scoop at the back, and nothing over the shoulders, where
 * the bodice runs on up as its straps.
 *
 * - `scoop`: a soft curve, deepest at the middle.
 * - `square`: level across the middle of the front, rising steeply at the sides.
 * - `sweetheart`: a dip at the middle between two curves over the bust,
 *   cut lower again toward the arms before the straps.
 */
export function necklineDepthAt(neckline: Neckline, angle: number): number {
  const across: number = Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)));
  const front: number = Math.max(0, Math.cos(across));
  const back: number = neckline.depth * NECKLINE_BACK_SHARE * Math.pow(Math.max(0, -Math.cos(across)), 2);
  // The straps: full height over the shoulders
  const straps: number = 1 - smoothstep(0.95, 1.42, across);
  let shape: number;
  switch (neckline.shape) {
    case "scoop":
      shape = Math.pow(front, 1.6);
      break;
    case "square":
      shape = 1 - smoothstep(0.5, 0.95, across);
      break;
    case "sweetheart":
      // (scaled so the dip at the middle is the full depth)
      shape =
        (0.4 * Math.exp(-Math.pow(across / 0.14, 2)) + 0.4 + 0.3 * smoothstep(0.3, 0.8, across)) / 0.8;
      break;
  }
  return Math.max(neckline.depth * shape * straps, back);
}

/** The deepest a neckline is cut anywhere round the torso. */
export function getNecklineMaxDepth(neckline: Neckline): number {
  let deepest: number = 0;
  for (let step = 0; step < 64; step++) {
    deepest = Math.max(deepest, necklineDepthAt(neckline, (step / 64) * Math.PI * 2));
  }
  return deepest;
}
