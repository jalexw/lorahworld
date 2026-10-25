// falling-foliage-looks.ts
//
// What falls from which trees, as data: the autumn forests' scarlet maples
// shed red, orange and amber leaves, their aspens gold ones, and the cherry
// groves drift pink petals — lighter, slower and carried further by the
// wind. A new kind of falling foliage is one entry here (and its canopy
// block in `FALLING_FOLIAGE_BLOCKS`).

import type { BlockType } from "@lorahworld/common/Blocks";
import { linearPalette, type TLinearRgb } from "../shared/life-colors";

export type TFallingFoliageKind = "maple" | "aspen" | "cherry";

/** The canopy blocks that shed something, and what. */
export const FALLING_FOLIAGE_BLOCKS: Readonly<Partial<Record<BlockType, TFallingFoliageKind>>> = {
  MAPLE_LEAVES: "maple",
  ASPEN_LEAVES: "aspen",
  CHERRY_LEAVES: "cherry",
};

export interface IFallingFoliageLook {
  /** Drawn from the atlas's petal (true) or leaf (false). */
  readonly petal: boolean;
  readonly colors: readonly TLinearRgb[];
  /** Size across, fall speed (units/s), sideways sway (units) and tumble (rad/s): least and most. */
  readonly size: readonly [number, number];
  readonly fall: readonly [number, number];
  readonly sway: readonly [number, number];
  readonly spin: readonly [number, number];
  /** The share of the wind's speed it is carried at. */
  readonly carry: number;
}

export const FALLING_FOLIAGE_LOOKS: Readonly<Record<TFallingFoliageKind, IFallingFoliageLook>> = {
  maple: {
    petal: false,
    colors: linearPalette(["#c8321e", "#a82418", "#e0661c", "#e89a2a", "#d04a1a"]),
    size: [0.14, 0.2],
    fall: [0.55, 0.85],
    sway: [0.25, 0.6],
    spin: [1.5, 4],
    carry: 0.45,
  },
  aspen: {
    petal: false,
    colors: linearPalette(["#e8b830", "#f0cc48", "#d89a28", "#f4dc70"]),
    size: [0.11, 0.16],
    fall: [0.5, 0.8],
    sway: [0.2, 0.5],
    spin: [2, 5],
    carry: 0.5,
  },
  cherry: {
    petal: true,
    colors: linearPalette(["#f7b6cc", "#fbd0de", "#ee8fb0", "#fde6ee"]),
    size: [0.08, 0.12],
    fall: [0.3, 0.5],
    sway: [0.15, 0.4],
    spin: [1, 3],
    carry: 0.7,
  },
};
