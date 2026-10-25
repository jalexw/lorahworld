// pine.ts — the taiga conifer.

import type { ITreeKindDefinition } from "../TreeShape";
import type { TreeKind } from "../TreeKind";

export const PINE_TREE: ITreeKindDefinition<TreeKind> = {
  kind: "pine",
  display_name: "Pine",
  trunk_block: "PINE_LOG",
  canopy_block: "PINE_LEAVES",
  // Birds nest in about one pine in ten (see bird-nests.ts).
  bird_nest_chance: 0.1,
  variants: [
    // The pine as it has always grown: a trunk wearing tiers of foliage
    // that narrow towards a single leaf at the tip.
    {
      id: "pine",
      display_name: "Pine",
      weight: 4,
      trunk_height: [5, 6],
      shape: {
        form: "layered",
        canopy: [
          { dy: -3, radius: 2 },
          { dy: -2, radius: 1 },
          { dy: -1, radius: 2 },
          { dy: 0, radius: 1 },
          { dy: 1, radius: 0 },
        ],
      },
    },
    // A tall spruce: a spire of alternating tiers down a long trunk.
    {
      id: "spruce",
      display_name: "Tall spruce",
      weight: 3,
      trunk_height: [8, 11],
      shape: {
        form: "conifer",
        bare_trunk: [2, 3],
        max_radius: 2,
        tier_growth: 3,
        ragged: 0.3,
      },
    },
  ],
};
