// aspen.ts — the golden tree of the autumn forests.

import type { ITreeKindDefinition } from "../TreeShape";
import type { TreeKind } from "../TreeKind";

export const ASPEN_TREE: ITreeKindDefinition<TreeKind> = {
  kind: "aspen",
  display_name: "Aspen",
  trunk_block: "ASPEN_LOG",
  canopy_block: "ASPEN_LEAVES",
  // Bees nest in the odd aspen.
  bee_hive_chance: 0.15,
  // Birds nest in about one in ten (see bird-nests.ts).
  bird_nest_chance: 0.1,
  variants: [
    // An aspen: a tall, straight pale trunk up into a narrow spire of gold.
    {
      id: "aspen",
      display_name: "Aspen",
      weight: 3,
      trunk_height: [6, 8],
      shape: {
        form: "round",
        crown_radius: [1, 1],
        crown_depth: [2, 3],
        crown_center: 0,
        ragged: 0.25,
      },
    },
    // An aspen stand: aspens grow from one root, so two or three pale
    // trunks rise together, each with its own little golden crown.
    {
      id: "aspen_stand",
      display_name: "Aspen stand",
      weight: 2,
      trunk_height: [6, 8],
      shape: {
        form: "forked",
        stems: [1, 2],
        stem_drop: [1, 3],
        crown: "blob",
        crown_radius: [1, 1],
        ragged: 0.25,
      },
    },
  ],
};
