// oak.ts — the temperate tree of the plains and forests.

import type { ITreeKindDefinition } from "../TreeShape";
import type { TreeKind } from "../TreeKind";

export const OAK_TREE: ITreeKindDefinition<TreeKind> = {
  kind: "oak",
  display_name: "Oak",
  trunk_block: "WOOD_LOG",
  canopy_block: "LEAVES",
  // Bees nest in one oak in five.
  bee_hive_chance: 0.2,
  // Birds nest in about one in eight (see bird-nests.ts).
  bird_nest_chance: 0.12,
  variants: [
    // The oak as it has always grown: a short trunk under two 3x3 canopy
    // layers and a cap.
    {
      id: "oak",
      display_name: "Oak",
      weight: 5,
      trunk_height: [3, 4],
      shape: {
        form: "layered",
        canopy: [
          { dy: 0, radius: 1 },
          { dy: 1, radius: 1 },
          { dy: 2, radius: 0 },
        ],
      },
    },
    // A bushy oak: a round, lumpy ball of leaves on a slightly taller trunk.
    {
      id: "bushy_oak",
      display_name: "Bushy oak",
      weight: 3,
      trunk_height: [4, 5],
      shape: {
        form: "round",
        crown_radius: [2, 2],
        crown_depth: [1, 2],
        crown_center: 0,
        ragged: 0.4,
      },
    },
    // A great oak: a tall trunk on buttress roots under a broad, deep
    // crown bulging with clusters of leaves.
    {
      id: "great_oak",
      display_name: "Great oak",
      weight: 2,
      trunk_height: [6, 8],
      shape: {
        form: "spreading",
        trunk_width: 1,
        roots: [0, 2],
        crown_radius: [2, 2],
        clusters: [2, 4],
        cluster_distance: [2, 2],
        cluster_radius: [1, 1],
        cluster_zone: 3,
        ragged: 0.35,
      },
    },
  ],
};
