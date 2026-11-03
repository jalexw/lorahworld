import { createVoxelPrefab } from "../voxel-prefab";
import { parseVoxelModel } from "../voxel-model";
import { COTTAGE_MODEL } from "./cottage-model";

/** A timber-framed cottage with a hearth, bookshelves, a chest and a workbench inside (see `cottage-model.ts`). */
export const COTTAGE_PREFAB = createVoxelPrefab({
  prefab_id: "cottage",
  display_name: "Cottage",
  description:
    "A timber-framed house of oak planks under a slate roof: a door up a stone step between two lanterns, windows on every side with flower pots on the front sills, and inside a hearth with its chimney between two bookshelves, a chest, a workbench and a woven rug. Raised on cobblestone wherever the ground falls away.",
  voxels: parseVoxelModel(COTTAGE_MODEL),
  foundation: "COBBLESTONE",
});

export default COTTAGE_PREFAB;
