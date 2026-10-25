// acacia.ts — the savanna tree.

import type { ITreeKindDefinition } from "../TreeShape";
import type { TreeKind } from "../TreeKind";

export const ACACIA_TREE: ITreeKindDefinition<TreeKind> = {
  kind: "acacia",
  display_name: "Acacia",
  trunk_block: "ACACIA_LOG",
  canopy_block: "ACACIA_LEAVES",
  // The odd acacia on the savanna carries a hive.
  bee_hive_chance: 0.12,
  // Birds nest in about one in ten (see bird-nests.ts).
  bird_nest_chance: 0.1,
  variants: [
    // The acacia as it has always grown: a bare trunk under a flat, wide crown.
    {
      id: "acacia",
      display_name: "Acacia",
      weight: 3,
      trunk_height: [4, 5],
      shape: {
        form: "layered",
        canopy: [
          { dy: 0, radius: 2 },
          { dy: 1, radius: 1 },
        ],
      },
    },
    // A forked acacia: the trunk splits at the ground into two or three
    // stems of different heights, each spreading its own flat crown, so the
    // crowns stack in tiers.
    {
      id: "forked_acacia",
      display_name: "Forked acacia",
      weight: 3,
      trunk_height: [5, 7],
      shape: {
        form: "forked",
        stems: [1, 2],
        stem_drop: [1, 3],
        crown: "disc",
        crown_radius: [2, 2],
        ragged: 0.3,
      },
    },
  ],
};
