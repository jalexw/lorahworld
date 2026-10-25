// jungle.ts — the towering trees of the jungle.

import type { ITreeKindDefinition } from "../TreeShape";
import type { TreeKind } from "../TreeKind";

export const JUNGLE_TREE: ITreeKindDefinition<TreeKind> = {
  kind: "jungle",
  display_name: "Jungle tree",
  trunk_block: "JUNGLE_LOG",
  canopy_block: "JUNGLE_LEAVES",
  // Now and then a jungle tree carries a hive.
  bee_hive_chance: 0.1,
  // Birds nest in about one in twelve (see bird-nests.ts).
  bird_nest_chance: 0.08,
  variants: [
    // The jungle tree as it has always grown: a tall trunk under a deep,
    // broad canopy.
    {
      id: "jungle",
      display_name: "Jungle tree",
      weight: 3,
      trunk_height: [5, 7],
      shape: {
        form: "layered",
        canopy: [
          { dy: -1, radius: 2 },
          { dy: 0, radius: 2 },
          { dy: 1, radius: 1 },
          { dy: 2, radius: 0 },
        ],
      },
    },
    // A jungle giant: the tallest tree in the world, a massive 2×2 trunk
    // flaring into buttress roots under a huge, lumpy crown.
    {
      id: "jungle_giant",
      display_name: "Jungle giant",
      weight: 2,
      trunk_height: [10, 13],
      shape: {
        form: "spreading",
        trunk_width: 2,
        roots: [2, 4],
        crown_radius: [2, 3],
        clusters: [2, 4],
        cluster_distance: [2, 2],
        cluster_radius: [1, 1],
        cluster_zone: 4,
        ragged: 0.3,
      },
    },
  ],
};
