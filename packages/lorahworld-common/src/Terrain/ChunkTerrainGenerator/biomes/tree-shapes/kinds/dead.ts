// dead.ts — the leafless trunks of the dead forest.

import type { ITreeKindDefinition } from "../TreeShape";
import type { TreeKind } from "../TreeKind";

export const DEAD_TREE: ITreeKindDefinition<TreeKind> = {
  kind: "dead",
  display_name: "Dead tree",
  trunk_block: "DEAD_LOG",
  canopy_block: null,
  // Crows build on top of about one dead trunk in seven (see bird-nests.ts).
  bird_nest_chance: 0.15,
  variants: [
    // A bare, leafless grey trunk.
    {
      id: "dead",
      display_name: "Dead tree",
      weight: 2,
      trunk_height: [4, 6],
      shape: { form: "layered", canopy: [] },
    },
    // A gnarled snag: a tall dead trunk split into bare stems of
    // different heights, gripping the earth with its roots.
    {
      id: "gnarled_snag",
      display_name: "Gnarled snag",
      weight: 3,
      trunk_height: [5, 8],
      shape: {
        form: "forked",
        stems: [1, 2],
        stem_drop: [1, 4],
        crown: "none",
        crown_radius: [0, 0],
        roots: [0, 2],
        ragged: 0,
      },
    },
  ],
};
