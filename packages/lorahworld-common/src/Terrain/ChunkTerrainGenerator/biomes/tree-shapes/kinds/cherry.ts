// cherry.ts — the blossom trees of the cherry groves.

import type { ITreeKindDefinition } from "../TreeShape";
import type { TreeKind } from "../TreeKind";

export const CHERRY_TREE: ITreeKindDefinition<TreeKind> = {
  kind: "cherry",
  display_name: "Cherry",
  trunk_block: "CHERRY_LOG",
  canopy_block: "CHERRY_LEAVES",
  // The blossom groves hum with bees: three cherries in ten carry a hive.
  bee_hive_chance: 0.3,
  // Birds nest in about one in eight (see bird-nests.ts).
  bird_nest_chance: 0.12,
  variants: [
    // The cherry as it has always grown: a short trunk under a broad,
    // rounded cloud of blossom.
    {
      id: "cherry",
      display_name: "Cherry",
      weight: 3,
      trunk_height: [3, 4],
      shape: {
        form: "layered",
        canopy: [
          { dy: -1, radius: 2 },
          { dy: 0, radius: 2 },
          { dy: 1, radius: 1 },
        ],
      },
    },
    // A great cherry: a taller trunk under a wide, billowing cloud of
    // blossom, puffs of it bulging out low around the crown.
    {
      id: "great_cherry",
      display_name: "Great cherry",
      weight: 2,
      trunk_height: [4, 6],
      shape: {
        form: "spreading",
        trunk_width: 1,
        crown_radius: [2, 2],
        clusters: [3, 4],
        cluster_distance: [2, 2],
        cluster_radius: [1, 1],
        cluster_zone: 2,
        ragged: 0.25,
      },
    },
  ],
};
