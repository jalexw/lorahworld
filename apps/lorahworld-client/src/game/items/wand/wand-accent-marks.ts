// wand/wand-accent-marks.ts
//
// Where a wand's accent marks its shaft — a birch's dark bands, rime, a
// spiral of silver wire, embers glowing in charred cracks, knots in root
// wood, buds — as plain data the model draws (`WandAccents`). All above the
// grip, below the collar.

import type { WandAccentKind } from "../wand-palettes";

/** A ring round the shaft, a wire wound aslant round it, or a speck on it. */
export type WandAccentMarkShape = "band" | "wire" | "speck";

export interface IWandAccentMark {
  readonly shape: WandAccentMarkShape;
  /** Height along the shaft (the grip is the origin). */
  readonly y: number;
  /** Angle round the shaft, radians from +Z toward +X. */
  readonly angle: number;
  /** A band's height, a wire's thickness, a speck's radius. */
  readonly size: number;
  /** How far out from the shaft's surface a speck's centre sits. */
  readonly offset: number;
  /** Whether it glows with the accent colour (embers). */
  readonly glow: boolean;
}

function mark(
  shape: WandAccentMarkShape,
  y: number,
  size: number,
  angle: number = 0,
  offset: number = 0,
  glow: boolean = false,
): IWandAccentMark {
  return { shape, y, size, angle, offset, glow };
}

const WAND_ACCENT_MARKS: Record<WandAccentKind, readonly IWandAccentMark[]> = {
  // The dark lenticels of birch bark
  flecks: [mark("band", 0.1, 0.006), mark("band", 0.16, 0.004), mark("band", 0.23, 0.006)],
  // Rime furring the wood
  rime: [
    mark("speck", 0.09, 0.006, 0.4),
    mark("speck", 0.13, 0.007, 2.6),
    mark("speck", 0.17, 0.006, 4.5),
    mark("speck", 0.21, 0.007, 1.3),
    mark("speck", 0.26, 0.005, 3.4),
  ],
  // Silver wire wound up the rosewood
  wire: [0.09, 0.13, 0.17, 0.21, 0.25].map((y, i) => mark("wire", y, 0.0025, i * 1.1)),
  // Embers still glowing in the char
  embers: [
    mark("speck", 0.11, 0.005, 0.9, -0.002, true),
    mark("speck", 0.18, 0.006, 3.3, -0.002, true),
    mark("speck", 0.25, 0.004, 5.2, -0.002, true),
  ],
  // Knots in the root wood
  knots: [mark("speck", 0.12, 0.011, 1.2, -0.006), mark("speck", 0.21, 0.01, 4.1, -0.006)],
  // Green buds breaking from the willow
  buds: [
    mark("speck", 0.12, 0.009, 1.0, 0.004),
    mark("speck", 0.19, 0.008, 3.9, 0.004),
    mark("speck", 0.25, 0.007, 0.2, 0.004),
  ],
};

/** The marks a wand's accent makes along its shaft (none without one). */
export function getWandAccentMarks(kind: WandAccentKind | null): readonly IWandAccentMark[] {
  return kind ? WAND_ACCENT_MARKS[kind] : [];
}
