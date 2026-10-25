// sky-color.ts
//
// The colour math the atmosphere resolver works in: hex parsing, linear
// blends that land exactly on their endpoints, and the flat greys every
// overcast sky is pulled toward.

import type { HexColor } from "./AtmosphereType";

/** A color as three channels in [0, 1]. */
export type RgbColor = readonly [r: number, g: number, b: number];

export function hexToRgb(hex: HexColor | string): RgbColor {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) {
    throw new TypeError(`Expected a '#rrggbb' hex color, received '${hex}'!`);
  }
  const value: number = Number.parseInt(match[1]!, 16);
  return [
    ((value >> 16) & 0xff) / 255,
    ((value >> 8) & 0xff) / 255,
    (value & 0xff) / 255,
  ];
}

/** Linear blend that lands exactly on its endpoints at t = 0 and t = 1. */
export function lerp(from: number, to: number, t: number): number {
  if (t <= 0) {
    return from;
  }
  if (t >= 1) {
    return to;
  }
  return from + (to - from) * t;
}

export function lerpRgb(from: RgbColor, to: RgbColor, t: number): RgbColor {
  return [lerp(from[0], to[0], t), lerp(from[1], to[1], t), lerp(from[2], to[2], t)];
}

export function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t: number = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/** The flat grey every overcast horizon is pulled toward, day or night. */
export const OVERCAST_SKY_DAY: RgbColor = hexToRgb("#8e959c");
export const OVERCAST_SKY_NIGHT: RgbColor = hexToRgb("#07080c");
/** ...and the slightly darker grey of an overcast sky overhead. */
export const OVERCAST_ZENITH_DAY: RgbColor = hexToRgb("#757c84");
export const OVERCAST_ZENITH_NIGHT: RgbColor = hexToRgb("#040508");
