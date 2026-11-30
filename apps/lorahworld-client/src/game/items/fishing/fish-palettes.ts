// fish-palettes.ts
//
// How each fish is drawn in the hand (`FishModel.tsx`): its shape and size
// and its colours — read straight off its icon's palette
// (`game/world/textures/fishing-sprites.ts`), so a fish held matches the
// fish in the hotbar — and its markings: the perch's dark bands, the
// trout's rosy stripe, the bass's dark band, the salmon's spotted back,
// the golden carp's shining scales and whiskers, grill marks on grilled
// fish, the pufferfish's spikes and the moonfish's glow.

import type { RGBA } from "@/game/world/textures/pixel-textures";
import type { SpritePalette } from "@/game/world/textures/sprite-raster";
import {
  BASS_PALETTE,
  GOLDEN_CARP_PALETTE,
  GRILLED_FISH_PALETTE,
  MOONFISH_PALETTE,
  PERCH_PALETTE,
  PUFFERFISH_PALETTE,
  SALMON_PALETTE,
  TROUT_PALETTE,
} from "@/game/world/textures/fishing-sprites";

export type FishModelItemTypeId =
  | "perch"
  | "trout"
  | "bass"
  | "salmon"
  | "pufferfish"
  | "moonfish"
  | "golden_carp"
  | "grilled_fish";

export type FishShape = "fish" | "puffer" | "disc";
export type FishMarking = "none" | "bands" | "stripe" | "spots" | "scales" | "grill";

export interface IFishModelSpec {
  shape: FishShape;
  /** Head to the root of the tail (rig units). */
  length: number;
  /** Back to belly. */
  depth: number;
  /** Side to side. */
  thickness: number;
  back: string;
  flank: string;
  belly: string;
  fin: string;
  eye: string;
  marking: FishMarking;
  marking_color: string;
  /** A faint glow of its own (the moonfish). */
  glow?: boolean;
  /** Barbels at the mouth (the golden carp). */
  whiskers?: boolean;
}

function hex(color: RGBA | undefined, fallback: string = "#888888"): string {
  if (!color) {
    return fallback;
  }
  return `#${[color[0], color[1], color[2]].map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

function spec(
  palette: SpritePalette,
  shape: Pick<IFishModelSpec, "shape" | "length" | "depth" | "thickness">,
  marking: FishMarking,
  marking_key: string = "S",
  extra: Partial<IFishModelSpec> = {},
): IFishModelSpec {
  return {
    ...shape,
    back: hex(palette.H),
    flank: hex(palette.M),
    belly: hex(palette.L),
    fin: hex(palette.F ?? palette.T),
    eye: hex(palette.e),
    marking,
    marking_color: hex(palette[marking_key]),
    ...extra,
  };
}

const FISH = { shape: "fish", length: 0.34, depth: 0.13, thickness: 0.07 } as const;

export const FISH_MODEL_SPECS: Readonly<Record<FishModelItemTypeId, IFishModelSpec>> = {
  perch: spec(PERCH_PALETTE, FISH, "bands"),
  trout: spec(TROUT_PALETTE, { ...FISH, length: 0.38 }, "stripe", "P"),
  bass: spec(BASS_PALETTE, { ...FISH, length: 0.4, depth: 0.15 }, "stripe"),
  salmon: spec(SALMON_PALETTE, { ...FISH, length: 0.42, depth: 0.13 }, "spots"),
  golden_carp: spec(GOLDEN_CARP_PALETTE, { ...FISH, length: 0.4, depth: 0.16, thickness: 0.08 }, "scales", "S", {
    whiskers: true,
  }),
  grilled_fish: spec(GRILLED_FISH_PALETTE, FISH, "grill", "G"),
  pufferfish: spec(PUFFERFISH_PALETTE, { shape: "puffer", length: 0.22, depth: 0.22, thickness: 0.2 }, "spots"),
  moonfish: spec(MOONFISH_PALETTE, { shape: "disc", length: 0.3, depth: 0.28, thickness: 0.07 }, "none", "S", {
    glow: true,
  }),
};
