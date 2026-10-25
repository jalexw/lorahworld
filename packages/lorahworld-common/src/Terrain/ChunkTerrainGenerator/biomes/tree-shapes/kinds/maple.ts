// maple.ts — the scarlet tree of the autumn forests.

import type { ITreeKindDefinition } from "../TreeShape";
import type { TreeKind } from "../TreeKind";

export const MAPLE_TREE: ITreeKindDefinition<TreeKind> = {
  kind: "maple",
  display_name: "Maple",
  trunk_block: "MAPLE_LOG",
  canopy_block: "MAPLE_LEAVES",
  // Bees nest in one maple in five.
  bee_hive_chance: 0.2,
  // Birds nest in about one in eight (see bird-nests.ts).
  bird_nest_chance: 0.12,
  variants: [
    // A maple: a stout trunk under a broad, round blaze of red leaves.
    {
      id: "maple",
      display_name: "Maple",
      weight: 3,
      trunk_height: [4, 6],
      shape: {
        form: "round",
        crown_radius: [2, 2],
        crown_depth: [2, 2],
        crown_center: 0,
        ragged: 0.35,
      },
    },
    // A great maple: a tall trunk on a root or two under a wide crown,
    // clusters of scarlet bulging out of it all round.
    {
      id: "great_maple",
      display_name: "Great maple",
      weight: 2,
      trunk_height: [6, 8],
      shape: {
        form: "spreading",
        trunk_width: 1,
        roots: [0, 1],
        crown_radius: [2, 2],
        clusters: [2, 4],
        cluster_distance: [2, 2],
        cluster_radius: [1, 1],
        cluster_zone: 2,
        ragged: 0.3,
      },
    },
  ],
};
