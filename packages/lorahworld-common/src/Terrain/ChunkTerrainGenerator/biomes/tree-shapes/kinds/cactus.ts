// cactus.ts — not a tree at all: the columns of the deserts.

import type { ITreeKindDefinition } from "../TreeShape";
import type { TreeKind } from "../TreeKind";

export const CACTUS_TREE: ITreeKindDefinition<TreeKind> = {
  kind: "cactus",
  display_name: "Cactus",
  trunk_block: "CACTUS",
  canopy_block: null,
  variants: [
    // A plain column of cactus segments.
    {
      id: "cactus",
      display_name: "Cactus",
      weight: 3,
      trunk_height: [1, 3],
      shape: { form: "layered", canopy: [] },
    },
    // A saguaro: a taller column with an arm or two turning up its sides.
    {
      id: "saguaro",
      display_name: "Saguaro",
      weight: 2,
      trunk_height: [3, 5],
      shape: { form: "saguaro", arms: [1, 2] },
    },
  ],
};
