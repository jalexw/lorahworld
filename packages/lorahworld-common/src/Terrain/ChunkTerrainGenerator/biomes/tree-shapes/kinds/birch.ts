// birch.ts — the pale, slender tree of the forests, plains and taiga.

import type { ITreeKindDefinition } from "../TreeShape";
import type { TreeKind } from "../TreeKind";

export const BIRCH_TREE: ITreeKindDefinition<TreeKind> = {
  kind: "birch",
  display_name: "Birch",
  trunk_block: "BIRCH_LOG",
  canopy_block: "BIRCH_LEAVES",
  // Bees nest in one birch in five.
  bee_hive_chance: 0.2,
  // Birds nest in about one in eight (see bird-nests.ts).
  bird_nest_chance: 0.12,
  variants: [
    // A birch: a slim white trunk up into a narrow egg of leaves.
    {
      id: "birch",
      display_name: "Birch",
      weight: 3,
      trunk_height: [5, 6],
      shape: {
        form: "round",
        crown_radius: [1, 1],
        crown_depth: [2, 3],
        crown_center: 0,
        ragged: 0.3,
      },
    },
    // A tall birch: the same, stretched — a taller trunk, a longer crown,
    // sometimes a little wider.
    {
      id: "tall_birch",
      display_name: "Tall birch",
      weight: 2,
      trunk_height: [7, 9],
      shape: {
        form: "round",
        crown_radius: [1, 2],
        crown_depth: [3, 3],
        crown_center: 0,
        ragged: 0.35,
      },
    },
    // A birch clump: two or three slim trunks rising together from one
    // root, each with its own little crown.
    {
      id: "birch_clump",
      display_name: "Birch clump",
      weight: 1,
      trunk_height: [5, 7],
      shape: {
        form: "forked",
        stems: [1, 2],
        stem_drop: [1, 2],
        crown: "blob",
        crown_radius: [1, 1],
        ragged: 0.3,
      },
    },
  ],
};
